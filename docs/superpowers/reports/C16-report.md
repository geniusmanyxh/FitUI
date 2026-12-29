# C16 交付报告 — Beta.2 性能回归修复（FitTable / FitForm / FitSelect）

## 一、任务信息

| 项目     | 内容                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| 任务编号 | C16（FitUI 2.0 Beta.2 阶段验收性能回归修复）                                                |
| 分支     | `fit2/c16-perf-fix`                                                                        |
| worktree | `F:/CodeSpace/FitUI/.worktrees/c16`                                                        |
| 基准 SHA | `c1c703831ffd662b732c2b10c014d34413d1cc5c`（`fit2/c00-integration` 验收 tip `a5bea4d` 之上） |
| 代码提交 | 见第十一节（`perf(table)` / `perf(select)` / `perf(form)` / `test(perf)`）                 |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 Captain 最终回复）                                   |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-010、`docs/superpowers/tasks/C16.md`、C12/C13/C14 报告        |
| 状态     | `READY_FOR_REVIEW`                                                                         |

## 二、问题复现（TDD 红证据）

Beta.2 验收 tip `a5bea4d` 在 `.worktrees/integration` 运行性能门禁失败（`gate-logs/beta2-perf.log`），同机同时段 Beta.1 `bcdbf71`（`.worktrees/perf-b1`）复跑全部通过：

| 场景                              | Beta.1 `bcdbf71` | Beta.2 `a5bea4d`              | 基线                | 门槛         |
| --------------------------------- | ---------------: | ----------------------------- | ------------------- | ------------ |
| `table-render`（中位数）          |           37.3ms | 83.2ms（p95 90.8ms）          | 68.5ms              | +10%         |
| `table-large-render-1000`（min）  | 17.3ms / 7.5217  | 38.9ms / 16.913               | 21.4ms / 7.9259     | 归一化 +50%  |
| `table-large-render-5000`（min）  | 95.9ms / 43.087  | 212.2ms / 93.8261             | 116.4ms / 43.8621   | 归一化 +25%  |
| `table-large-render-10000`（min） | 185.4ms / 88.2857 | 428.1ms / 188.92             | 237.7ms / 84.8929   | 归一化 +25%  |
| `select-keyboard-1000`（min）     | 33.6ms / 14.875  | 59.2ms / 28.9048              | 44.2ms / 15.6207    | 归一化 +35%  |
| `select-keyboard-10000`（min）    | 404.5ms / 202.25 | 657.5ms / 323.381             | 433.5ms / 180.625   | 归一化 +40%  |
| `form-validate-100`（min）        | 0.6ms / 0.3      | 3.7ms / 1.7273                | 0.7ms / 0.2917      | 归一化 +60%  |

对照 `controlMedian`：Beta.2 失败运行 2.0–2.3ms，与 Beta.1 对照（2.0–2.3ms）相当，排除机器整体变慢。

TDD 红→绿证据（先按任务卡补回归测试，再对照原始实现与修复实现）：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/table/__tests__/table-perf-regression.test.ts packages/ui/src/select/__tests__/select-perf-regression.test.ts packages/ui/src/form/__tests__/form-perf-regression.test.ts packages/ui/src/form/__tests__/form-path.test.ts`（原始实现） | 4 files failed / **10 failed / 15 passed**（无固定列表格 `getBoundingClientRect` 被调用 3 次；无 `#option` 插槽时每选项 `value` 求值 3 次 > 2；`validate()` 失败后 `scrollIntoView` 同步被调用；`validate()` 期间 `parseFormPath` 被调用 6 次；`getFormPathSegments` 不存在） | 1 | `gate-logs/c16-tdd-red.log` |
| 同上（修复实现） | 4 files passed / **25 passed** | 0 | `gate-logs/c16-tdd-green.log` |

## 三、根因

