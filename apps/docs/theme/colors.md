# 色彩

深海青（Teal）是 FitUI 2.0 的品牌主色，完整色板与语义色见 [设计令牌](/theme/tokens)。

## 品牌色

FitUI 2.0 采用**深海青**作为品牌主色，品牌色派生 hover / active / on-primary 等状态色：

- 主色（primary）：深海青 `#0f766e`（暗色 `#2dd4bf`）
- 悬停（primary-hover）/ 按下（primary-active）：由主色自动派生
- 主色上的内容色（on-primary）：保证对比度（浅主按钮白字 5.47:1、深主按钮深字 8.70:1）

## 语义色

组件不直接引用色板值，只消费语义变量，例如：

| 语义变量                     | 用途            |
| ---------------------------- | --------------- |
| `--fit-color-bg-page`        | 页面背景        |
| `--fit-color-bg-surface`     | 卡片 / 表面背景 |
| `--fit-color-bg-elevated`    | 浮层 / 弹窗背景 |
| `--fit-color-text-primary`   | 主要文字        |
| `--fit-color-text-secondary` | 次要文字        |
| `--fit-color-border`         | 边框            |
| `--fit-color-border-control` | 控件边界        |
| `--fit-color-primary`        | 品牌主色        |

## 自定义品牌色

通过 `FitConfigProvider` 的 `primary-color` 属性覆盖局部子树品牌色，状态色自动重新派生。
品牌四变量（primary / hover / active / on-primary）同时经 `teleportProps` 传递到 Teleport
浮层（Dialog / Drawer / Select 下拉 / Tooltip / Popover / Dropdown / Message / Notification /
Loading），浮层内容与触发器子树保持一致品牌色。

## 状态层

悬停 / 按下 / 禁用 / 加载 / 只读 / 错误状态由语义状态层令牌统一驱动：

- `--fit-state-hover-bg` / `--fit-state-active-bg`：悬停 / 按下底色（明暗两套均可见）
- `--fit-opacity-disabled`（0.5）/ `--fit-opacity-loading`（0.7）
- 错误 / 成功 / 警告状态使用 `--fit-color-danger` / `--fit-color-success` / `--fit-color-warning`
