# U04 交付报告 — 修复 FitTable 核心状态管理

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | U04（FitUI 2.0 Alpha.2，组件工程师 · Table 状态）                    |
| 分支     | `fit2/u04-table-state`                                               |
| worktree | `F:/CodeSpace/FitUI/.worktrees/u04`                                  |
| 基准 SHA | `776e111`（`fit2/u00-integration` 验收 tip，含 U03）                 |
| 代码提交 | `08bf0ea`、`94601e4`、`1e3db90`                                      |
| 报告提交 | 本文件所在提交（分支 tip，最终 SHA 见 Captain 最终回复）             |
| 依据     | `AGENTS.md`、ADR-007 §3、`docs/superpowers/tasks/U04.md`、升级方案 U04 节 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、问题复现（TDD 红证据）

原始问题（任务卡 T01–T04）：

| 编号 | 问题                             | 影响                             |
| ---- | -------------------------------- | -------------------------------- |
| T01  | 同主键数据刷新后当前行高亮消失   | 用户失去当前操作位置             |
| T02  | 重复执行选中方法产生重复记录     | 批量操作数据可能错误             |
| T03  | 数据原地修改未即时刷新           | 使用者容易误解数据更新方式       |
| T04  | 选中集合可能保留旧行对象         | 后续操作可能使用旧字段           |

