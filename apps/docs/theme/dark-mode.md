# 暗色模式

## 切换机制

明暗主题由根元素（或任意子树容器）上的 `data-fit-theme` 属性驱动：

```html
<html data-fit-theme="dark">
  ...
</html>
```

语义变量（`--fit-color-*`）随属性值切换，组件无需感知当前主题。

## 全局切换

点击文档站右上角的外观开关即可体验：切换时文档站会同步更新 `data-fit-theme`，并向页面内所有演示 iframe 广播主题命令。

## 局部覆盖

`FitConfigProvider` 支持在子树内局部指定主题与品牌色：

```vue
<FitConfigProvider theme="dark" primary-color="#8b5cf6">
  <!-- 仅此子树为暗色 + 自定义品牌色 -->
</FitConfigProvider>
```

嵌套覆盖只影响本子树，hover / active / on-primary 状态色自动派生。
