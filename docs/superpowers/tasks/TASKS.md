# 任务总清单（Lead 统一维护状态）

状态流：BACKLOG → READY → IN_PROGRESS → SELF_TESTED → IN_REVIEW → APPROVED → MERGED → ACCEPTED；阻塞记 BLOCKED。
任务卡详情：本目录 `<ID>.md`（派发时由 Lead 补基准 SHA/路径/端口）。范围依据计划第七/八/九/十二章。

> **2026-12-27 状态纠正（U00）**：按 `docs/superpowers/reports/I06-final-acceptance.md` 与
> `gate-logs/lead-final-verify2.log`（VERIFY_EXIT=0，unit995/package48/treeshake29/e2e2772/
> visual59/a11y294）及 `fdc3f30` 合并入 `dev-vite8` 的证据，纠正历史任务状态：
> C05/C06/C08 `READY`→`ACCEPTED`；C07/C09/C10/C11/D03/Q01/A01/A02/D04/A03/D05/Q02/Q03/Q04/R01
> `BACKLOG`→`ACCEPTED`；I01-I06 `持续`→`ACCEPTED`。历史状态保留于 Git 历史（`625a4a4` 及更早）。

| ID      | 标题                                                              | 分支                  | Worktree                 | 依赖                    | 阶段 | 状态     |
| ------- | ----------------------------------------------------------------- | --------------------- | ------------------------ | ----------------------- | ---- | -------- |
| I00     | 阶段0：骨架/版本/验证/规范/任务卡                                 | fit2/integration      | .worktrees/integration   | —                       | 0    | ACCEPTED |
| P01     | 构建系统、清单生成器、Resolver、Vapor 自动导入、类型声明、tarball | fit2/p01-build        | .worktrees/p01（已回收） | I00                     | 1    | ACCEPTED |
| P02     | Design Tokens、明暗主题、FitConfigProvider、useTheme              | fit2/p02-theme        | .worktrees/p02（已回收） | I00                     | 1    | ACCEPTED |
| P03     | Vitest 项目化、Vapor 测试宿主、Playwright、视觉/无障碍工具        | fit2/p03-testing      | .worktrees/p03（已回收） | I00                     | 1    | ACCEPTED |
| C01     | FitButton/FitIcon/FitDivider 设计样板                             | fit2/c01-button       | .worktrees/c01（已回收） | P01,P02,P03             | 2    | ACCEPTED |
| D01     | VitePress 首页/导航/主题/分类隔离                                 | fit2/d01-docs-shell   | .worktrees/d01（已回收） | P01,P02,P03             | 2    | ACCEPTED |
| D02     | Playground/DemoFrame/Props 调试/源码同步                          | fit2/d02-playground   | .worktrees/d02（已回收） | P01,P02,P03             | 2    | ACCEPTED |
| C02     | Tag/Badge/Avatar/Progress                                         | fit2/c02-display      | .worktrees/c02（已回收） | C01                     | 3A   | ACCEPTED |
| C03     | Card/Empty/Skeleton/Result                                        | fit2/c03-content      | .worktrees/c03（已回收） | C01                     | 3A   | ACCEPTED |
| C04     | Checkbox/Radio/Switch/Form                                        | fit2/c04-form         | .worktrees/c04（已回收） | C01                     | 3A   | ACCEPTED |
| C05     | Input/InputNumber/Textarea                                        | fit2/c05-input        | .worktrees/c05（已回收） | C04(表单上下文)         | 3B   | ACCEPTED |
| C06     | Dialog/Drawer/Loading + 公共浮层管理                              | fit2/c06-overlay      | .worktrees/c06（已回收） | C01                     | 3B   | ACCEPTED |
| C08     | Alert/Message/Notification                                        | fit2/c08-feedback     | .worktrees/c08（已回收） | C01（浮层联调依赖 C06） | 3B   | ACCEPTED |
| C07     | Tooltip/Popover/Dropdown                                          | fit2/c07-popup        | .worktrees/c07（已回收） | C06(浮层接口)           | 4A   | ACCEPTED |
| C09     | Table/Pagination                                                  | fit2/c09-table        | .worktrees/c09（已回收） | C01                     | 4A   | ACCEPTED |
| C10     | Menu/Tabs/Breadcrumb                                              | fit2/c10-nav          | .worktrees/c10（已回收） | C01                     | 4A   | ACCEPTED |
| C11     | Select/CodeBlock                                                  | fit2/c11-select       | .worktrees/c11（已回收） | C06,C05,C07             | 4B   | ACCEPTED |
| D03     | 基础组件文档总览/搜索/API 检查                                    | fit2/d03-docs-core    | .worktrees/d03（已回收） | C02-C10,D01,D02         | 4B   | ACCEPTED |
| Q01     | 基础组件全量 E2E 与迁移对照矩阵                                   | fit2/q01-e2e          | .worktrees/q01（已回收） | C02-C11                 | 4B   | ACCEPTED |
| A01     | FitAiMarkdown/FitAiBubble                                         | fit2/a01-markdown     | .worktrees/a01（已回收） | 阶段4验收               | 5A   | ACCEPTED |
| A02     | FitAiSender/FitAiPrompts                                          | fit2/a02-sender       | .worktrees/a02（已回收） | 阶段4验收               | 5A   | ACCEPTED |
| D04     | AI 独立文档区与聊天示例框架                                       | fit2/d04-docs-ai      | .worktrees/d04（已回收） | D01,D02                 | 5A   | ACCEPTED |
| A03     | FitAiBubbleList/FitAiChat                                         | fit2/a03-chat         | .worktrees/a03（已回收） | A01,A02                 | 5B   | ACCEPTED |
| D05     | 在线主题编辑器                                                    | fit2/d05-theme-editor | .worktrees/d05（已回收） | P02,D02                 | 5B   | ACCEPTED |
| Q02     | AI 交互/流式/Markdown 测试                                        | fit2/q02-ai-test      | .worktrees/q02（已回收） | A01-A03                 | 5B   | ACCEPTED |
| Q03     | 性能基准/构建体积/Tree Shaking                                    | fit2/q03-perf         | .worktrees/q03（已回收） | 阶段5验收               | 6    | ACCEPTED |
| Q04     | 无障碍/视觉回归/移动端                                            | fit2/q04-quality      | .worktrees/q04（已回收） | 阶段5验收               | 6    | ACCEPTED |
| R01     | 迁移指南/发布说明/Changesets                                      | fit2/r01-release      | .worktrees/r01（已回收） | Q01                     | 6    | ACCEPTED |
| I01-I06 | Lead：调度/公共配置/评审/集成/最终切换与候选包                    | fit2/integration      | .worktrees/integration   | 各阶段                  | 0-6  | ACCEPTED |

