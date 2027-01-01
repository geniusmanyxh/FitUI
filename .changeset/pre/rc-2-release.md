---
'@geniusmanyxh/fit-ui': patch
---

RC.2 本地发布候选：M1 质量提升批次（公开 API 冻结零差异，Core 组件语义修复与参考应用体验修复）。版本线推进：`@geniusmanyxh/fit-ui` 2.0.0-rc.1 → 2.0.0-rc.2（仅本地候选，不发布 npm、不打 tag）。

- FitTable：修复首次请求期间「加载图标 + 空数据说明 + 重置按钮」同时出现（loading × 数据四态契约；加载期空态行与 empty 插槽退场、新增无内容加载占位行保持指示器居中，保留 `aria-busy` 语义与选中状态）。
- Dialog / Drawer：焦点圈定过滤 `input[type=hidden]`（修复末位隐藏输入导致 Tab 不循环、真实浏览器可逃逸圈定）。
- Select：`id` 属性响应式化（与 Input 既有 O-2 契约一致）；`defineExpose().clear()` 补充禁用防护（只读防护既有）。
- Input：`defineExpose().clear()` 补充禁用/只读防护（与 DatePicker/TimePicker `locked` 基准统一）。
- Textarea：`id` 属性响应式化（含 count 派生 id）。
- 参考应用与文档（非公开 API）：admin-example 移动端订单摘要布局与桌面表单/保存体验修复；ai-workspace-example 三档视口断点、会话/检查器抽屉化、svh/dvh 高度链与移动交互修复；README 与安装/快速开始/FAQ/更新日志统一为本地候选口径并补 tarball 独立安装实测；avatar fallback 示例改用同源确定性失败资源（全量无障碍 521 用例 0 失败）。
- 注：`@geniusmanyxh/fit-ai` 本轮无源码变更，保持 1.0.0-rc.1；差异记录见 N06 验收报告。