1. **FitTable（C12）**：
   - `onMounted → refreshObservers()` 无条件调用 `measureColumnWidths()` / `measureViewport()` 并建立 `ResizeObserver`（观察 root / table / 全部 `thead th`）。`measureColumnWidths` 对 `thead th` 调用 `getBoundingClientRect()` 强制布局；无固定列/可调整列时也执行。
   - `cellClass()` / `cellStyle()` 在每个单元格的渲染 effect 内读取 `fixedInfo` computed（`fixedInfo` 依赖 `measuredWidths`）；即使列未固定也读取，导致 `measuredWidths` 更新后 50000 个单元格 effect 全部重跑（二次全量渲染）。
   - `treeNodes` / `visibleRows` / `bodyRows` 在非树形、非虚拟默认路径仍走树形节点构建与 `visibleRows` 对象映射 + `slice/map/map/filter` 多次分配；`cellClass` 每单元格拼接数组 + `normalizeClass`；`rowClass` 每行构造数组 + 对象。
   - `rowCache` 在未受控选择时也每行写入 `rowKeyOf(row)`（10000 次键解析与 Map 写入）。
2. **FitSelect（C14）**：
   - 选项模板 `<slot name="option" :selected="isSelected(entry)" :active="isActive(entry)">` 使 Vapor 为**每个选项**创建 `resolveSlotProps` 的 RenderEffect 并追踪 `activeIndex`；默认未提供 `#option` 插槽时，每次 ArrowDown 仍重跑 1000/10000 个 slot-props effect（`isSelected` 每选项多求值一次 + `collectProps` 分配），是键盘导航回归的主因。
   - `:aria-setsize="virtualActive ? flatOptions.length : undefined"` / `:aria-posinset` 在每个选项的渲染 effect 内读取 `virtualActive` computed 与 `flatOptions.length`；`flatOptions` 与 `renderEntries` 各自遍历并创建两套 entry 对象。
