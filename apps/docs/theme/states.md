# 组件状态矩阵

组件状态展示矩阵由共享数据源 `packages/theme/src/state-matrix.ts` 驱动：本页矩阵表、主题编辑器状态预览与视觉回归（`tests/visual/components/e05-state-matrix.spec.ts`）消费同一份状态清单与单元格标识（`getStateMatrixCellId`），避免文档、预览与基准漂移。

## 状态定义与覆盖矩阵

<StateMatrix />

## 基础组件状态演示

<DemoFrame demo="core/config-provider/state-matrix" title="基础组件状态矩阵（明暗自适应）" />

## AI 组件状态演示

<DemoFrame demo="ai/chat/state-matrix" title="AI 组件状态矩阵（明暗自适应）" />

## 状态规范

- **Focus**：键盘焦点统一 2px 焦点环、外偏移 2px（`--fit-focus-ring-width` / `--fit-focus-ring-offset`），颜色跟随语义主色或当前语义色；错误态控件焦点环切换为危险色。
- **Hover / Active**：悬停与按下反馈由语义状态层令牌（`--fit-state-hover-bg` / `--fit-state-active-bg`）与主色 hover/active 派生，明暗两套均可见。
- **Disabled / Loading**：禁用态统一 `--fit-opacity-disabled`（0.5）并阻断交互；加载态统一 `--fit-opacity-loading`（0.7）并显示进度指示。
- **Readonly**：保持可聚焦但不可修改，输入类控件使用页面底色与弱边框区分。
- **Error**：危险色边框、错误文本与 `aria-invalid` 关联；表单标签同步危险色。
- **暗色模式**：边框、文本、浮层与禁用态由 `data-fit-theme="dark"` 语义令牌驱动；阴影与遮罩使用明暗两套语义令牌（暗色不再出现亮色光晕）。
- **品牌色传递**：`FitConfigProvider` 派生的品牌四变量经 `teleportProps` 传递到 Teleport 浮层（Dialog / Drawer / Select 下拉 / Tooltip / Popover / Dropdown / Message / Notification / Loading）。
- **减少动态效果**：全局与组件级 `prefers-reduced-motion: reduce` 降级覆盖全部动画与过渡。
