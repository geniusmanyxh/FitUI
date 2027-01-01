# N03 交付报告 — AI 工作台首屏布局与移动端交互修复

- 阶段：M1（RC.2 质量提升，方案第五章 N03 / 任务卡 `docs/superpowers/tasks/N03.md`）
- 执行智能体：fit2-n03-ai-mobile（向 Lead/Captain FitUI 汇报）
- 日期：2027-01-01
- 分支：`fit2/n03-ai-mobile`；worktree：`.worktrees/n03`（独立 `pnpm install --frozen-lockfile`，独立 node_modules）
- 基准 SHA：`a52e956`（fit2/n00-integration tip，与任务卡派发一致）
- 受验代码 SHA：行为提交 `b8093e9`（本报告与证据提交后的分支 tip 见 §十一 提交记录）
- 端口组：Agent C 组（ADR-013 §2.4）：FIT_PLAYGROUND_PORT=5530 / FIT_DOCS_PORT=5531 / FIT_TEST_PORT=5532 / FIT_GALLERY_TEST_PORT=5533 / FIT_ADMIN_TEST_PORT=5534 / FIT_AI_WORKSPACE_TEST_PORT=5535 / FIT_MIGRATION_TEST_PORT=5536 / FIT_DOCS_PREVIEW_PORT=5537 / FIT_AI_MOCK_PORT=5538

## 一、任务信息与范围核对

| 项 | 内容 |
| --- | --- |
| 范围 | 仅 `apps/ai-workspace-example/` 及其 e2e/visual/a11y/单测（任务卡 allowed_paths 内） |
| 禁改项核对 | 未修改 `packages/` 公共组件源码；未触碰 N01 等其他任务的文件与证据；未推送远程/打 tag/发布 |
| API 冻结 | 未新增/修改公开 Props/Events/Slots/Exposes/导出类型（详见 §五） |

## 二、原始需求与复现（改造前缺陷）

需求（任务卡验收 1–4 + 方案 N03）：视口断点三档布局；聊天区视口高度策略（svh/dvh/安全区）；低频操作收入「更多」菜单；输入区多行/附件/发送/停止；关闭侧栏焦点恢复；390×844 冷启动验收。

改造前复现（TDD 失败证据，`gate-logs/n03-e2e-mobile-coldstart-fail.log`）：

1. 390×844 冷启动：`styles.css` 在 ≤767px 将 `.aiw-app` 改为 `height: auto`、`.aiw-chat__body` 固定 420px，会话列表以 `max-height: 240px` 常驻首屏顶部 → 新测试断言 `sidebarShown === false` 失败（实测 `true`），输入区被会话列表挤出可视区域。
2. 768–1199px：检查器以 `grid-template-rows: minmax(0, 42%)` 常驻聊天下方第二行，非「两栏 + 可收起」。
3. 检查器/模拟控制与低频操作（清空/删除会话）在窄视口无收纳形态，工具栏按钮直接平铺。
4. 无 svh/dvh、无 safe-area 适配；无抽屉形态与焦点恢复逻辑。

## 三、根因分析与设计依据