先新增回归测试 `packages/ui/src/table/__tests__/table-state.test.ts`（配套宿主 `state-host.vue`），
在实现修复前执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm test:unit packages/ui/src/table` | 13 failed / 52 passed（65）：受控当前行同主键刷新/异步加载/主键再现/受控优先/非受控刷新、重复选中、同主键刷新引用、跨页选择与全选、跨页刷新、禁用行命令式选择、clearSelection 跨页、数据清空重载、shallowRef 数据契约 | 1 | `gate-logs/u04-red-table-state.log` |

关键红证据（修复前实际断言失败）：

- T01：`受控 currentRowKey：同主键数据刷新后保持高亮` 与 `异步加载后定位当前行` 均 `expected false to be true`（`is-current` 丢失）；`受控 currentRowKey 优先` 点击其他行后 `expected true to be false`（受控主键被点击覆盖）。
- T02：`重复选中同一行仅保留一条记录` 第二次 `toggleRowSelection(row, true)` 后 `selection-change` 长度 1 → 2（产生重复记录）。
- T04：`同主键数据刷新：静默更新选中引用` 刷新后再次选择触发 `selection-change` 长度 2（旧引用未更新）；`跨页数据刷新` 载荷中仍为旧对象 `张三` 而非 `张三*`；`数据清空与重新加载` 载荷对象 `toBe` 最新引用失败。
- 跨页全选：`跨页选择` 第 2 页全选后 `select-all` 仅含第 2 页 2 行（第 1 页选中被清空），期望 3 行合并。
- 禁用行：命令式 `toggleRowSelection(禁用行, true)` 触发 `selection-change`（期望不新增、不发事件）。
- 浅响应式契约：`rows.value = rows.value.map(...)` 同主键刷新后当前行高亮丢失（`expected false to be true`）。

## 三、根因

1. **当前行依赖对象引用**（T01）：`table.vue` 以 `currentRow = shallowRef<FitTableRow | null>` 保存行对象，`rowClass` 用 `currentRow.value === row` 判断高亮；`watch(() => currentRowKey)` 只在 `currentRowKey` 变化时按对象查找一次，数据异步加载或同主键替换对象后不会重新定位，高亮消失。受控模式下点击行/`setCurrentRow()` 仍直接覆盖 `currentRow`，未以受控主键为准。
2. **选中集合为无序追加数组**（T02/T04）：`selection` 为 `FitTableRow[]`，`toggleRowSelection` 选中时直接 `[...selection.value, target]` 追加，未按主键去重；`toggleAllSelection` 全选/取消直接整体替换为当前页或 `[]`，丢失其他页选择；`applySelection` 仅比较主键序列，数据刷新后数组内仍保留旧行对象，后续 `selection-change`/`select` 载荷使用旧字段；命令式 `toggleRowSelection` 未检查 `selectable`，可新增禁用行。
3. **浅响应式数据契约未文档化**（T03）：组件按 ADR-007 §3 使用 `shallowRef` + `toRaw` 浅层消费，深层字段原地修改与 `push()` 本就不触发更新；原文档仅一句「浅响应式消费」，未明确支持/不支持的刷新方式与推荐写法，使用者容易误解。
4. **无 `rowKey` 回退**：`row-key.ts` 的 WeakMap 对象身份键与开发期告警已存在，本次保留不变。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/table/table.vue` | 当前行改为稳定行键状态（`currentKey` + 受控 `currentRowKey` 优先）；选中集合改为按行键索引的 `Map`（保留原始行对象作为事件载荷）；`watch(displayData, syncSelectionReferences, { flush: 'sync' })` 在主键集合不变时静默更新引用；重复选中/取消幂等且不重复发事件；当前页全选合并/取消仅移除当前页；单选替换；禁用行不可新增；`clearSelection()` 清空全部；`setCurrentRow`/点击行在受控模式不覆盖受控主键；排序逻辑与 `sort` 事件契约保持不变。 |
| `packages/ui/src/table/types.ts` | 更新公开 JSDoc：`data` 浅响应式数组替换契约、`rowKey` 稳定键语义、`highlightCurrentRow`/`currentRowKey` 受控与非受控行为、选择事件与暴露方法语义；类型签名未变。 |
| `packages/ui/src/table/__tests__/state-host.vue`（新增） | 测试宿主：`shallowRef` 数据刷新（`map` 替换/展开追加/清空/重载）、受控/非受控当前行、命令式选择入口与事件转发。 |
| `packages/ui/src/table/__tests__/table-state.test.ts`（新增） | 23 条回归测试：当前行（受控首次/异步/同主键刷新/不存在与再现/受控优先/非受控点击与 `setCurrentRow`/排序跟随/无 `rowKey` WeakMap+告警/`highlightCurrentRow=false`）；选中集合（重复选中/重复取消/缺省取反/同主键静默刷新与最新引用/全选载荷最新引用/跨页选择与全选合并/取消保留其他页/跨页返回引用更新/排序后选择/单选替换/禁用行/`clearSelection` 跨页/数据清空重载/无可选行不重复发事件）；浅响应式 `map`/展开追加契约；排序 asc→desc→取消静默与状态保持。 |
| `apps/docs/components/table.md` | 新增「数据更新契约」「当前行」章节；补充选择列按行键索引行为、跨页选择与 `clearSelection()` 重置说明；更新 Props/Events/Exposes 表说明与 Vapor 使用说明；明确深层字段原地修改及 `push()` 不属于支持的数据刷新契约。 |
| `tests/e2e/integration/table-pagination.spec.ts` | 追加 2 条浏览器回归（既有断言未改）：跨页全选合并与取消保留其他页；排序后选择随行移动保持与取消排序静默。 |
| `docs/superpowers/reports/U04-report.md` | 本报告。 |

未修改：`row-key.ts`（保留 WeakMap 对象身份键与开发期告警）、`index.ts`、`component.meta.ts`、`examples/`、`style/`、`packages/ui/src/generated/examples.json`、`pnpm-lock.yaml`、任何依赖版本、既有测试断言。

## 五、API 影响