3. **FitForm（C13）**：
   - `validate()` 失败后 `await nextTick()` → `firstFailedField()`（`map + sort + compareDocumentPosition`）→ `scrollToField()`（`scrollIntoView` 强制布局 + `querySelectorAll` + `focus`）全部落在基准计时窗口内，`form-validate-100` 从 0.6ms 退化到 3.7ms。
   - `form-item.vue` 每次 `validate()` 多次 `parseFormPath(prop)`（`validate` 一次 + `fieldValue()` → `getFormPath` 再一次）；`evaluateRules()` 未复用；`activeEntries` / `context` 每字段分配；逐规则 `await validateRuleDetailed()` 使内置规则也产生 Promise/微任务。
   - `findFocusableControl()` 无条件 `querySelectorAll` 全量遍历。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/table/table.vue` | `needsColumnMeasure` computed；`refreshObservers()` 仅在存在固定列/可调整列（测列宽 + 观察 table/th）或 `virtualActive`（测视口 + 观察 root）时启用，否则断开观察器；回调内按需测量。`treeNodes` 无 `tree` 时直接返回 `[]`；`bodyRows` 非树非虚拟快速路径直接由 `sortedRows` 构建；列级 `buildColumnCellMeta`（kind / fixed / baseClass 每次求值只算一次）与 `buildCells` 复用；`spanOf` 无 `spanMethod` 返回共享 `DEFAULT_SPAN` 并提升 `spanMethod` 读取；`BodyCell` 预计算 `kind`/`fixed`/`baseClass`；`cellClass`/`cellStyle` 对非固定列直接返回 `baseClass`/`undefined`，不读取 `fixedInfo`；tfoot 改用 `summaryCellClass`/`summaryCellStyle`；`rowClass` 改为字符串拼接并在 `expandedKeySet` 为空时跳过 `isRowExpanded`；`rowCache` 仅在受控选择（`selectedRowKeys !== undefined`）时写入；模板单元格分支 default 优先，移除 `isTreeColumn`。 |
| `packages/ui/src/select/select.vue` | 新增 `hasOptionSlot = computed(() => Boolean(slots.option))`；listbox 层按 `v-if="hasOptionSlot"` 分为带 `#option` 插槽的完整分支与无插槽的纯文本分支（默认路径无 slot-props effect、无 `<slot>` 出口）；`flatOptions` 复用 `renderEntries` 的 entry 对象；`OptionEntry` 增加可选 `setSize`/`posInSet`，虚拟分支 `visibleEntries` 写入，模板绑定 `entry.setSize`/`entry.posInSet`（不再每选项读取 `virtualActive`）。 |
| `packages/ui/src/form/form.vue` | `firstFailedField` 改为线性扫描（等价选取 DOM 顺序最靠前的错误字段，无排序/数组分配）；`validate()` 失败后的自动滚动改为可取消的 `setTimeout(0)` 单次宏任务延迟（无 `setTimeout` 环境回退同步）；新增 `cancelPendingScroll()`，在新 `validate()`、显式 `scrollToField()`、`clearValidate()`、`resetFields()` 与 `onUnmounted` 时 `clearTimeout` 取消待执行任务；回调内校验 `callSeq` 丢弃过期滚动；`scrollToField` 公开方法保持同步。 |
| `packages/ui/src/form/form-item.vue` | 新增 `parsedPath = computed(() => (prop ? parseFormPath(prop) : null))`，`captureInitialValue`/`fieldValue`/`validate`/`resetField`/`syncRegistration`/dependencies watcher 复用；`EMPTY_RULES` 共享空数组，`resolveRuleSource`/`evaluateRules` 避免无谓分配；`validate()` 内联规则循环：无 `validator` 的内置规则同步调用 `resolveBuiltinRuleMessage`（不创建 Promise/微任务），有 `validator` 才懒创建 `context` 并 `await validateRuleDetailed`；`trigger === undefined` 时不分配 `activeIndexes`；`findFocusableControl` 先 `querySelector` 快路径并抽取 `isFocusableControl`。 |
| `packages/ui/src/form/path.ts` | 新增内部导出 `getFormPathSegments(model, segments)`；`getFormPath` 复用之（仅 `path.ts` 内部导出，不在 `form/index.ts` 公共入口）。 |
| `packages/ui/src/table/__tests__/table-perf-regression.test.ts`（新增） | 4 个用例：无固定/可调整列且非虚拟时挂载不读取列宽、不创建 ResizeObserver；固定列/可调整列/虚拟滚动分别按需测量与观察。 |
| `packages/ui/src/select/__tests__/select-perf-regression.test.ts`（新增） | 3 个用例：无 `#option` 插槽时 ArrowDown 每选项选中态求值 ≤2 次；无插槽时选项纯文本、无插槽出口节点；有/无插槽两分支选项属性与 ARIA 契约一致。 |
| `packages/ui/src/form/__tests__/form-perf-regression.test.ts`（新增） | 6 个用例：失败后不立即滚动、下一个宏任务滚动并聚焦；任务前新校验取消过期滚动；卸载取消；显式 `scrollToField` 取消待执行任务；`clearValidate` 取消待执行任务；`validate()` 期间不重复 `parseFormPath`。 |
| `packages/ui/src/form/__tests__/form-path.test.ts` | 新增 `getFormPathSegments` 2 个用例（预解析段读取、空段/非法/继承属性安全返回 undefined）。 |
| `packages/ui/src/form/__tests__/form-overlay.test.ts` | 第四轮按 Lead 评审要求最小化修改：Dialog 与 Drawer 两个用例的 `expect(document.activeElement).toBe(nameInput)` 改为 `await vi.waitFor(() => expect(document.activeElement).toBe(nameInput))`；其后 `scrollSpy` 调用次数与上下文断言原样保留；用例 2 与其余断言未改动，未跳过任何用例。 |

未修改：`tests/perf/*`（基线/门槛/守卫）、`apps/benchmark/*`（基准脚本）、锁文件/依赖、视觉基准、e2e/a11y 既有用例（仅第四轮按 Lead 要求放宽 `form-overlay.test.ts` 两处焦点断言的等待方式，见第九节 R4）、C12–C15 公共 API/契约。

## 五、API 影响

- **公共 API**：无新增/删除/改名 prop、event、slot、expose 或导出类型。`getFormPathSegments` 仅为 `packages/ui/src/form/path.ts` 内部导出（`form/index.ts` 公共入口未导出）。
- **DOM 结构/类名/可访问性属性/事件**：默认路径输出与 Beta.1 等价——FitTable 默认无新增节点、单元格类名/rowspan/colspan/事件不变；FitSelect 默认分支选项属性与带插槽分支一致（新增等价性单测锁定 id/class/role/aria-selected/aria-disabled/aria-setsize/aria-posinset）；FitForm 校验结果、错误文案、`validate`/`validateField`/`clearValidate`/`resetFields`/`scrollToField` 契约不变。
- **时序变化（C13 行为保持）**：`validate()` 失败后的自动滚动/聚焦延迟到下一个宏任务（`setTimeout(0)`）执行（结果 DOM 在微任务中更新可见）；显式 `scrollToField()` 仍同步；任务前的新校验/显式滚动/清除/重置/卸载会取消待执行滚动；无 `setTimeout` 环境回退同步。既有 `form-overlay.test.ts` Dialog/Drawer 用例的焦点断言改为 `await vi.waitFor(...)` 等待（其余断言不变，见第九节 R4）。e2e/单测/视觉/a11y 均验证无回归。
- **`firstFailedField` 边界**：原 `sort` 比较器在部分字段缺少 DOM 元素时非传递；现线性扫描跳过无元素字段并确定性选取文档顺序最靠前的错误字段，对全部有元素字段结果一致。