## Alpha.2 升级任务（2026-12-27 起）

| ID  | 标题                              | 分支                 | Worktree                 | 依赖            | 阶段    | 状态        |
| --- | --------------------------------- | -------------------- | ------------------------ | --------------- | ------- | ----------- |
| U00 | 建立升级基线及任务管理            | fit2/u00-integration | .worktrees/integration   | —               | Alpha.2 | ACCEPTED    |
| U01 | 修复发布包 TypeScript 声明        | fit2/u01-public-types | .worktrees/u01          | U00             | Alpha.2 | ACCEPTED    |
| U02 | 修复按需样式与依赖关系            | fit2/u02-style-deps  | .worktrees/u02           | U01             | Alpha.2 | ACCEPTED    |
| U03 | 修复文档示例复制与文档质量检查    | fit2/u03-doc-examples | .worktrees/u03          | U01、U02        | Alpha.2 | ACCEPTED    |
| U04 | 修复 FitTable 核心状态管理        | fit2/u04-table-state | .worktrees/u04           | U00             | Alpha.2 | ACCEPTED    |
| U05 | 建立真实发布包消费验收体系        | fit2/u05-consumer    | .worktrees/u05           | U01～U04        | Alpha.2 | ACCEPTED    |

## Alpha.3 工程体系升级任务（2026-12-27 起）