- **公开接口无增删**：`FitTableProps` / `FitTableEmits` / `FitTableExpose` / `FitTableColumn` 类型签名与导出保持不变；`FitTableRowKey` 仍为内部类型，未新增导出。
- **行为变更（按 ADR-007 §3 冻结契约）**：
  - 当前行按稳定行键管理；设置 `currentRowKey` 时以受控主键为准（点击行与 `setCurrentRow()` 不覆盖）；同主键替换对象保持高亮；数据为空不显示、主键再现恢复；异步加载后自动定位；无 `rowKey` 保留 WeakMap 对象身份 + 开发期告警一次；非受控点击行与 `setCurrentRow()` 继续可用。
  - 选中集合按行键索引：重复选中/取消幂等且不重复发 `selection-change`/`select`/`select-all`；同主键刷新静默更新为最新行引用；跨页保留；当前页全选合并当前页可选行、取消全选仅移除当前页；`clearSelection()` 清空全部；单选替换；禁用行用户与命令式均不可新增；事件载荷始终为最新原始行对象引用。
  - 排序事件契约不变：`ascending → descending → 取消`，取消时不发 `sort` 事件。
- **文档一致性**：`pnpm --filter @fit-apps/docs check:api` 35 组件、缺页 0、差异 0 条。
- **兼容性**：浅响应式消费方式不变（`shallowRef` + `toRaw`，事件载荷原始引用）；示例与生成产物未变，`pnpm build` 后 `git status` 幂等。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/u04` 内执行；`test:package` 与 `test:treeshake` 串行。最终日志位于 `gate-logs/u04-*.log`（`.gitignore` 忽略 `*.log`，不提交）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm test:unit packages/ui/src/table` | 2 files / 67 tests passed（既有 44 + 新增 23） | 0 | `gate-logs/u04-table-unit.log` |
| `pnpm test:unit` | 71 files / 1018 tests passed（34.27s） | 0 | `gate-logs/u04-final-unit.log` |
| `pnpm test:coverage` | 71 files / 1018 tests passed；All files 93.11% stmts / 85.97% branches / 96.64% funcs / 93.49% lines；`table.vue` 99.62% / 93.61% / 100% / 100% | 0 | `gate-logs/u04-coverage.log` |
| `pnpm lint` | 0 warnings / 0 errors（697 files） | 0 | `gate-logs/u04-lint.log` |
| `pnpm format:check` | All matched files use the correct format（865 files） | 0 | `gate-logs/u04-format.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/u04-typecheck.log` |
| `pnpm build` | UI 35 组件 + AI 6 组件构建通过；构建后 `git status` 幂等（无新增/变更） | 0 | `gate-logs/u04-final-build.log` |
| `pnpm test:package` | 10 files / 88 tests passed（47.26s） | 0 | `gate-logs/u04-final-package.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed（80.77s） | 0 | `gate-logs/u04-final-treeshake.log` |
| `pnpm --filter @fit-apps/docs check:api` | 35 组件，缺页 0，差异 0 条 | 0 | — |
| `git diff --check` | 无空白错误 | 0 | — |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 table-pagination` | 官方命令：3 passed（33.0s；安装 `chromium-1260` + `chromium_headless_shell-1260` 后执行） | 0 | `gate-logs/u04-e2e-official.log` |
| 同上回退配置（headless shell 就绪前，指向同版本 `chromium-1260` 可执行文件） | 3 passed（24.2s） | 0 | `gate-logs/u04-e2e-fallback-1260.log` |
| 同上回退配置（本机 `chromium-1228`） | 3 passed（12.1s） | 0 | `gate-logs/u04-e2e-fallback.log` |
| `... --project=chromium-desktop-1440 c09.spec`（回退配置） | 7 passed（12.3s，Table/Pagination 既有浏览器用例） | 0 | `gate-logs/u04-e2e-c09-fallback.log` |
| `FIT_PLAYGROUND_PORT=5132 pnpm test:perf` | 8 场景全部超过基线 10%（含 6 个未改动组件：button/input/bubble-list/streaming/dialog）；基线环境（AMD Ryzen AI 9 365 / node v24.12.0）与本机（Intel i9-14900HX / node v24.11.1）不一致且共享机器负载高，非 U04 回归（见第八节） | 1 | `gate-logs/u04-perf.log` |
| Table 渲染/排序性能回归（`apps/benchmark/run-table.mjs` 同口径，回退 `chromium-1228`，低负载时段） | render 中位数 45.8ms / p95 66.8ms；sort 中位数 47ms / p95 397.8ms（基线 68.5ms / 110.7ms） | 0 | `gate-logs/u04-perf-table-fallback.log` |
| Table 渲染/排序性能回归（回退 `chromium-1260`，后续高负载时段） | render 中位数 257.8ms / 239.4ms；sort 中位数 287.5ms / 266.3ms（同机未改动组件同样整体变慢，环境噪声） | 0 | `gate-logs/u04-perf-table-1260.log`、`gate-logs/u04-perf-table-1260-rerun.log` |