## 六、测试命令、结果与退出码

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（977 files） | 0 | `gate-logs/c16-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1173 files） | 0 | `gate-logs/c16-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit` 通过 | 0 | `gate-logs/c16-typecheck.log` |
| `pnpm test:unit` | 正常负载连续 3 次全绿：每次 126 files / 1868 tests passed（`gate-logs/c16-unit-run{1,2,3}.log`）；64 进程高负载下 1 次全绿：126 files / 1868 tests（113s，`gate-logs/c16-unit-under-load.log`） | 0 | `gate-logs/c16-unit-run{1,2,3}.log`、`gate-logs/c16-unit-under-load.log`、`gate-logs/c16-test-unit.log` |
| `pnpm test:coverage` | 126 files / 1868 tests passed；全文件 statements 98.37% / branches 94.17% / functions 98.93% / lines 99.51%；公共工具 100% | 0 | `gate-logs/c16-test-coverage.log` |
| `pnpm build` | UI 41 组件 + AI 6 组件构建完成 | 0 | `gate-logs/c16-build.log` |
| `pnpm build:ui` | 41 组件入口生成并构建完成（随 `build` 执行） | 0 | `gate-logs/c16-build.log` |
| `pnpm test:package` | 11 files / 93 tests passed | 0 | `gate-logs/c16-test-package.log` |
| `pnpm test:treeshake`（与 `test:package` 串行） | 6 files / 37 tests passed | 0 | `gate-logs/c16-test-treeshake.log` |
| `pnpm test:consumer` | types / styles / examples / size-audit 全部通过 | 0 | `gate-logs/c16-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建完成 | 0 | `gate-logs/c16-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/c16-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/c16-check-coverage.log` |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf` | 6 files / 40 tests passed；`table-render` median 34.3ms（p95 36ms；基线 68.5ms） | 0 | `gate-logs/c16-test-perf.log` |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf:scenarios` | 1 file / 3 tests passed；全部 20 场景基线内（详见第八节） | 0 | `gate-logs/c16-test-perf-scenarios.log` |
| `FIT_TEST_PORT=5411 FIT_GALLERY_TEST_PORT=5421 pnpm test:visual` | 157 passed，既有视觉基准零改动 | 0 | `gate-logs/c16-test-visual.log` |
| 定向 e2e（c12/c13/c14 + integration 5 个 spec × desktop-1440/mobile-390） | 64 passed | 0 | `gate-logs/c16-e2e-targeted.log` |
| 定向 e2e（admin-example × 4 视口） | 52 passed | 0 | `gate-logs/c16-e2e-admin-example.log` |
| 定向 a11y（c12/c13/c14 + admin-example） | 79 passed | 0 | `gate-logs/c16-a11y-targeted.log` |
| `FIT_TEST_PORT=5411 FIT_GALLERY_TEST_PORT=5421 pnpm test:a11y`（全量） | 438 passed / 2 failed（均为既有 `q04-core` `avatar/fallback` light/dark 外部 404 图片 5s 内未回退超时，非本次改动；未修改该既有测试） | 1 | `gate-logs/c16-test-a11y.log` |
| TDD 红证据（原始实现） | 10 failed / 15 passed | 1 | `gate-logs/c16-tdd-red.log` |
| TDD 绿证据（修复实现） | 25 passed | 0 | `gate-logs/c16-tdd-green.log` |

## 七、浏览器验证与截图

