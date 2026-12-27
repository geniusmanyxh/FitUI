---
'@geniusmanyxh/fit-ui': patch
'@geniusmanyxh/fit-ai': patch
---

Alpha.2 发布候选：整合 U01–U04 修复并建立真实发布包消费验收体系。

- Core `@geniusmanyxh/fit-ui`：发布声明自包含公共类型（零私有模块解析错误）、
  41 组组件按需样式与传递依赖正确、105 个公开示例独立构建与严格类型检查通过、
  FitTable 当前行/选中集合/排序状态回归通过。
- AI `@geniusmanyxh/fit-ai`：保持独立版本线（`1.0.0-alpha.2`），与 Core 隔离、
  6 组 AI 组件按需样式与公开示例独立消费通过。
- 新增根命令 `test:consumer:types` / `test:consumer:styles` / `test:consumer:examples` /
  `test:consumer` / `verify:release`，覆盖真实 tarball 独立消费、浏览器渲染与交互、
  文档检查与性能验收。