契约：`docs/superpowers/decisions/ADR-008-alpha3-engineering-contracts.md`；集成分支 `fit2/e00-integration`（从 Alpha.2 验收 tip `157ac0d` 创建）。

| ID  | 标题             | 分支                  | Worktree               | 依赖     | 阶段    | 状态    |
| --- | ---------------- | --------------------- | ---------------------- | -------- | ------- | ------- |
| E01 | 优化 CI 持续集成 | fit2/e01-ci           | .worktrees/e01         | —        | Alpha.3 | ACCEPTED |
| E02 | 提高测试覆盖质量 | fit2/e02-coverage     | .worktrees/e02         | E01      | Alpha.3 | ACCEPTED |
| E03 | 性能基准制度化   | fit2/e03-perf         | .worktrees/e03         | E01      | Alpha.3 | ACCEPTED |
| E04 | 国际化体系       | fit2/e04-i18n         | .worktrees/e04         | E02、E03 | Alpha.3 | ACCEPTED |
| E05 | 设计系统完善     | fit2/e05-design-system | .worktrees/e05        | E04      | Alpha.3 | ACCEPTED |

Alpha.3 按负责人方案采用串行顺序：E01 → E02 → E03 → E04 → E05（设备 worker 单线程；E04/E05 同改组件源码与样式，串行避免冲突）。
端口分配：E01 5134/5386/5396、E02 5135/5387/5397、E03 5136/5388/5398、E04 5137/5389/5399（docs 5358）、E05 5138/5390/5400（docs 5359）。

阶段验收：`reports/alpha3-acceptance.md`（2026-12-28 通过；集成 tip `f2cde56`；E01–E05 全部 ACCEPTED）。

## Beta.1 基础组件能力补齐任务（2026-12-28 起）

契约：`docs/superpowers/decisions/ADR-009-beta1-component-contracts.md`；集成分支 `fit2/b00-integration`（从 Alpha.3 验收 tip `659af09` 创建）。

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| B01 | FitDatePicker 日期选择器 | fit2/b01-date-picker | .worktrees/b01 | — | Beta.1 | ACCEPTED |
| B02 | FitDateRangePicker 日期区间选择器 | fit2/b02-date-range-picker | .worktrees/b02 | B01 | Beta.1 | ACCEPTED |
| B03 | FitTimePicker 时间选择器 | fit2/b03-time-picker | .worktrees/b03 | B01、B02 | Beta.1 | ACCEPTED |
| B04 | FitUpload 上传 | fit2/b04-upload | .worktrees/b04 | B03 | Beta.1 | ACCEPTED |
| B05 | FitSpace 间距 | fit2/b05-space | .worktrees/b05 | B04 | Beta.1 | ACCEPTED |
| B06 | FitGrid / FitGridItem 栅格 | fit2/b06-grid | .worktrees/b06 | B05 | Beta.1 | ACCEPTED |
| B07 | FitTree 树形控件 | fit2/b07-tree | .worktrees/b07 | Beta.2 C15 | Beta.1 | BACKLOG |
| B08 | FitTreeSelect 树形选择 | fit2/b08-tree-select | .worktrees/b08 | Beta.2 C15 | Beta.1 | BACKLOG |
| B09 | FitCascader 级联选择 | fit2/b09-cascader | .worktrees/b09 | Beta.2 C15 | Beta.1 | BACKLOG |
| B10 | FitLayout 布局 | fit2/b10-layout | .worktrees/b10 | Beta.2 C15 | Beta.1 | BACKLOG |

Beta.1 按负责人方案采用串行顺序：B01 → B02 → B03 → B04 → B05 → B06（设备 worker 单线程；B01–B03 共享日期/时间工具与弹层模式，串行避免冲突）。B07–B10（P2）待 Beta.2 C15 订单管理参考应用需求验证后另行派发。
端口分配：B01 5139/5401/5411（docs 5379）、B02 5140/5402/5412（docs 5380）、B03 5141/5403/5413（docs 5381）、B04 5142/5404/5414（docs 5382）、B05 5143/5405/5415（docs 5383）、B06 5144/5406/5416（docs 5384）；B07–B10 待分配。