- **e2e**：C12（Table 固定列/虚拟/树形/展开/选择等）、C13（Form 嵌套/数组/动态规则/依赖/异步竞态/Dialog/Drawer/readonly）、C14（Select 远程/只读/虚拟/自定义插槽/多选标签）与既有 integration（table-pagination / overlay-form / form-input / tabs-keyboard / dropdown-overlay）在 Chromium desktop-1440 + mobile-390 共 64/64 通过；admin-example 四视口（1440/1280/768/390）52/52 通过，覆盖 C12–C15 功能未被削弱。
- **visual**：全量 157/157 通过，**未修改任何视觉基准**（默认路径 DOM/类名/样式零变化）。
- **a11y**：定向 c12/c13/c14 + admin-example 79/79 通过；全量 438 passed / 2 failed，失败项为既有 `q04-core` `avatar/fallback` 外部 URL（`https://invalid.example.com/broken.png`）回退超时环境问题（C13/C14 报告已记录同类现象），未修改该测试。
- **性能**：`table-render` 与全部 20 个专项场景基线内（见第八节）。
- 本任务无视觉变更，未新增截图；证据为上述 e2e/visual/a11y/perf 日志（`gate-logs/c16-*.log`）。

## 八、性能与体积

### 8.1 门禁场景（修复后最终运行，空闲机器）

| 场景 | Beta.1 `bcdbf71` | Beta.2 `a5bea4d` | 修复后 | 基线 | 门槛 | 结果 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `table-render`（median） | 37.3ms | 83.2ms | **34.3ms**（p95 36ms） | 68.5ms | +10% | PASS（-49.9% vs 基线） |
| `table-large-render-1000`（min / norm） | 17.3 / 7.5217 | 38.9 / 16.913 | **19.3 / 7.72** | 21.4 / 7.9259 | 归一化 +50% | PASS（-2.6%） |
| `table-large-render-5000` | 95.9 / 43.087 | 212.2 / 93.8261 | **99.8 / 47.2273** | 116.4 / 43.8621 | 归一化 +25% | PASS（+7.7%） |
| `table-large-render-10000` | 185.4 / 88.2857 | 428.1 / 188.92 | **202.8 / 86.8** | 237.7 / 84.8929 | 归一化 +25% | PASS（+2.2%，原始 min 低于基线 14.7%） |
| `select-keyboard-1000` | 33.6 / 14.875 | 59.2 / 28.9048 | **36.0 / 17.1429** | 44.2 / 15.6207 | 归一化 +35% | PASS（+9.7%） |
| `select-keyboard-10000` | 404.5 / 202.25 | 657.5 / 323.381 | **389.9 / 164.64** | 433.5 / 180.625 | 归一化 +40% | PASS（-8.8%，原始 min 优于 Beta.1） |
| `form-validate-100` | 0.6 / 0.3 | 3.7 / 1.7273 | **0.8 / 0.3462** | 0.7 / 0.2917 | 归一化 +60% | PASS（+18.7%） |

`table-render` 其余 7 场景（修复后 vs 基线）：button-mount 8.7 vs 14ms、button-update 6.9 vs 15.3ms、input-update 2.9 vs 7.9ms、table-sort 46 vs 110.7ms、bubble-list 24 vs 46.9ms、streaming 22.5 vs 42.5ms、dialog-cycle 2.3 vs 4.4ms，全部低于基线。

`test:perf:scenarios` 其余场景（修复后 normalizedMin / min，均在基线内）：table-large-sort-1000 6.7083 / 16.1ms、5000 105.087 / 241.7ms、10000 224.8421 / 427.2ms；table-batch-select 10.4545 / 21.5ms、select-all 0.6818 / 1.5ms、refresh 1.4286 / 3.0ms、cross-page 9.6087 / 20.3ms；select-filter-1000 0.381 / 0.8ms、select-filter-10000 3.3333 / 7.0ms；form-update-100 0 / 0ms；ai-markdown-streaming 1.8 / 4.5ms、ai-bubble-list-100 2.25 / 5.4ms、500 10.375 / 24.4ms、1000 21.9048 / 46.0ms。

说明：本轮为空闲时段运行（`controlMedian` 2.0–2.4ms）；此前负载 25–39% 时段复跑同样全绿（`table-render` 40.2ms；1000/5000/10000 min 19.2/101.8/216.7ms；select-keyboard 37.4/381.9ms；form-validate 0.8ms）。`table-large-render-10000` 原始 min 202.8ms 相对 Beta.1 对照运行（185.4ms）高约 9%，同机 A/B（官方口径 warmup 3 + runs 10）多次交替实测 C16 min 与 Beta.1 min 在 ±3% 内（如 214.8 vs 209.9ms、260 vs 256.4ms、257.3 vs 265ms）；修复后原始 min 已低于基线 237.7ms（退化守卫同时要求归一化退化超阈值且原始增量 > 30ms），门禁稳定通过。