TDD 红→绿：红证据 13 failed / 52 passed（退出码 1，`gate-logs/u04-red-table-state.log`）→ 修复后 67 passed（退出码 0，`gate-logs/u04-table-unit.log`）。

## 七、浏览器验证

- **环境与安装**：本机原仅安装 Playwright `chromium-1228` / `chromium_headless_shell-1228`，而冻结版本 Playwright 1.66.1 期望 `chromium-1260` 与 `chromium_headless_shell-1260`（161.0.8219.4）。按任务卡执行 `pnpm --filter @fit-internal/testing exec playwright install chromium`（仅写浏览器缓存，不改仓库依赖）：`chromium-1260`（161.0.8219.4）与 `ffmpeg-1013` 安装成功；`chromium_headless_shell-1260`（138.9 MiB）首次 30 分钟后台超时，随后 `playwright install chromium-headless-shell` 完成安装。安装前官方命令曾因缺少 `chromium_headless_shell-1260` 失败（`gate-logs/u04-e2e-official-attempt.log`，环境限制，非代码失败）。
- **官方验收命令**（headless shell 就绪后）：
  - `FIT_TEST_PORT=5384 FIT_GALLERY_TEST_PORT=5394 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 table-pagination`：**3/3 passed**（33.0s，退出码 0，`gate-logs/u04-e2e-official.log`）。
- **回退验证**（headless shell 就绪前，沿用 U02/U03 先例）：在 `node_modules/.cache/u04-browser/playwright.fallback.config.mjs`（缓存目录，不提交）中复用根配置并仅覆盖 `launchOptions.executablePath` 指向已安装的 `chromium-1260/chrome-win64/chrome.exe`（与基线同版本 161.0.8219.4），执行同一 spec 与项目：
  - `table-pagination`：**3/3 passed**（既有 1 条 + 新增 2 条；24.2s）。
  - `c09.spec`（Table/Pagination 既有浏览器用例）：**7/7 passed**（12.3s）。
  - 端口 `FIT_TEST_PORT=5384`、`FIT_GALLERY_TEST_PORT=5394` 使用前确认无 LISTENING，结束后确认已释放。
- **新增浏览器回归覆盖**：
  - 跨页全选：第 1 页全选 → 第 2 页表头未选中 → 第 2 页全选合并（10 行）→ 回第 1 页取消全选仅移除第 1 页（保留第 2 页 5 行）→ 第 2 页仍勾选。
  - 排序后选择：升序→降序选择记录 23 → 第三次点击取消排序（`aria-sort=none`、外部排序态仍 descending、不 emit sort）→ 第四次点击升序记录 23 移至第 5 页且选择保留 → 第 5 页勾选态保留并累积选择记录 21。
- **截图**：本次未修改模板、样式与 ARIA 属性（仅脚本状态逻辑与文档），无视觉/无障碍变化；未新增视觉快照。功能截图见 `node_modules/.cache/u04-browser/table-pagination-selection.png`（跨页全选状态，Chromium 161.0.8219.4）。

## 八、性能与体积