- **根因**：应用层样式在窄视口把「布局高度」从视口驱动改成自然文档流（`height: auto` + 固定 420px），破坏了桌面端已有的 flex/grid 高度链，导致首屏被会话列表占据、输入区不可见；且窄视口未做任何信息收纳。
- **设计**（不改 `packages/` 源码，全部为应用层样式/结构）：
  1. 断点状态由 JS `matchMedia` 驱动（`composables/responsive-layout.ts`），与 `styles.css` 媒体查询共用同一组查询串常量：`COMPACT_MAX_QUERY = (max-width: 1199px)`、`MOBILE_MAX_QUERY = (max-width: 767px)`，避免 CSS/JS 双源漂移。
  2. 会话/检查器保持**单一 DOM 实例**，以「常驻列 ↔ fixed 抽屉」两态纯 CSS 切换（`display: none` ↔ `position: fixed` 面板），避免复制组件导致 e2e/axe 双实例与状态分裂。
  3. 抽屉互斥（同一时刻最多展开一个，共享遮罩）、ESC/遮罩关闭、Tab 焦点循环、关闭后焦点恢复到触发按钮——均为应用层实现，未借用 packages 内部 API（应用禁 `@fit-internal` 导入）。
  4. 高度链：`.aiw-app { height: 100vh → 100svh → 100dvh }`（后者覆盖前者），`#app { min-height: 100vh → 100dvh }`；聊天区继续走桌面既有的 `flex: 1 + min-height: 0` 链，移动端仅删除旧的 auto/420px 覆盖；输入区底部安全区用 `max(var(--fit-space-12), env(safe-area-inset-bottom))`，`index.html` 加 `viewport-fit=cover`。
  5. 「更多」菜单用公开组件 `FitDropdown`（`bottom-end`/click），菜单项与桌面按钮共用同一确认弹窗逻辑；触发器为 FitDropdown 自带 `role=button` span（插槽内禁止再放 FitButton，避免 axe `nested-interactive`，见 §七）。
  6. 移动端在会话列表中切换/新建会话后自动收起抽屉（`conversation-sidebar` 新增应用内部 `selected` 事件 → app 收起）；≥768 会话列常驻不受影响。

## 四、实际修改文件（全部在 allowed_paths 内）

| 文件 | 改动 |
| --- | --- |
| `apps/ai-workspace-example/src/app.vue` | 响应式布局状态接线、抽屉面板 role/aria/焦点 trap、遮罩、卸载清理 |
| `apps/ai-workspace-example/src/styles.css` | 视口高度链（vh/svh/dvh）、三档断点网格、抽屉/遮罩样式、安全区、整页禁滚动 |
| `apps/ai-workspace-example/src/components/chat-panel.vue` | 工具栏视口收纳（会话/检查器触发、更多菜单）、移除移动端 420px 固定高度 |
| `apps/ai-workspace-example/src/components/conversation-sidebar.vue` | 会话切换/新建上抛 `selected`；testid 迁移到外层面板（避免重复 testid） |
| `apps/ai-workspace-example/src/components/composer-panel.vue` | 底部安全区 padding |
| `apps/ai-workspace-example/src/components/app-header.vue` | 顶部安全区；≤767px 隐藏副标题压缩首屏、logo 缩小 |
| `apps/ai-workspace-example/index.html` | `viewport-fit=cover` |
| `apps/ai-workspace-example/src/composables/responsive-layout.ts` | **新增**：断点状态机 + 抽屉控制器（焦点恢复/trap/互斥/dispose） |
| `apps/ai-workspace-example/src/__tests__/responsive-layout.test.ts` | **新增**：上述组合式单测 13 例 |
| `apps/ai-workspace-example/src/__tests__/app-source.test.ts` | 导入白名单新增 `@geniusmanyxh/fit-ui/dropdown`（应用内允许清单，非冻结 API） |
| `tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts` | 抽屉助手（开合/互斥/ESC）+ 5 组新用例（冷启动/更多菜单/会话抽屉/检查器抽屉/768–1199 检查器可收起）；存量用例改为抽屉感知路径（未删未 skip） |
| `tests/accessibility/ai-workspace-example/ai-workspace-example.spec.ts` | 移动端用例扩展为「主视图 + 会话抽屉展开态 + 欢迎区 + 检查器抽屉」四段 axe 扫描（未删原断言） |

## 五、API 与兼容影响

- `packages/ui`、`packages/ai` 源码零改动；应用新增 `@geniusmanyxh/fit-ui/dropdown` 公开子路径消费（既有公开 API，`pnpm check:api-freeze` 差异 0，见 §六）。
- 应用内部组件新增事件：`conversation-sidebar` 的 `selected`、`chat-panel` 的 `toggle-sessions`/`toggle-inspector`——均为应用内私有组件，不进入公开 API 冻结范围。
- 视觉基准：1440×900 桌面基准**零变化**（新增元素均 ≤1199/≤767 `display:none`；高度链 dvh==vh==900），`tests/visual/ai-workspace-example/` 基准未更新（见 §七）。

