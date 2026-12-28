# C14 评审报告 — FitSelect 增强

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-29
- 被评审分支：`fit2/c14-select`（tip `a8394b4`，代码 `ba83332`，基准 `9ef6128`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/c00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/c14` 复跑 15 项检查，14 项全绿 + 全量 a11y 430 passed / 2 failed 均为既有 `q04-core` `avatar/fallback` 外部 URL 超时环境抖动，C14 定向 a11y 21 passed）

## 一、需求符合性评审

| 任务卡 C14 / ADR-010 §5 / 方案 §C14 要求 | 判定 | 证据 |
|---|---|---|
| 远程搜索（`remote`、`search` 事件、IME 保护、不做本地过滤） | ✅ | `searchable = filterable \|\| remote`、`localFilter = filterable && !remote`；`search` 在 query 变化与重置为空时发出，IME 组合期间不发出；单测 + e2e 通过 |
| Loading 与请求错误状态（`loading`、`error`、`errorText`、`retry`、`#empty`/`#error` 插槽） | ✅ | loading 优先显示本地化文案 + spinner（`role="status"`）；error 显示 `errorText` + 重试按钮发 `retry`；插槽可替换；单测 + e2e 通过 |
| `readonly`（可聚焦查看、不可打开/修改、隐藏清空、继承 Form 上下文） | ✅ | `readonlyProp ?? formItem?.readonly.value ?? false`；只读不可打开/选择/移除标签，`clear()` no-op；单测 + e2e 通过 |
| 搜索防抖示例 | ✅ | `examples/remote.vue` 展示远程搜索 + 防抖与定时器清理；文档说明 |
| 大列表虚拟滚动（`virtual`/`optionHeight`、可视区渲染、键盘/过滤/远程组合、分组回退告警、性能对比） | ✅ | 仅渲染可视区 ±3 行 overscan；`aria-setsize`/`aria-posinset`；分组回退普通渲染并告警；报告 10000 项对比：虚拟 16.4/8.9/9.2ms、12 option 节点 vs 普通 72.4/64.0ms、10000 节点；未改 perf 基线 |
| 自定义选项及已选项展示（`#option`、`#selected`） | ✅ | `#option`（`{ option, selected, active }`）、`#selected`（`{ option, value, label }`）；单测 + e2e 通过 |
| 已选项在远程结果替换后的标签保留 | ✅ | `labelCache`（`shallowRef(new Map())`）合并更新；`options` 替换后已选项显示缓存标签，新结果含同值选项时更新；未知值回退 `String(value)`（符合 ADR-010 §5）；单测 + e2e 通过 |
| 多选标签折叠（`maxTagCount`、`+M` 标签可访问信息） | ✅ | 超出显示前 N 个 + `+M`，`title` 与 `.fit-select__sr-only` 含隐藏项数量与标签（zh-CN/en-US）；单测 + e2e 通过 |
| 既有行为兼容（本地过滤、IME、键盘 listbox、清空、Form 集成） | ✅ | 既有单测仅补 FormItem 上下文 mock 字段与 expose host 透传，未削弱断言；C11 回归 e2e/a11y 通过 |
| 文档/示例/生成产物/测试/消费 | ✅ | `apps/docs/components/select.md` 更新（`check:api` 41 组件 0 差异）；5 个新示例（公开示例 131 → 136）；10 张新视觉基准；e2e 10、visual 154、a11y 定向 21；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：85 文件，全部在任务卡 allowed paths 内（`packages/ui/src/select/`、locale、生成产物、`apps/docs/components/select.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/c14-tdd-red.log`（6 files / 50 failed / 34 passed，exit 1）→ 实现后绿。
- 视觉基准：新增 10 张 `c14-*.png`（5 示例 × 明暗）；更新 2 张既有 `playground-{light,dark}.png`（首页新增 5 个 select 示例链接，+160px = 5×32px；before/after sha 证明其余既有基准零改动）。Lead 复核渲染图（`c14-tags-light`、`c14-virtual-dark`）：标签折叠 `+2` 与虚拟滚动渲染正确；接受。
- 公共 API：新增 props `readonly`/`remote`/`loading`/`error`/`errorText`/`virtual`/`optionHeight`/`maxTagCount`；新增 events `search`/`retry`；新增 slots `option`/`selected`/`empty`/`error`；locale 新增 `loading`/`error`/`retry`/`hiddenTags`；无破坏性变更（单选未知值回退由空串改为 `String(value)` 为契约要求，已在文档/报告说明）。
- 两轮自评审发现并修复：`#selected` 触发器重复渲染、Vapor 插槽响应式宿主、`#option` active 判断去重、未知值回退、`search('')` 重置、CSS 硬编码动效/圆角改 token、动态 a11y 动画采样与 selected+active 对比度、e2e 计数与只读断言、`labelCache` 版本 ref、死代码清理、虚拟滚动 `aria-activedescendant` 悬空与滚动联动、文档 `clear()` 只读说明。
- 遗留说明（接受，不阻塞）：
  1. 全量 a11y 2 个失败为既有 `q04-core` `avatar/fallback` 外部 URL 超时环境抖动（C13 已记录，与 C14 无关）；C14 定向 a11y 21 passed、全量其余 430 passed。
  2. 虚拟滚动仅支持平铺选项；分组选项回退普通渲染并告警；固定行高 `optionHeight`。
  3. 远程搜索防抖/取消/迟到响应由业务层负责（示例展示防抖与清理）；关闭/选择重置 query 时发出 `search('')`。
  4. 单选未知值回退 `String(value)`（契约要求）；`#selected` 在 `filterable`/`remote` 单选关闭态展示、展开态显示查询输入。
  5. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  6. `pnpm test:perf` 不在 C14 门禁清单，未改性能基线。

## 三、Lead 复跑验证（.worktrees/c14，合并前）

日志：`gate-logs/c14-lead-verify.log`（2026-12-29 06:41–06:55 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（120 文件 / 1814 用例） |
| `pnpm test:coverage` | PASS（120 文件 / 1814 用例；Statements 98.54% / Branches 94.32% / Functions 99.18% / Lines 99.58%；公共工具 13/13 100%） |
| `pnpm build` | PASS（41 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/c14.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（10 passed，23.4s） |
| `pnpm test:visual` | PASS（154 passed，1.6m） |
| `pnpm test:a11y` | 430 passed / 2 failed（均为既有 `q04-core.spec.ts` `avatar/fallback` light/dark 外部 URL 超时环境抖动）；定向 `tests/accessibility/components/c14.spec.ts` 21 passed（19.6s） |

## 四、结论

ACCEPTED。C14 状态 ACCEPTED。下一任务 C15（订单管理参考应用）从 `fit2/c00-integration` 最新 tip 创建 worktree `.worktrees/c15` 派发。