阶段验收：`reports/beta1-acceptance.md`（2026-12-28 通过；集成 tip `7719cae`；B01–B06 全部 ACCEPTED；B07–B10 保持 BACKLOG）。

批次并行规则：同一批次 ≤3 开发智能体；评审智能体占名额；依赖未满足不派发。
Alpha.2 按负责人方案采用串行顺序：U00 → U01 → U02 → U03 → U04 → U05。
每批次集成后 Lead 跑 `pnpm verify` + 受影响模块测试；阶段门槛见计划第十二章与 ADR-007 §5。

## Beta.2 企业级核心组件增强任务（2026-12-28 起）

契约：`docs/superpowers/decisions/ADR-010-beta2-enterprise-contracts.md`；集成分支 `fit2/c00-integration`（从 Beta.1 验收 tip `bcdbf71` 创建）。

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| C12 | FitTable 企业级能力升级 | fit2/c12-table | .worktrees/c12 | — | Beta.2 | ACCEPTED |
| C13 | FitForm 表单能力增强 | fit2/c13-form | .worktrees/c13 | C12 | Beta.2 | ACCEPTED |
| C14 | FitSelect 增强 | fit2/c14-select | .worktrees/c14 | C13 | Beta.2 | ACCEPTED |
| C15 | 订单管理参考应用 | fit2/c15-admin-example | .worktrees/c15 | C12、C13、C14 | Beta.2 | ACCEPTED |
| C16 | Beta.2 性能回归修复（FitTable 渲染 / FitForm 校验 / FitSelect 键盘导航） | fit2/c16-perf-fix | .worktrees/c16 | C12、C13、C14 | Beta.2 | ACCEPTED |

Beta.2 按负责人方案采用串行顺序：C12 → C13 → C14 → C15（设备 worker 单线程；C12/C13/C14 同改 `packages/ui/src`，C15 依赖 C12–C14 能力）。C16 为阶段验收发现的性能回归修复（C12/C13/C14 默认路径）；C13 另有全量 e2e 暴露的文档搜索词与 Drawer 滚动测试修复（`bd2b1d7` 合并）。Beta.2 阶段验收通过：`reports/beta2-acceptance.md`。
端口分配：C12 5145/5407/5417（docs 5386）、C13 5146/5408/5418（docs 5387）、C14 5147/5409/5419（docs 5388）、C15 5148/5410/5420（docs 5389）。
B07–B10（Beta.1 P2，BACKLOG）在 C15 订单管理参考应用需求验证后评估：订单应用不依赖树形/级联/布局组件，默认保持 BACKLOG，由负责人决定是否另起批次。

## RC.1 发布候选任务（2026-12-30 起；Beta.3 已验收并入）

> **2026-12-30 调整**：负责人指示先执行 Beta.3（见下方 Beta.3 段与 `docs/superpowers/decisions/ADR-012-beta3-ai-suite-contract.md`）。R02 照常完成并合并；R06 移交 Beta.3 A09。Beta.3 于 2026-12-31 阶段验收通过并合并入 `fit2/rc-integration`；Lead 已刷新 `check:api-freeze` 冻结基线，RC.1 恢复推进。