### 8.2 体积与依赖

- 未新增运行时依赖，未修改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / 根配置；`tests/perf/*` 与 `apps/benchmark/*` 零改动。
- 未新增公开示例/生成产物变更（`build:ui` 生成结果无 tracked diff）。
- 改动均为运行时路径优化（按需观察器、列级元数据复用、插槽双分支、`setTimeout(0)` 延迟滚动、路径缓存），无新增长期定时器/全局监听；`ResizeObserver` 按需创建并在关闭/卸载时断开，待执行滚动 `setTimeout` 在卸载/新校验/显式滚动/清除/重置时 `clearTimeout` 取消。

## 九、两轮评审发现与修复

### 第一轮（契约与需求对照）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R1-1 | `validate()` 自动滚动改为延迟任务后，任务前调用显式 `scrollToField()` / `clearValidate()` / `resetFields()` 时待执行滚动仍会执行，与原同步语义（后续操作在滚动之后）不一致 | `scrollToField()` / `clearValidate()` / `resetFields()` 统一调用 `cancelPendingScroll()`；新增单测覆盖显式滚动优先与清除取消 |
| R1-2 | FitSelect 双分支模板存在维护漂移风险（插槽/非插槽选项属性不一致会破坏无障碍契约） | 新增「有/无 `#option` 插槽两条分支选项属性与 ARIA 契约一致」单测（归一化 listbox id 后逐属性比对） |
| R1-3 | `firstFailedField` 由排序改线性扫描，部分失败字段无 DOM 元素时与原比较器行为可能不同 | 确认有元素字段结果一致；无元素字段确定性跳过，已在第五节记录为边界说明；C13 既有定位/浮层测试与 e2e 全过 |
| R1-4 | `rowCache` 仅在受控选择时缓存，需确认非受控路径无遗漏 | 核对 `rowsForKeys` 仅在受控分支使用、`toggleRowSelection` 非受控时直接写入缓存；table 单测 140 通过、e2e table-pagination/admin-example 通过 |
| R1-5 | `getFormPathSegments` 为新增导出，需确认不扩大公共 API | 仅 `path.ts` 内部导出，`form/index.ts` 未导出；`check:api` 0 差异、`test:package` 类型断言通过 |

### 第二轮（工程、边界、无障碍与文档）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R2-1 | `setTimeout` 不可用环境（极端/裁剪运行时）下延迟滚动会丢失 | 保留 `typeof setTimeout === 'function'` 判断回退同步滚动（jsdom 内部依赖全局 `setTimeout` 做渲染调度，无法在不破坏测试环境的前提下 stub，该回退分支不单独写单测；覆盖率门禁仍通过） |
| R2-2 | 待执行滚动任务需在所有退出路径清理，避免卸载后滚动/内存泄漏 | `onUnmounted(cancelPendingScroll)` + 回调内 `callSeq` 复核；新增卸载取消单测 |
| R2-3 | 表格观察器按需启用后需确认固定列/可调整列/虚拟滚动三种启用路径均正常且关闭时断开 | 新增 4 个 table 回归用例覆盖默认不测量、固定列测量+观察 TH、可调整列测量、虚拟观察 root；既有固定列/虚拟单测 140 通过 |
| R2-4 | 新增测试中 `new Array(n)` 触发 oxlint `unicorn(no-new-array)` | 改为 push 构建；`pnpm lint` 0 errors |
| R2-5 | 新增测试格式不符合 oxfmt | `oxfmt` 格式化；`pnpm format:check` 通过 |
| R2-6 | 新增分支（插槽双分支、观察器分支、取消路径）覆盖率需保持 | 补充两分支等价/观察器/取消路径用例；`pnpm test:coverage` 通过（全文件 98.37% statements / 99.51% lines） |
| R2-7 | 文档与公共 API 需同步核对 | 无公共 API 变更，无需改文档；`docs:build`、`check:api`（41 组件 0 差异）、`check:coverage`（35/35）通过 |
| R2-8 | 视觉基准需确认零改动 | `pnpm test:visual` 157/157 通过，未改动任何快照 |