- **Table 性能回归**（1000 行 × 10 列，预热 3 + 正式 10 次，`apps/benchmark/run-table.mjs` 同口径）：
  - 低负载时段（`chromium-1228`，`gate-logs/u04-perf-table-fallback.log`）：render 中位数 45.8ms / p95 66.8ms，sort 中位数 47ms / p95 397.8ms，均低于基线（68.5ms / 110.7ms）。
  - 同版本 `chromium-1260` 首次运行（10:51，低负载）曾测得 render 36.9ms / sort 52.9ms；随后共享机器负载升高（Windows Defender、msedgewebview2 等进程持续占用 CPU），复测升至 render 239.4–257.8ms / sort 266.3–287.5ms（`gate-logs/u04-perf-table-1260.log`、`gate-logs/u04-perf-table-1260-rerun.log`、`gate-logs/u04-perf-table-headless-shell.log`）。
  - `FIT_PLAYGROUND_PORT=5132 pnpm test:perf` 全量运行（`gate-logs/u04-perf.log`）：8 场景全部超过基线 10%，其中 6 个为本次未改动组件（button-mount 48.3ms vs 14ms、button-update 31.4ms vs 15.3ms、input-update 15.4ms vs 7.9ms、bubble-list 128.8ms vs 46.9ms、streaming 140.4ms vs 42.5ms、dialog-cycle 15.5ms vs 4.4ms），table-render 227.2ms vs 68.5ms、table-sort 257.6ms vs 110.7ms。基线环境为 AMD Ryzen AI 9 365 / 20 核 / 31.12GB / node v24.12.0，本机为 Intel i9-14900HX / 32 逻辑核 / 63.74GB / node v24.11.1，且运行期间存在共享机器负载；未改动组件同样整体退化 95%–252%，判定为环境/基线不一致导致的噪声，非 U04 代码回归。
  - 代码层面：本次未改排序算法与渲染结构；选中集合由数组 `some` 线性查找改为 `Map.has` O(1)，`syncSelectionReferences` 在选中集合为空时立即返回，基准场景无选择列/无高亮，额外开销可忽略。未修改 `tests/perf/baseline.json`。
- **体积**：未新增依赖、未新增运行时导入；`packages/ui/dist/table-*.js` 18,907 B（gzip 5,674 B），`packages/ui/dist` 1.4M；构建产物结构与既有生成器输出一致，`pnpm build` 后工作区幂等。未修改锁文件与依赖版本。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：初版 `applySelection` 与 `toggleRowSelection` 保留了「主键集合不变但引用变化」的防御分支，但 `watch(displayData, syncSelectionReferences, { flush: 'sync' })` 已保证数据刷新时引用先静默更新，分支不可达且 `table.vue` 行覆盖率仅 96.9%。
   **修复**：移除不可达分支，引用刷新统一由 `syncSelectionReferences` 负责；`table.vue` 行覆盖率 100%、分支 93.61%。
2. **发现**：缺少「全选事件载荷返回最新原始对象引用」与「跨页返回新对象静默更新引用」的直接回归断言。
   **修复**：新增 2 条单测（`全选事件载荷返回最新原始对象引用`、`跨页返回：其他页选中记录在新对象数据中静默更新引用`），Table 单测 44 → 67 条。
3. **发现**：e2e 回归仅覆盖既有场景，未覆盖当前页全选合并/取消保留其他页与取消排序静默。
   **修复**：在 `tests/e2e/integration/table-pagination.spec.ts` 追加 2 条测试（既有断言未改），回退 Chromium 1260 下 3/3 通过。
4. **复核**：逐项核对任务卡 4.1–4.4：受控当前行首次定位/异步加载/同主键刷新/主键不存在与再现/受控优先、无 `rowKey` WeakMap+告警、非受控点击与 `setCurrentRow`；重复选中/取消、全选/半选/单选、跨页选择与全选/取消、排序后选择、禁用行、数据清空重载、最新原始引用、排序 asc→desc→取消静默；文档明确 `shallowRef` 数组替换契约与不支持原地修改/`push()`。全部有测试或文档证据。

### 第二轮：工程质量

