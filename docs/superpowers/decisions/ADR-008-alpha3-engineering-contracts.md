# ADR-008 — Alpha.3 工程体系升级契约（CI / 覆盖率 / 性能 / 国际化 / 设计系统）

- 状态：Accepted（Lead，2026-12-27，Alpha.3 启动）
- 前置：ADR-001～007；Alpha.2 阶段验收 `docs/superpowers/reports/alpha2-acceptance.md`（tip `157ac0d`）
- 适用：E01–E05（Alpha.3）；方案 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第四章

## 1. 任务与端口分配

| 任务 | 主题 | 分支 | Worktree | dev | test | gallery_test | 备注 |
|---|---|---|---|---|---|---|---|
| E01 | CI 持续集成 | fit2/e01-ci | .worktrees/e01 | 5134 | 5386 | 5396 | |
| E02 | 测试覆盖质量 | fit2/e02-coverage | .worktrees/e02 | 5135 | 5387 | 5397 | |
| E03 | 性能基准制度化 | fit2/e03-perf | .worktrees/e03 | 5136 | 5388 | 5398 | |
| E04 | 国际化体系 | fit2/e04-i18n | .worktrees/e04 | 5137 | 5389 | 5399 | docs preview 5358 |
| E05 | 设计系统完善 | fit2/e05-design-system | .worktrees/e05 | 5138 | 5390 | 5400 | docs preview 5359 |

- 集成分支 `fit2/e00-integration`（从 Alpha.2 验收 tip `157ac0d` 创建），worktree `.worktrees/integration`。
- 串行顺序：E01 → E02 → E03 → E04 → E05（设备 worker 单线程；E04/E05 同改组件源码/样式，串行避免冲突）。
- 每任务从已验收的 `fit2/e00-integration` tip 创建独立分支/worktree；Lead 串行 `--no-ff` 合并。

## 2. 冻结约束（沿用 ADR-001/007）

- 冻结工具链不升级；不新增依赖（确需时按申请流程由 Lead 处理）。
- Vapor 强制规范、TDD、两轮评审、报告 12 节、`READY_FOR_REVIEW`/`BLOCKED` 沿用。
- 禁止：删除/跳过测试、降低覆盖率、扩大覆盖率排除范围、无依据更新视觉/性能基准、推送远程、npm 发布、正式 tag、部署。
- 交付停留本地 `fit2/e00-integration`；不合并至 `dev-vite8`（除非负责人指示）。

## 3. 各任务验收标准（摘要）

### E01 CI

- `.github/workflows/fit2-ci.yml` 覆盖 `dev-vite8`、`fit2/**` 与相关 PR；变更检测纳入根测试/构建/Changesets/工作区配置。
- 流程：PR 检查（lint/format/typecheck/unit/coverage/build/consumer/关键浏览器冒烟）；集成分支检查（完整包检查、Tree Shaking、文档构建、浏览器回归）；夜间（三浏览器、四视口、视觉、无障碍、全部示例）；固定设备性能（8 现有 + 新增场景）；发布候选（`verify:release` 全部）。
- 使用冻结版本 Playwright 安装浏览器与系统依赖；Changesets `baseBranch` 统一 `dev-vite8`；保留 `pnpm verify`；共享消费夹具串行；失败保留报告/截图/trace/退出码。

### E02 覆盖率

- 指标：Statements ≥95%、Lines ≥95%、Functions ≥97%、Branches ≥90%、公共工具 Lines ≥95%（目标 98%）。
- 优先补测：demo-protocol.ts 合法消息/错误版本/错误来源/非法载荷；Table 状态集合与跨页；Form 异步校验竞态；Select 键盘/搜索/异步；弹层嵌套/焦点恢复/监听器释放；Markdown 异步高亮失败与卸载；真实发布包声明/样式/示例消费。
- 公共工具独立 95% 行覆盖率检查；禁止扩大排除范围。

### E03 性能

- 保留 8 场景与 10% 中位数退化限制；M1 后置负载断言；M2 中位数上中位 + n=10 P95=max；M3 消费安装失败缓存清理。
- 新增场景：Table 大数据（1000/5000/10000 行渲染+排序）、Table 批量操作、Select 大列表（1000/10000 项筛选+键盘）、Form 100 字段、AI Markdown 长文本/代码块/表格流式、AI BubbleList 100/500/1000 条。
- 新场景先建立真实基准（设备/浏览器/数据规模/样本），再定门槛；禁止自动覆盖 baseline。

### E04 国际化

- 类型化文案字典，首批 zh-CN / en-US；默认 zh-CN；嵌套 Provider + 运行时切换；显式 props 优先；未识别语言回退中文。
- 覆盖 Pagination、Table、Select、Form、Dialog、空状态、加载状态、ARIA 标签、AI 组件。
- AI 包独立语言配置能力，避免强制安装 Core。
- 测试：中英文、长文案布局、语言切换、读屏标签。

### E05 设计系统

- 保留深海青设计语言；统一尺寸/字号/间距/圆角/阴影/动效语义变量。
- 补齐 Focus/Hover/Active/Disabled/Loading/Readonly/Error 状态；暗色模式边框/文本/浮层/禁用检查。
- 品牌色切换对组件及 Teleport 内容传递；减少动态效果偏好；组件状态展示矩阵与视觉回归/主题编辑器共用。

## 4. 阶段验收

- 每任务 TDD 红→绿、两轮评审、报告 `docs/superpowers/reports/E0X-report.md`。
- 阶段集成后运行 `pnpm test:coverage`、`pnpm verify`、`pnpm test:perf`（环境限制如实记录）。
- 阶段总结报告 `docs/superpowers/reports/alpha3-acceptance.md`。