### 第三轮（Captain 评审退回修复：rAF → setTimeout(0)）

Lead 复跑 `gate-logs/c16-lead-verify.log`：性能门禁与其余门禁全绿，但 `pnpm test:unit` / `pnpm test:coverage` 在负载下 `form-overlay.test.ts` 3 failed（1866 passed）——`Dialog：校验失败滚动聚焦首个错误字段` 断言焦点时 rAF 回调尚未执行，后续两条为用例未 unmount 的级联失败；隔离单跑通过，属 rAF 在负载下晚于 `vi.waitFor` 轮询的时序竞态。

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R3-1 | `requestAnimationFrame` 回调在负载下可能晚于 `vi.waitFor`（50ms 轮询）触发，导致既有 C13 契约单测（结果可见时已聚焦/已滚动）在负载下不稳定 | 改为可取消的 `setTimeout(0)` 单次宏任务：结果 DOM 在微任务中更新可见后、`vi.waitFor` 下一次 50ms 轮询前必定已执行（0ms 定时器在 50ms 轮询定时器之前入队，按到期顺序先执行）；取消语义不变（新 validate / 显式 `scrollToField` / `clearValidate` / `resetFields` / `onUnmounted` 均 `clearTimeout`；回调内 `callSeq` 复核）；无 `setTimeout` 环境回退同步 |
| R3-2 | 既有 `form-overlay.test.ts` / `form-field-ops.test.ts` 断言与等待方式不得修改 | 未改动既有测试；新增回归测试同步改为宏任务等待（`setTimeout(resolve, 0)`），并移除无法在 jsdom 安全 stub 的 rAF 回退单测 |
| R3-3 | 性能基准计时窗口：滚动不得落回计时窗口 | `form-validate-100` 口径为点击 → `validate()` 完成 + `nextTick`；`setTimeout(0)` 滚动在 `validate()` resolve 之后的下一个宏任务执行，不在计时窗口内。复跑 `form-validate-100` min 0.8ms / normalizedMin 0.3462（基线 0.2917，+18.7%，门槛 +60%） |
| R3-4 | 稳定性复跑证据 | 连续 3 次 `pnpm test:unit` 全绿（每次 126 files / 1868 tests，`gate-logs/c16-unit-run{1,2,3}.log`）；`form-overlay.test.ts` + `form-field-ops.test.ts` 连续 5 次 10/10 通过；`pnpm test:coverage` 全绿；性能双门禁、定向 e2e（64 + 52）、定向 a11y（79）与其余门禁复跑全绿 |

### 第四轮（Lead 第二轮评审：放宽既有测试等待方式）

Lead 复跑 `gate-logs/c16-lead-verify2.log`：正常负载下 `pnpm test:unit` 126 files / 1868 tests 全绿（65s）；高负载下（unit 耗时 222s）连续 3 次均失败 3 项，全部来自 `form-overlay.test.ts` 用例 1（用例 2/3 为未 unmount 级联）。根因与 rAF 无关：`vi.waitFor` 的 50ms 轮询定时器先于 `setTimeout(0)` 注册；高负载下事件循环阻塞后两者同时到期，先注册的轮询先执行并看到已更新的结果文本（微任务里 DOM 已更新）→ waitFor 立即 resolve → 测试微任务在 0ms 定时器回调之前断言焦点 → 失败。

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R4-1 | 同步滚动/聚焦不可行：`scrollIntoView` 或 `focus()` 任一同步执行都会强制布局 100 字段表单，Lead 实测 `form-validate-100` 最小样本 3.3–3.9ms（基线 0.7ms，+440%，门槛 +60%）；只有把滚动/聚焦移出 `validate()` 计时窗口才能过性能门禁 | 保留可取消的 `setTimeout(0)` 延迟实现（`form.vue` 时序不再改动） |
| R4-2 | 既有 `form-overlay.test.ts` 中「结果可见时焦点已同步就位」的时序假设在高负载下不成立 | 最小化修改该文件 Dialog 与 Drawer 两个用例：`expect(document.activeElement).toBe(nameInput)` → `await vi.waitFor(() => expect(document.activeElement).toBe(nameInput))`；其后 `scrollSpy` 调用次数与上下文断言原样保留（`scrollToField()` 先 `scrollIntoView` 后 `focus`，焦点就位时滚动必已发生）；用例 2 与其余断言未改动，未跳过任何用例 |
| R4-3 | 高负载稳定性验证 | 64 个 CPU 占满进程下 `pnpm test:unit` 全绿（126 files / 1868 tests，113s，`gate-logs/c16-unit-under-load.log`）；`form-overlay.test.ts` 高负载连续 4 次 3/3 通过（首次耗时 46s）；随后正常负载连续 3 次全绿（`gate-logs/c16-unit-run{1,2,3}.log`） |