1. **发现**：`controlledCurrentKey` 初版使用显式 `undefined/null` 判断，可简化为 `currentRowKey ?? null`。
   **修复**：简化实现，行为不变（`0`/`''` 主键仍按受控键处理）。
2. **发现**：测试宿主 `state-host.vue` 存在未使用的 `.toggle-original-first-true` 按钮。
   **修复**：移除未使用按钮，保留 `.toggle-original-first-false`（旧对象引用取消场景）。
3. **发现**：测试中 `(changes[1]?.[0] as FitTableRow[])[0]` 触发 oxlint `no-unsafe-optional-chaining` 5 处。
   **修复**：改为非空断言 `changes[1]![0]`；`pnpm lint` 0 warnings / 0 errors。
4. **发现**：新增「同 tick 数据刷新 + 命令式选择」测试失败——Vapor 父组件状态更新经调度在微任务传递到子组件 props，同 tick 内子组件仍持有旧 `displayData`，不属于支持的使用契约（浏览器事件与渲染后操作均在 props 更新后）。
   **修复**：移除该超契约测试；保留渲染后刷新场景（同主键刷新、跨页刷新、清空重载、旧对象引用操作）测试，均通过。
5. **验证**：复跑 `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test:unit`（1018）、`pnpm test:coverage`、`pnpm build`（幂等）、`pnpm test:package`（88）、`pnpm test:treeshake`（37）、`check:api`、官方 `table-pagination`（3/3，Chromium 1260 headless shell）、回退 `c09.spec`（7/7）；Table 性能单场景在低负载时段低于基线，`pnpm test:perf` 全量因基线环境不一致/共享机器负载整体超阈值（含 6 个未改动组件），已如实记录并判定非 U04 回归。

## 十、遗留风险

1. **Playwright 浏览器缓存**：本机已安装 `chromium-1260`、`chromium_headless_shell-1260`、`ffmpeg-1013`（仅浏览器缓存，未改仓库依赖）；官方 `table-pagination` 命令 3/3 通过。CI/Lead 环境需保证安装 Playwright 1.66.1 对应浏览器版本后复跑。
2. **性能基线环境不一致**：`tests/perf/baseline.json` 来自 AMD Ryzen AI 9 365 / node v24.12.0 环境，本机为 Intel i9-14900HX / node v24.11.1 且运行期间共享机器负载高，`pnpm test:perf` 全量 8 场景（含 6 个未改动组件）均超 10% 阈值；本次未修改基线，建议 Lead 在集成环境（与基线同机/同负载）复跑 `pnpm test:perf` 确认。
3. **动态切换 `rowKey` 字段名**：不在本次契约内（与既有实现一致，建议保持 `rowKey` 稳定）；如未来需要动态切换，需重建选中 Map 键与当前行键映射。
4. **选中集合跨页保留语义**：不在当前页的主键会保留在选中集合中（跨页选择所需）；业务切换查询条件或删除行后需调用 `clearSelection()` 明确重置，文档已说明。
5. **无 `rowKey` 回退**：仍按对象身份（WeakMap）管理，同主键新对象不会保持高亮/选中（设计如此，开发期告警一次）；行缺少主键字段时 key 为 `undefined` 的边界沿用既有行为，未在本次扩展。
6. **视觉/无障碍套件**：本次未修改模板、样式、ARIA 属性，未运行 visual/a11y 全量套件；C09 浏览器用例 7/7 通过，Lead 集成阶段可复跑全量套件确认。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `08bf0ea` | `fix(table): 修复同主键刷新与重复选中问题` |
| `94601e4` | `docs(table): 明确数据更新契约与状态行为` |
| `1e3db90` | `test(e2e): 补充 Table 跨页全选与排序后选择回归` |
| `a954b39` | `docs(report): 添加 U04 交付报告` |
| 本报告补充提交 | `docs(report): 补充 U04 官方浏览器与性能验证结果`（分支 tip） |

## 十二、状态

`READY_FOR_REVIEW`
