---
'@geniusmanyxh/fit-ui': major
---

FitUI 2.0 架构升级（计划 16.2 版本线：2.0.0-alpha → beta → rc → 2.0.0）。

BREAKING CHANGE: 基础组件库全面重构，43 个原公开导出全部迁移为 `Fit*` 命名
（特例 FModal→FitDialog、FToolTip→FitTooltip），逐项对照见迁移指南
「公开导出覆盖核对表（43 项）」与「组件与 API 映射」。

- 渲染模式 VDOM → Vue 3.6 Vapor（`createVaporApp`，组件一律 `<script setup vapor>`）。
- 运行环境门槛：Vue `^3.6.0-rc.20` / Node.js 24+ / 推荐 Vite 8；产物仅 ESM，CJS 移除。
- 语义色 `type`→`color`（default→neutral、error→danger、warn→warning）；
  视觉变体 `plain`/`text`→`variant`；尺寸词表统一 `sm/md/lg`。
- CSS 类名 `.f-*`→`.fit-*`（BEM + `is-*` 状态类）；CSS 变量 `--f-*`→`--fit-*`
  深海青设计令牌；明暗切换 `[data-theme]`→`[data-fit-theme]`。
- 手动全局样式 → 组件自动样式关联（sideEffects 白名单 + 子路径 style.css +
  自动导入插件 / FitUIResolver）；主题显式引入 `@geniusmanyxh/fit-ui/theme`。
- 图标：字符串图标名 → `FitIconData` 对象 / `registerIcons` 注册表，内联 SVG 渲染。
- 全局配置统一 `FitConfigProvider`（theme/size/primaryColor/locale/storageKey）；
  Message/Notification 改 `useMessage`/`useNotification` + Host 组件；Loading 新增
  `vLoading` 函数指令。
- AI 能力拆出至独立包 `@geniusmanyxh/fit-ai`（独立版本线）。

全部破坏性变更逐项编号（BC-01~62，其中 BC-34 经订正撤销，有效 61 项，编号保留）
与旧→新代码对照见
`docs/superpowers/reports/R01-breaking-changes.md`（仓库内报告，不随文档站发布）。
