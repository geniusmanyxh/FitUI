# 设计令牌

::: info 初版文档
完整令牌清单由主题设计任务（D05）定稿，本页先约定分层结构。
:::

## 分层

1. **基础令牌**：色板、字号、间距、圆角等原始刻度。
2. **语义令牌**：面向用途的变量（背景 / 文字 / 边框 / 品牌 / 状态），随 `data-fit-theme` 切换。
3. **组件消费**：组件样式只引用语义令牌，禁止写死色值与尺寸。

## 常见语义令牌

| 令牌                                                                               | 用途                     |
| ---------------------------------------------------------------------------------- | ------------------------ |
| `--fit-color-bg-page` / `--fit-color-bg-surface`                                   | 页面 / 表面背景          |
| `--fit-color-text-primary` / `--fit-color-text-secondary`                          | 文字层级                 |
| `--fit-color-primary` / `--fit-color-primary-hover` / `--fit-color-primary-active` | 品牌色及状态             |
| `--fit-color-on-primary`                                                           | 品牌色上的内容色         |
| `--fit-space-*`                                                                    | 间距刻度                 |
| `--fit-radius-*`                                                                   | 圆角刻度                 |
| `--fit-control-height-*`                                                           | 控件高度（sm / md / lg） |
| `--fit-font-size-*` / `--fit-line-height-*`                                        | 字体刻度                 |
| `--fit-duration-fast`                                                              | 动效时长                 |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                               | 焦点环                   |

## 覆盖方式

- 全局：在根元素覆盖语义变量。
- 局部：经 `FitConfigProvider` 注入主题 / 品牌色，作用域限定在子树内。
