# 色彩

::: info 初版文档
深海青正式色板由主题设计任务（D05）定稿，本页先约定色彩体系结构。
:::

## 品牌色

FitUI 2.0 采用**深海青**作为品牌主色，品牌色派生 hover / active / on-primary 等状态色：

- 主色（primary）：深海青
- 悬停（primary-hover）/ 按下（primary-active）：由主色自动派生
- 主色上的内容色（on-primary）：保证对比度

## 语义色

组件不直接引用色板值，只消费语义变量，例如：

| 语义变量                     | 用途            |
| ---------------------------- | --------------- |
| `--fit-color-bg-page`        | 页面背景        |
| `--fit-color-bg-surface`     | 卡片 / 表面背景 |
| `--fit-color-text-primary`   | 主要文字        |
| `--fit-color-text-secondary` | 次要文字        |
| `--fit-color-border`         | 边框            |
| `--fit-color-primary`        | 品牌主色        |

## 自定义品牌色

通过 `FitConfigProvider` 的 `primary-color` 属性覆盖局部子树品牌色，状态色自动重新派生。