契约：`docs/superpowers/decisions/ADR-011-rc1-release-candidate-contract.md`；集成分支 `fit2/rc-integration`（从 `dev-vite8` @ `cbd07f3` 创建；Beta.2 验收 tip `50c5919` 已合并入 `dev-vite8` → `cbd07f3` 并推送，Beta.1/Beta.2 任务 worktree 与已合并 `fit2/*` 本地分支已清理；Beta.3 已并入）。

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| R02 | 公开 API 冻结清单与变更对比检查 | fit2/r02-api-freeze | .worktrees/r02（已回收） | — | RC.1 | ACCEPTED（合并 `9d9010a`，`reports/R02-review.md`；基线已按 Beta.3 刷新 `d73bbc1`） |
| R03 | 公开包声明与 exports 审计 | fit2/r03-package-audit | .worktrees/r03（已回收） | R02 | RC.1 | ACCEPTED（合并 `06263fd`，`reports/R03-review.md`） |
| R04 | 旧公开导出（43）与旧测试（332）迁移核对 | fit2/r04-migration-audit | .worktrees/r04（已回收） | R03 | RC.1 | ACCEPTED（合并 `5d12c3d` + 复核修复 `2c3f6eb`，`reports/R04-review.md`） |
| R05 | 1.x → 2.0 迁移参考项目 `apps/migration-example/` | fit2/r05-migration-example | .worktrees/r05（已回收） | R04 | RC.1 | ACCEPTED（合并 `91ee4ff`，`reports/R05-review.md`） |
| R06 | AI 工作台参考应用 `apps/ai-workspace-example/` | —（移交 Beta.3 A09） | .worktrees/a09（已回收） | A04–A08 | RC.1→Beta.3 | DONE（A09 ACCEPTED，合并 `64243f8`；R09 复验） |
| R07 | 工具链与浏览器兼容矩阵 | fit2/r07-compat-matrix | .worktrees/r07（已回收） | R05 | RC.1 | ACCEPTED（合并 `8f45245`，`reports/R07-review.md`；Firefox TimePicker 缺陷移交 R07F） |
| R07F | 修复 Firefox 下 FitTimePicker 列容器进入 Tab 序列（R07 失败项 C） | fit2/r07f-timepicker-tab | .worktrees/r07f（已回收） | R07 | RC.1 | ACCEPTED（合并 `85c6b95`，`reports/R07F-review.md`） |
| R08T | 测试稳定性：api-freeze CLI 临时副本用例显式超时（断言不变） | fit2/r08t-api-freeze-timeout | .worktrees/r08t（已回收） | R07F | RC.1 | ACCEPTED（合并 `d7460f4`，`reports/R08T-review.md`） |
| R08 | 升级指南、FAQ、版本变更说明与已知限制 | fit2/r08-release-docs | .worktrees/r08（已回收） | R08T | RC.1 | ACCEPTED（合并 `dbe0f8e`，`reports/R08-review.md`） |
| R09 | 本地候选版本 2.0.0-rc.1 / 1.0.0-rc.1 与 RC.1 验收 | fit2/rc-integration（Lead） | .worktrees/integration | R03–R08 | RC.1 | ACCEPTED（版本 `5018bc4`、基线 `5305ef2`，`reports/rc1-acceptance.md`） |

RC.1 按负责人方案 §8.1 八项清单执行。Beta.3 先行（A04–A09，`fit2/beta3-integration`）已验收并合并入 `fit2/rc-integration`；RC.1 全部任务完成并验收通过（`reports/rc1-acceptance.md`，2027-01-01，验收代码 tip `5305ef2`）：本地候选 `@geniusmanyxh/fit-ui@2.0.0-rc.1` / `@geniusmanyxh/fit-ai@1.0.0-rc.1` 已由 changesets 落盘，冻结基线版本字段已刷新，Chromium e2e 1492/36/0、visual 169、a11y 518/2（既有环境问题）、verify:release 20 个非浏览器步骤通过（test:perf 空闲复跑通过）；2027-01-01 已按负责人指示 `--no-ff` 合并入 `dev-vite8`（`7e4424e`，本地未推送）并清理 `fit2/rc-integration`、`fit2/beta3-integration` 分支与 worktree。R03（合并 `06263fd`）、R04（合并 `5d12c3d` + 复核修复 `2c3f6eb`）、R05（合并 `91ee4ff`）、R07（合并 `8f45245`）、R07F（合并 `85c6b95`）、R08T（合并 `d7460f4`）与 R08（合并 `dbe0f8e`，`reports/R08-review.md`：升级指南/FAQ/已知限制/更新日志 rc.1 条目，a11y docs 9 页 × 明暗 18 passed）已 ACCEPTED；R07 兼容矩阵实测 Chromium 全量 e2e 1492/36/0、visual 169、a11y 514/2（既有环境问题）、12 项目首跑 4458/18/108（14 项测试基础设施已修；4 项 Firefox TimePicker Tab 焦点缺陷由 R07F 修复：三列 `.fit-time-picker__list` 加 `tabindex="-1"`，b03 12 项目 84 passed）；以 Beta.3 后的实际状态为准（AI 组件 14 个、公开示例 174 个、参考应用 6 个含 `apps/ai-workspace-example/` 与 `apps/migration-example/`；verify 18 步、verify-release 23 步、ci integration 20 步；R03 审计锁定 ui 41 组件/89 子路径、ai 14 组件/35 子路径；R04 迁移核对 43/43 导出、332/332 旧测试闭环，R01 勘误见 `reports/RC-migration-audit.md` §五，已由 R08 写入升级指南）。
端口分配：R02 5150/5430/5440（docs 5391）、R03 5151/5431/5441（docs 5392）、R04 5152/5432/5442（docs 5393）、R05 5153/5433/5443（docs 5394）、R06 5154/5434/5444（docs 5395）、R07 5155/5435/5445（docs 5396）、R07F 5158/5450/5460（docs 5399）、R08T 5159/5451/5461（docs 5400）、R08 5156/5436/5446（docs 5397）、R09 5157/5437/5447（docs 5398）。
交付状态：`dev-vite8` @ `7e4424e`（含 RC.1，本地，未推送）；推送、发布、tag、部署待负责人指示。

