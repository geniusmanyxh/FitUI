# 任务总清单（Lead 统一维护状态）

状态流：BACKLOG → READY → IN_PROGRESS → SELF_TESTED → IN_REVIEW → APPROVED → MERGED → ACCEPTED；阻塞记 BLOCKED。
任务卡详情：本目录 `<ID>.md`（派发时由 Lead 补基准 SHA/路径/端口）。范围依据计划第七/八/九/十二章。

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
| C05     | Input/InputNumber/Textarea                                        | fit2/c05-input        | .worktrees/c05           | C04(表单上下文)         | 3B   | READY    |
| C06     | Dialog/Drawer/Loading + 公共浮层管理                              | fit2/c06-overlay      | .worktrees/c06           | C01                     | 3B   | READY    |
| C08     | Alert/Message/Notification                                        | fit2/c08-feedback     | .worktrees/c08           | C01（浮层联调依赖 C06） | 3B   | READY    |
| C07     | Tooltip/Popover/Dropdown                                          | fit2/c07-popup        | .worktrees/c07           | C06(浮层接口)           | 4A   | BACKLOG  |
| C09     | Table/Pagination                                                  | fit2/c09-table        | .worktrees/c09           | C01                     | 4A   | BACKLOG  |
| C10     | Menu/Tabs/Breadcrumb                                              | fit2/c10-nav          | .worktrees/c10           | C01                     | 4A   | BACKLOG  |
| C11     | Select/CodeBlock                                                  | fit2/c11-select       | .worktrees/c11           | C06,C05,C07             | 4B   | BACKLOG  |
| D03     | 基础组件文档总览/搜索/API 检查                                    | fit2/d03-docs-core    | .worktrees/d03           | C02-C10,D01,D02         | 4B   | BACKLOG  |
| Q01     | 基础组件全量 E2E 与迁移对照矩阵                                   | fit2/q01-e2e          | .worktrees/q01           | C02-C11                 | 4B   | BACKLOG  |
| A01     | FitAiMarkdown/FitAiBubble                                         | fit2/a01-markdown     | .worktrees/a01           | 阶段4验收               | 5A   | BACKLOG  |
| A02     | FitAiSender/FitAiPrompts                                          | fit2/a02-sender       | .worktrees/a02           | 阶段4验收               | 5A   | BACKLOG  |
| D04     | AI 独立文档区与聊天示例框架                                       | fit2/d04-docs-ai      | .worktrees/d04           | D01,D02                 | 5A   | BACKLOG  |
| A03     | FitAiBubbleList/FitAiChat                                         | fit2/a03-chat         | .worktrees/a03           | A01,A02                 | 5B   | BACKLOG  |
| D05     | 在线主题编辑器                                                    | fit2/d05-theme-editor | .worktrees/d05           | P02,D02                 | 5B   | BACKLOG  |
| Q02     | AI 交互/流式/Markdown 测试                                        | fit2/q02-ai-test      | .worktrees/q02           | A01-A03                 | 5B   | BACKLOG  |
| Q03     | 性能基准/构建体积/Tree Shaking                                    | fit2/q03-perf         | .worktrees/q03           | 阶段5验收               | 6    | BACKLOG  |
| Q04     | 无障碍/视觉回归/移动端                                            | fit2/q04-quality      | .worktrees/q04           | 阶段5验收               | 6    | BACKLOG  |
| R01     | 迁移指南/发布说明/Changesets                                      | fit2/r01-release      | .worktrees/r01           | Q01                     | 6    | BACKLOG  |
| I01-I06 | Lead：调度/公共配置/评审/集成/最终切换与候选包                    | fit2/integration      | .worktrees/integration   | 各阶段                  | 0-6  | 持续     |

批次并行规则：同一批次 ≤3 开发智能体；评审智能体占名额；依赖未满足不派发。
每批次集成后 Lead 跑 `pnpm verify` + 受影响模块测试；阶段门槛见计划第十二章。

## 交付报告归档

`docs/superpowers/reports/<ID>-report.md`（开发智能体在自己 worktree 提交，随合并进入集成分支）；
Lead 评审结论与阶段验收报告同目录 `<ID>-review.md` / `stage-<n>-acceptance.md`。