## 六、测试证据（实际命令 + 结果 + 退出码）

TDD 失败证据（实现前，先确认因目标行为缺失而失败）：

| 日志 | 命令 | 退出码 | 失败原因（与目标行为一致） |
| --- | --- | ---: | --- |
| `gate-logs/n03-unit-fail.log` | `pnpm exec vitest run --project unit apps/ai-workspace-example/src/__tests__/responsive-layout.test.ts --maxWorkers=2` | 1 | `Failed to resolve import "../composables/responsive-layout"`（组合式缺失） |
| `gate-logs/n03-e2e-mobile-coldstart-fail.log` | `playwright test --project=chromium-mobile-390 --grep 移动端冷启动` | 1 | `sidebarShown` 期望 false 实得 true（首屏被会话列表占满） |
| `gate-logs/n03-e2e-drawer-fail.log` | `playwright test --project=chromium-mobile-390 --project=chromium-desktop-1440 --grep 抽屉\|更多\|检查器可收起` | 1 | 8 例全失败（抽屉/触发按钮/更多菜单不存在；其中 1 例 strict 冲突系实现进行中 HMR 读到半成品面板，见 §十） |

通过证据（实现后，全部在本 worktree、端口组 C 环境）：

| 门禁 | 命令 | 日志 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 单测（新增组合式） | 同上（实现后） | —（并入全量单测） | 0 | 13 例通过 |
| 应用单测 | `pnpm exec vitest run --project unit apps/ai-workspace-example --maxWorkers=2` | `gate-logs/n03-unit.log` | 0 | **5 文件 / 76 用例全过** |
| e2e 移动端 | `playwright test --project=chromium-mobile-390 --workers=1 tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts` | `gate-logs/n03-e2e-mobile-390.log` | 0 | **16 例全过**（含冷启动几何断言） |
| e2e 桌面/平板 | `playwright test --project=chromium-desktop-1440 --project=chromium-laptop-1280 --project=chromium-tablet-768 --workers=1 …` | `gate-logs/n03-e2e-desktop-tablet.log` | 0 | **48 例全过** |
| e2e 终矩阵（触发器改造后复跑） | 四视口 e2e + visual 同批：`--project=chromium-{desktop-1440,laptop-1280,tablet-768,mobile-390} --project=visual-chromium` | `gate-logs/n03-e2e-final-matrix.log` | 0 | **67 例全过**（64 e2e + 3 visual） |
| 无障碍 | `playwright test --project=a11y-chromium … tests/accessibility/ai-workspace-example/…` | `gate-logs/n03-a11y.log` | 0 | **8 例全过**（含移动端抽屉展开态两例，先修复 axe `nested-interactive` 后复跑见 §七） |
| 视觉 | `playwright test --project=visual-chromium … tests/visual/ai-workspace-example/…` | `gate-logs/n03-visual.log` / 终矩阵 | 0 | 3 例全过，**基准零更新**（明暗基准差异像素数 > 0 断言仍成立） |
| 应用构建 | `pnpm ai-workspace-example:build` | `gate-logs/n03-build.log` | 0 | 构建成功（chunk 体积告警为既有状况，与本任务无关） |
| lint | `pnpm lint`（oxlint .） | `gate-logs/n03-lint.log` | 0 | 0 警告 0 错误 |
| format | `pnpm format:check`（oxfmt --check .） | `gate-logs/n03-format-check.log` | 0 | 全部符合 |
| typecheck | `pnpm typecheck`（vue-tsc --noEmit） | `gate-logs/n03-typecheck.log` | 0 | 通过 |
| API 冻结 | `pnpm check:api-freeze` | `gate-logs/n03-check-api-freeze.log` | 0 | **差异 0 条**（fit-ui 55 组件/179 类型/89 子路径/80 公开值；fit-ai 15/37/35/19） |

e2e 明暗覆盖：`亮暗主题切换与持久化` 用例在四视口三引擎矩阵的 chromium 四视口中全部执行，明暗两主题切换 + 持久化断言通过；视觉明暗基准（1440×900）通过且差异断言通过。

