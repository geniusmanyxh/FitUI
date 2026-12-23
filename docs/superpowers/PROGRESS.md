# PROGRESS — FitUI 2.0 开发进度（Lead 维护）

## 当前阶段

阶段 0 收尾完成 → 阶段 1 启动（P01/P02/P03 并行）

## 任务状态总览

| 任务 | 内容 | 状态 | 分支/Worktree |
|---|---|---|---|
| I00 | 阶段0：骨架/版本锁定/技术验证/规范/任务卡 | ACCEPTED | fit2/integration · .worktrees/integration |
| P01 | 构建系统、清单、Resolver、Vapor 自动导入、tarball | IN_PROGRESS | fit2/p01-build · .worktrees/p01（Agent A，端口 5101/5201/5301） |
| P02 | Tokens、暗色主题、ConfigProvider、useTheme | IN_PROGRESS | fit2/p02-theme · .worktrees/p02（Agent B，端口 5102/5202/5302） |
| P03 | Vitest/Vapor 测试宿主/Playwright/视觉 | IN_PROGRESS | fit2/p03-testing · .worktrees/p03（Agent C，端口 5103/5203/5303） |
| C01 | Button/Icon/Divider 样板 | BACKLOG | fit2/c01-button |
| D01 | VitePress 框架与分类隔离 | BACKLOG | fit2/d01-docs-shell |
| D02 | Playground/DemoFrame/Props 调试 | BACKLOG | fit2/d02-playground |
| C02-C11 | 基础组件批次 | BACKLOG | 见任务卡 |
| A01-A03 | AI 组件 | BACKLOG | 见任务卡 |
| D03-D05 | 文档总览/AI 文档/主题编辑器 | BACKLOG | 见任务卡 |
| Q01-Q04 | E2E/性能/无障碍/视觉 | BACKLOG | 见任务卡 |
| R01 | 迁移指南/发布说明/Changesets | BACKLOG | 见任务卡 |

## 已完成

- 完整阅读开发计划（2227 行）
- 创建 fit2/integration worktree，基准 SHA a1b194cd20a6966fc7174b55131b8cfe1498c46e
- 工具链版本冻结并安装验证（ADR-001）
- v2/ 全部包骨架（6 packages + 4 internal + 3 apps + probe 夹具）
- Vapor 技术验证：单测 4/4、typecheck、probe/playground/docs 构建、lint/format 全通过
- 关键兼容结论：vitest 需 @vue 全链 esm-bundler alias；Vapor defineModel 赋值后同步读回为旧值（ADR-001）
- 阶段0步骤3：AGENTS.md、specs/{architecture,design-system,migration-inventory}.md、
  plans/execution-plan.md、tasks/{TASKS,P01,P02,P03}.md 全部完成
- 迁移基线核实：34 目录 / 43 导出（components.ts）/ 332 用例（35 个测试文件，
  实际位于 packages/fit-ui/src/F*/__tests__/，fit-test 是演示应用）

## 当前阻塞

无

## 下一批任务

P01/P02/P03 并行执行中（3 个 general-purpose 子代理，各自 worktree）。
完成后 Lead 两轮评审 → 串行 --no-ff 合并（P02 → P03 → P01）→ 阶段1验收 →
派发 C01/D01/D02。

## 测试结果

阶段 0（v2/ 内实测）：`node scripts/verify.mjs` 7/7 PASS（lint/format:check/typecheck/
test:unit 4/4/probe:build/playground:build/docs:build 2.94s）。
浏览器实测 PASS：playground 5100 count 点击 3 次递增、docs 5200 首页与占位页无错误。
关键负面结论：unplugin-vue-components 32.1.0 对 Vapor 模板自动导入不兼容
（Vapor codegen 生成 createAssetComponent("Name") 而非 resolveComponent("Name")），
P01 必须自研 SFC 源码级自动导入；失败测试基线夹具 v2/tests/fixtures/auto-import-probe/。
详见 docs/superpowers/decisions/ADR-001-toolchain-versions.md 第 7/8 条。