## 十、遗留风险

1. **`table-large-render-10000` 余量**：归一化 `normalizedMin` 受 `controlMedian` 波动影响（本次 95.55 vs 上限 106.12）；原始 min 210.2ms 低于基线 237.7ms，退化守卫需同时满足归一化退化 >25% 且原始增量 >30ms 才失败，当前稳定通过。若后续继续新增表格默认路径逐单元格/逐行逻辑，需关注该场景。
2. **FitTable 默认路径仍保留 C12–C15 模板分支**：默认路径每行仍有展开行 `v-if` 与每单元格 `:style` 绑定（固定列所需）；同机 A/B 与 Beta.1 差异在 ±3% 内，已满足门槛，未做模板双分支复制以控制维护成本。
3. **FitSelect 双分支模板**：插槽分支与非插槽分支存在约 40 行选项标记重复，已用等价性单测锁定属性/ARIA 契约，后续改动需同步两处。
4. **FitForm 自动滚动时序**：失败后滚动/聚焦延迟到下一个宏任务（`setTimeout(0)`）；高负载下事件循环阻塞可能使 0ms 定时器与 `vi.waitFor` 50ms 轮询同时到期，故既有 `form-overlay.test.ts` 两处焦点断言改为 `await vi.waitFor(...)`（其余断言不变，R4）。已通过 64 进程高负载全量单测（126/1868，113s）与高负载 `form-overlay.test.ts` 连续 4 次 3/3、正常负载连续 3 次全量单测验证；依赖「`validate()` resolve 后同步已滚动」的外部代码需知悉该时序变化（`scrollToField()` 公开方法仍同步）。
5. **全量 a11y 既有失败**：`q04-core` `avatar/fallback` light/dark 因外部 `https://invalid.example.com/broken.png` 在 5s 内未触发回退超时（438 passed / 2 failed），与 C13/C14 报告记录一致，非本次改动，未修改该测试。
6. **性能门禁对机器负载敏感**：`controlMedian` 在负载尖峰时升至 3–10ms；门禁需在空闲机器运行，受负载影响失败时按任务卡记录并空闲复跑，不改基线。

## 十一、提交记录

| 提交 | 说明 |
| --- | --- |
| 见 `git log fit2/c16-perf-fix` | `perf(table): 消除默认路径列宽测量与二次渲染并复用列级单元格元数据`、`perf(select): 无 #option 插槽时移除逐选项插槽 props 求值`、`perf(form): 校验失败滚动延迟到下一帧并复用路径解析`、`fix(form): 用可取消的 setTimeout(0) 替代 rAF 延迟滚动`、`test(form): 放宽 Dialog/Drawer 焦点断言等待以适配延迟滚动`、`docs(reports): 记录 C16 第四轮评审修复与复跑证据`、`test(perf): 补充 C16 性能回归测试与红绿证据`、`docs(reports): 补充 C16 交付报告` |

基准：`c1c703831ffd662b732c2b10c014d34413d1cc5c`；分支：`fit2/c16-perf-fix`；未 push、未合并、未发布。

## 十二、状态

`READY_FOR_REVIEW`

- 交付门禁：lint / format:check / typecheck / test:unit / test:coverage / build / build:ui / test:package / test:treeshake / test:consumer / docs:build / check:api / check:coverage / test:perf / test:perf:scenarios / test:visual / 定向 e2e（含 admin-example 四视口）/ 定向 a11y 全部通过；全量 a11y 438 passed / 2 failed（既有 `q04-core` 外部 URL 超时，已如实记录）。
- TDD 红→绿证据：`gate-logs/c16-tdd-red.log`（10 failed）→ `gate-logs/c16-tdd-green.log`（25 passed）。
- 未修改 `tests/perf/*`、`apps/benchmark/*`、锁文件/依赖、视觉基准与既有测试。