## Beta.3 AI 组件体系升级任务（2026-12-30 起，2026-12-31 验收通过）

契约：`docs/superpowers/decisions/ADR-012-beta3-ai-suite-contract.md`；集成分支 `fit2/beta3-integration`（从 `dev-vite8` @ `cbd07f3` 创建，worktree `.worktrees/beta3-integration`）。负责人 2026-12-30 指示先执行 Beta.3（AI 工作台参考应用依赖 Beta.3）；RC.1 暂停推进（R02 已派发的 API 冻结工具照常完成；R03–R05、R07–R09 待 Beta.3 验收后继续；原 RC.1 R06 AI 工作台移交本阶段 A09）。

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| A04 | 新增 FitAiActions / FitAiSources / FitAiAttachments | fit2/a04-ai-actions-sources-attachments | .worktrees/a04（已回收） | — | Beta.3 | ACCEPTED（合并 `fba1685`，`reports/A04-review.md`） |
| A05 | 新增 FitAiConversations / FitAiWelcome / FitAiSuggestion | fit2/a05-ai-conversations-welcome-suggestion | .worktrees/a05（已回收） | A04 | Beta.3 | ACCEPTED（合并 `0a349cb`，`reports/A05-review.md`） |
| A06 | 新增 FitAiThinking / FitAiToolCall | fit2/a06-ai-thinking-toolcall | .worktrees/a06（已回收） | A05 | Beta.3 | ACCEPTED（合并 `8b601c8`，`reports/A06-review.md`） |
| A07 | Markdown 性能优化（方案 §7.3） | fit2/a07-markdown-perf | .worktrees/a07（已回收） | A06 | Beta.3 | ACCEPTED（合并 `d4e070c`，`reports/A07-review.md`） |
| A08 | BubbleList 长会话优化（方案 §7.4） | fit2/a08-bubble-list-history | .worktrees/a08（已回收） | A07 | Beta.3 | ACCEPTED（合并 `3c76cc3`，`reports/A08-review.md`） |
| A09 | AI 工作台参考应用 `apps/ai-workspace-example/`（方案 §7.5） | fit2/a09-ai-workspace-example | .worktrees/a09（已回收） | A04–A08 | Beta.3 | ACCEPTED（合并 `64243f8`，`reports/A09-review.md`） |