## 七、浏览器与视觉证据

- 浏览器验证为真实执行（Playwright Chromium headless，dev server 经 webServer 启动于 FIT_AI_WORKSPACE_PORT=5535）：冷启动几何断言在 `page.evaluate` 读取 `getBoundingClientRect` 与 `getComputedStyle`，**无任何主动滚动操作**；断言覆盖：输入区/textarea/发送按钮完整位于 390×844 可视区域、会话与检查器默认收起（`sidebarShown=false`）、`.fit-ai-bubble-list__scroll` 可滚动（scrollHeight-clientHeight>0）、`scrollWidth-clientWidth≤1`。
- 抽屉交互证据：切换/新建后抽屉自动收起且焦点恢复到触发按钮（`toBeFocused`）、遮罩点击关闭、ESC 关闭；768–1199 两栏断言（会话列常驻 + 检查器隐藏/可展开）。
- axe 证据：移动端抽屉展开态（`role=dialog` + `aria-modal` + `aria-label`）通过无 serious/critical 违规。首轮发现 `nested-interactive(serious)`（FitButton 嵌入 FitDropdown 触发槽），已改为触发器本体按钮（应用层 `aiw-chat__more-trigger` sm 尺寸），复跑全绿。
- 视觉基准：**未更新任何基准文件**（桌面 1440×900 渲染与基线逐像素一致，maxDiffPixelRatio=0.002 内）。因此无前后截图对比项。

## 八、性能与体积变化

- 未运行性能基准（本任务不触 packages 源码与公共路径，无性能基线变更面）。
- 应用构建产物沿用既有 chunk 告警（`emacs-lisp` shiki 高亮 chunk >500 kB 为既有状况）；本任务新增 1 个应用内组合式（<3 KB 源码），构建成功，无新增依赖。

## 九、两轮评审结果

- 由 Lead/评审智能体执行（本报告 READY_FOR_REVIEW，待双轮评审）。
- 建议复跑入口：`pnpm exec vitest run --project unit apps/ai-workspace-example --maxWorkers=2` 与四视口 e2e 终矩阵命令（§六）。

## 十、未解决风险与遗留

1. **真机软键盘未验证**（任务卡明确允许为待确认项，不阻塞其他验收）：软键盘下 `100dvh` 收缩与 `env(safe-area-inset-*)` 行为需 iOS Safari / Android Chrome 真机确认；浏览器模拟不作为真机证据。
2. `n03-e2e-drawer-fail.log` 中 1 例 strict 冲突为「失败证据采集与实现并行」期间 HMR 读到半成品 app.vue（`aiw-sidebar` testid 暂时出现两处）所致，非终态行为；终态应用已消除重复（testid 收敛到外层面板）。
3. 抽屉无滑入过渡动画（`display: none ↔ flex` 直接切换）：为避免动画/过渡引入截图与断言竞态，本任务选择无过渡；如需过渡由后续视觉任务按 ADR-014 纪律另行处理。
4. 768–1199 视口下检查器抽屉宽度 `min(82vw, 360px)`、移动端会话抽屉 `min(78vw, 320px)` 为本任务确定的形态参数，如 V 阶段视觉精修需调整请在任务卡中明确。

## 十一、Git 提交记录

| SHA | 类型 | 说明 |
| --- | --- | --- |
| `b8093e9` | fix | fix(ai-workspace-example): 修复首屏布局与移动端交互（抽屉化/视口高度/更多菜单/焦点恢复） |
| （本提交） | docs | docs(report): N03 交付报告 |
| （本提交） | chore | chore(gate-logs): 归档 N03 门禁证据 |

提交前核查：`git status --short` 仅含任务范围文件；`git diff --check` 通过；`pnpm lint`/`pnpm format:check`/`pnpm typecheck` 全绿（见 §六）。证据归档遵守例外制度：`gate-logs/n03-*` 仅 `*.log` 与 `*.sha` 以 `git add -f` 归档，未改动他人证据。

## 十二、最终状态

**READY_FOR_REVIEW**
