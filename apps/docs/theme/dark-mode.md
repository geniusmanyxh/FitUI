# 暗色模式

## 切换机制

明暗主题由根元素（或任意子树容器）上的 `data-fit-theme` 属性驱动：

```html
<html data-fit-theme="dark">
  ...
</html>
```

语义变量（`--fit-color-*`、`--fit-shadow-*`、`--fit-color-overlay-mask`、`--fit-state-*`）
随属性值切换，组件无需感知当前主题。

## 全局切换

点击文档站右上角的外观开关即可体验：切换时文档站会同步更新 `data-fit-theme`，并向页面内所有演示 iframe 广播主题命令。

## 局部覆盖

`FitConfigProvider` 支持在子树内局部指定主题与品牌色：

```vue
<FitConfigProvider theme="dark" primary-color="#8b5cf6">
  <!-- 仅此子树为暗色 + 自定义品牌色 -->
</FitConfigProvider>
```

嵌套覆盖只影响本子树，hover / active / on-primary 状态色自动派生；Teleport 浮层通过
`teleportProps` 继承所属 Provider 的生效主题与品牌色。

## 暗色检查项

- **边框**：`--fit-color-border`（装饰分隔）与 `--fit-color-border-control`（控件边界）独立定义；
  控件边界与表面 / 页面 / 浮层底色对比度 ≥ 3:1。
- **文本**：`--fit-color-text-primary` / `--fit-color-text-secondary` 在页面 / 表面 / 浮层底色上
  对比度均 ≥ 4.5:1。
- **浮层**：Dialog / Drawer / Select 下拉 / Tooltip / Popover / Dropdown / Message / Notification
  在暗色下使用独立阴影（`--fit-shadow-*` 取 `bg-page` 暗色阴影，不再出现亮色光晕）与遮罩
  （`--fit-color-overlay-mask`）。
- **禁用态**：统一 `--fit-opacity-disabled`（0.5），暗色下仍可辨识且不误触。

## 减少动态效果

全局基础样式与所有含动效的组件均提供 `@media (prefers-reduced-motion: reduce)` 降级：
动画与过渡在系统开启「减少动态效果」时关闭（含 spinner、骨架屏 shimmer、进度条流动、
浮层入场、AI 气泡呼吸与光标闪烁等）。
