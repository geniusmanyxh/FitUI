# E05 评审报告 — 设计系统完善

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/e05-design-system`（tip `5df4b72`，代码 `bdc73af`，基准 `b05188e`；提交 `51a761f`/`868d2d2`/`f89163c`/`5cc2b68`/`8fe8f3e`/`bdc73af`/`5df4b72`）
- 合并提交：`f7f4cf9`（`--no-ff` 合并入 `fit2/e00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/e05` 复跑 15 项检查全部通过，含 visual 94、a11y 300、chromium-desktop-1440 e2e 201）

## 一、需求符合性评审

| 任务卡 E05 / ADR-008 §3 E05 要求 | 判定 | 证据 |
|---|---|---|
| 保留深海青设计语言 | ✅ | 既有 15 组语义色与色板不变；`tests/unit/theme/tokens.test.ts` 既有精确断言保持通过 |
| 统一尺寸/字号/间距/圆角/阴影/动效语义变量 | ✅ | primitive 新增 13 令牌（pill/circle 圆角、5 动效时长、3 缓动、3 字重）；新增 `semantic-tokens.css`（排版别名 8、动效别名 12、禁用/加载透明度、明暗两套阴影 xs/sm/md/lg、遮罩、hover/active 状态层 + 无 JS 兜底）；`index.css` 聚合顺序 primitive → semantic → semantic-tokens → base；组件 CSS 零硬编码十六进制色（Lead 复核 grep） |
| 补齐 Focus/Hover/Active/Disabled/Loading/Readonly/Error 状态 | ✅ | 33 UI + 6 AI 组件 CSS 迁移语义令牌并补齐状态；修复 hover 覆盖 focus/校验边框（`:where(...)` 排除 `:focus-within` 与 error/success/warning）；`component-states.test.ts` 308 行断言 |
| 暗色模式边框/文本/浮层/禁用检查 | ✅ | 删除组件内 `[data-fit-theme='dark']` 覆盖，改用语义阴影/遮罩（修复 Message/Notification/Card/Menu 暗色光晕）；e2e 验证暗色语义令牌计算值、阴影/遮罩、明暗对比度 WCAG AA |
| 品牌色切换传递到组件及 Teleport 内容 | ✅ | `brand-teleport` 集成场景：`#0369a1` → `#b91c1c` 动态切换，Dialog/Drawer/Select 下拉/Tooltip/Popover/Dropdown/MessageHost/NotificationHost/全屏 Loading 全部继承 `data-fit-theme` 与品牌四变量；暗色切换后同样继承 |
| 支持减少动态效果偏好 | ✅ | 全局 `base.css` + 组件级 `prefers-reduced-motion` 补齐（Loading/Skeleton/Progress/Table/Tabs/Menu/Pagination/Select/Dropdown/Switch/Tag/Breadcrumb/CodeBlock/AI Sender/Prompts/Bubble/BubbleList 等）；e2e `emulateMedia({ reducedMotion: 'reduce' })` 验证动画关闭与恢复 |
| 组件状态展示矩阵，与视觉回归和主题编辑器共用 | ✅ | `packages/theme/src/state-matrix.ts` 共享数据源（8 状态 × 25 组件、`getStateMatrixCellId`）；docs `/theme/states`（`StateMatrix.vue` + DemoFrame）；主题编辑器 `STATE_PREVIEW_ITEMS` / `buildStatePreviewVars` 状态预览条；视觉回归 `e05-state-matrix.spec.ts`（34 张新基准）；两个状态矩阵示例页（`core/config-provider/state-matrix`、`ai/chat/state-matrix`） |

## 二、工程质量评审

- 改动范围：123 文件，全部在任务卡 allowed paths 内（`packages/{theme,ui,ai}/src/**`、`apps/docs/**`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/*/package.json` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/e05-tdd-red.log`（4 文件失败 / 36 failed | 4 passed，exit 1）→ 实现后绿。
- 视觉基准：新增 34 张 `e05-state-matrix-*.png`；更新 12 张既有基准（`a02-{light,dark}` AI Sender disabled/loading、`q04-state-input-*` 8 张与 `q04-state-textarea-focus-*` 2 张 readonly、`playground-{light,dark}` 首页新增两个示例链接）。Lead 复核 diff 图（`renders/FITU-12/diffs/`）：a02 diff 仅禁用/生成中 Sender 区域；q04-state-input diff 仅 readonly/状态单元格；playground diff 为列表整体下移（新增两个链接）——均为预期状态补齐，接受。
- 公共 API：`@fit-internal/theme` 根入口新增 `FIT_STATE_MATRIX_STATES`/`FIT_STATE_MATRIX_COMPONENTS`/`getStateMatrixComponent`/`getStateMatrixStatesFor`/`getStateMatrixCellId` 与类型；新增 CSS 令牌；移除未文档化内部变量 `--fit-dialog-mask`/`--fit-drawer-mask`/`--fit-drawer-shadow`；`check:api` 0 差异、`check:coverage` 35/35。
- 两轮自评审发现并修复：Dropdown 菜单插槽、hover 特异性覆盖 focus/校验边框、Form 禁用标签 opacity 对比度、Switch 可访问名、主题编辑器状态预览对比度、Tooltip 裁剪、Popover 断言目标、死令牌清理、文档对比度数值核对。
- 遗留说明（接受，不阻塞）：
  1. 本机仅 Chromium；Firefox/WebKit 未运行（e2e 颜色断言已用正则兼容 `color-mix` 序列化差异；全量跨浏览器矩阵由 E01 夜间/发布候选 workflow 覆盖）。
  2. `:where()` 降低 hover 特异性要求现代浏览器（Chrome 88+/Firefox 78+/Safari 14+），与 Vue 3.6 / Vite 8 目标环境一致。
  3. 状态矩阵示例页为静态摆拍（hover/active/focus 由视觉回归与 e2e 驱动真实交互），不替代组件交互测试。
  4. 主题编辑器状态预览为静态视觉样本，不承载交互逻辑。
  5. 12 张既有视觉基准已按 diff 证据更新（见上）。

## 三、Lead 复跑验证（.worktrees/e05，合并前）

日志：`gate-logs/e05-lead-verify.log`（2026-12-28 01:29–01:44 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（95 文件 / 1326 用例） |
| `pnpm test:coverage` | PASS（95 文件 / 1326 用例；Statements 99.21% / Branches 95.45% / Functions 99.36% / Lines 99.85%；公共工具 13/13 100%） |
| `pnpm build` | PASS |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（35 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `pnpm test:visual` | PASS（94 passed，1.2m） |
| `pnpm test:a11y` | PASS（300 passed，3.0m） |
| e2e（chromium-desktop-1440：`tests/e2e/components`、`tests/e2e/ai`、`tests/e2e/integration`、`tests/e2e/docs/d05.spec.ts`） | PASS（201 passed，2.8m；含新增 `e05-design-system.spec.ts` 8 用例） |

## 四、结论

ACCEPTED。合并提交 `f7f4cf9`；E05 状态 ACCEPTED。Alpha.3 全部任务（E01–E05）完成，进入阶段验收（`reports/alpha3-acceptance.md`）。