Beta.3 串行顺序：A04 → A05 → A06 → A07 → A08 → A09（设备 worker 单线程；A04–A06 都改 `packages/ai/src/generated/*`、`packages/ai/package.json`、AI 文档、playground 基准与计数断言）。
端口分配：A04 5158/5450/5460（docs 5399）、A05 5159/5451/5461（5400）、A06 5160/5452/5462（5401）、A07 5161/5453/5463（5402）、A08 5162/5454/5464（5403）、A09 5163/5455/5465（5404）。
Beta.3 阶段验收通过：`reports/beta3-acceptance.md`（2026-12-31，验收 tip `24d5464`；A04–A09 全部 ACCEPTED；AI 组件 6→14、公开示例 148→174、视觉套件 166）。`fit2/beta3-integration` 已合并入 `fit2/rc-integration`（本地，合并 `07cafd0`、顺序断言修正 `b6e3887`、基线刷新 `d73bbc1`），Lead 已刷新 API 冻结基线，RC.1 继续 R03–R05、R07–R09。

## 下一阶段：FitUI 2.0 全面优化升级与多智能体协同（N00 起，2027-01-01）

> 契约与依据：方案 `docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`（N00 已归档）；
> 阶段决策 ADR-013～ADR-018（`docs/superpowers/decisions/`）。
> 状态机沿用 BACKLOG → READY → IN_PROGRESS → READY_FOR_REVIEW → 双轮评审 → ACCEPTED；阻塞记 BLOCKED。
> 任务卡详情：本目录 `N01.md`–`N05.md`（N06 为 Lead 集成验收，不设卡）。分支前缀 `fit2/`。

### N00 集成初始化（Lead）

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| N00 | Lead 初始化与契约冻结（基准核对/方案归档/门禁复跑/端口接线/ADR-013..018/API 审批清单/任务卡） | fit2/n00-integration | .worktrees/integration | — | M0 | READY_FOR_REVIEW |

### N01–N06（M1：RC.2 质量提升，公开 API 冻结）

| ID  | 标题 | 分支 | Worktree | 依赖 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| N01 | 表格加载状态契约修复 | fit2/n01-table-loading | .worktrees/n01 | N00 | M1 | ACCEPTED（合并 d089da5） |
| N02 | 订单管理应用体验与移动端修复 | fit2/n02-admin-ux | .worktrees/n02 | N00 | M1 | ACCEPTED（合并 d680d07） |
| N03 | AI 工作台首屏与移动交互修复 | fit2/n03-ai-mobile | .worktrees/n03 | N00 | M1 | ACCEPTED（合并 8e7541e） |
| N04 | 表单与弹层一致性专项 | fit2/n04-form-overlay | .worktrees/n04 | N00 | M1 | ACCEPTED（合并 1074590） |
| N05 | 测试稳定性与发布文档修复 | fit2/n05-stability-docs | .worktrees/n05 | N00 | M1 | ACCEPTED（合并 eb0398b） |
| N06 | RC.2 集成验收（Lead） | fit2/n00-integration | .worktrees/integration | N01–N05 | M1 | ACCEPTED（2.0.0-rc.2 形成，见 m1-rc2-acceptance.md） |

派发顺序（方案第十三章，每批 ≤3）：01 批 N01｜N02｜N03 并行（Agent A/B/C）；02 批 N04｜N05（A/B）+ 评审（C）；03 批 N06 Lead 验收。基准与端口见 ADR-013；任务卡 `base` 字段在派发时由 Lead 填实际集成 SHA。

### M2–M8 里程碑任务（BACKLOG，派发时由 Lead 建卡）

| 里程碑 | 任务编号 | 状态 |
| --- | --- | --- |
| M2 Design 2.1 视觉 | V01–V07 | BACKLOG |
| M3 企业基础组件 | B07–B12 | BACKLOG |
| M4 高级表格与表单 | T01–T08 | BACKLOG |
| M5 AI 工作台 | A10–A16 | BACKLOG |
| M6 业务场景与文档 | NX-P01–NX-P04、DX01、DX02 | BACKLOG |
| M7 兼容性与质量 | Q10–Q15 | BACKLOG |
| M8 正式候选交付 | S01–S03 | BACKLOG |

## 交付报告归档

`docs/superpowers/reports/<ID>-report.md`（开发智能体在自己 worktree 提交，随合并进入集成分支）；
Lead 评审结论与阶段验收报告同目录 `<ID>-review.md` / `stage-<n>-acceptance.md`。
