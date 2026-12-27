# 设计令牌

FitUI 2.0 采用三级 Design Tokens：**Primitive（原始值）→ Semantic（语义）→ Component（组件层）**。
组件样式只引用语义令牌与组件层变量，禁止硬编码色值、阴影、缓动、透明度与魔法数字。
令牌唯一事实源：`packages/theme/src/styles/{primitive,semantic,semantic-tokens,base}.css`。

## 1. Primitive 基础令牌

### 品牌色板（Teal 50 → 950）

`--fit-teal-50` `#f0fdfa` · `--fit-teal-100` `#ccfbf1` · `--fit-teal-200` `#99f6e4` ·
`--fit-teal-300` `#5eead4` · `--fit-teal-400` `#2dd4bf` · `--fit-teal-500` `#14b8a6` ·
`--fit-teal-600` `#0d9488` · `--fit-teal-700` `#0f766e` · `--fit-teal-800` `#115e59` ·
`--fit-teal-900` `#134e4a` · `--fit-teal-950` `#042f2e`

### 字体与排版刻度

| 令牌                                                                                    | 值                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------ |
| `--fit-font-family`                                                                     | 系统字体栈（Windows / macOS / 中文） |
| `--fit-font-family-code`                                                                | 系统等宽字体栈                       |
| `--fit-font-size-aux` / `--fit-line-height-aux`                                         | 12px / 18px                          |
| `--fit-font-size-body` / `--fit-line-height-body`                                       | 14px / 22px                          |
| `--fit-font-size-title` / `--fit-line-height-title`                                     | 16px / 24px                          |
| `--fit-font-size-page-title` / `--fit-line-height-page-title`                           | 28px / 36px                          |
| `--fit-font-weight-regular` / `--fit-font-weight-medium` / `--fit-font-weight-semibold` | 400 / 500 / 600                      |

### 间距、尺寸、圆角与边框

| 令牌                                                 | 值                                                     |
| ---------------------------------------------------- | ------------------------------------------------------ |
| `--fit-space-4` … `--fit-space-48`                   | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48px（基数 4px） |
| `--fit-control-height-sm` / `-md` / `-lg`            | 28 / 36 / 44px                                         |
| `--fit-icon-size-14` / `-16` / `-20` / `-24`         | 14 / 16 / 20 / 24px                                    |
| `--fit-radius-sm` / `-md` / `-card` / `-dialog`      | 4 / 6 / 10 / 12px                                      |
| `--fit-radius-pill` / `--fit-radius-circle`          | 999px / 50%                                            |
| `--fit-border-width`                                 | 1px                                                    |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset` | 2px / 2px                                              |

### 动效刻度

| 令牌                                                                          | 值                               |
| ----------------------------------------------------------------------------- | -------------------------------- |
| `--fit-duration-fast` / `--fit-duration-base` / `--fit-duration-overlay`      | 120 / 180 / 240ms                |
| `--fit-duration-spin` / `-pulse` / `-bounce` / `-indeterminate` / `-progress` | 800 / 1200 / 1000 / 1500 / 300ms |
| `--fit-ease-standard` / `--fit-ease-linear` / `--fit-ease-in-out`             | ease / linear / ease-in-out      |

## 2. Semantic 语义令牌

### 语义色（明暗两套，`data-fit-theme` 驱动）

| 语义                         | Light     | Dark      |
| ---------------------------- | --------- | --------- |
| `--fit-color-primary`        | `#0f766e` | `#2dd4bf` |
| `--fit-color-primary-hover`  | `#115e59` | `#5eead4` |
| `--fit-color-primary-active` | `#134e4a` | `#14b8a6` |
| `--fit-color-on-primary`     | `#ffffff` | `#102421` |
| `--fit-color-bg-page`        | `#f8fafa` | `#101416` |
| `--fit-color-bg-surface`     | `#ffffff` | `#191e21` |
| `--fit-color-bg-elevated`    | `#ffffff` | `#22292d` |
| `--fit-color-text-primary`   | `#182322` | `#e8efee` |
| `--fit-color-text-secondary` | `#526563` | `#a1b1af` |
| `--fit-color-border`         | `#dfe7e6` | `#343e40` |
| `--fit-color-border-control` | `#647b79` | `#657d7b` |
| `--fit-color-success`        | `#15803d` | `#4ade80` |
| `--fit-color-warning`        | `#b45309` | `#fbbf24` |
| `--fit-color-danger`         | `#b91c1c` | `#f87171` |
| `--fit-color-info`           | `#0369a1` | `#7dd3fc` |

### 排版语义（别名 primitive 刻度）

`--fit-text-aux-size` / `--fit-text-aux-line-height` · `--fit-text-body-size` / `--fit-text-body-line-height` ·
`--fit-text-title-size` / `--fit-text-title-line-height` · `--fit-text-page-title-size` / `--fit-text-page-title-line-height`

### 阴影与遮罩（明暗两套）

| 令牌                       | Light                          | Dark                      |
| -------------------------- | ------------------------------ | ------------------------- |
| `--fit-shadow-xs`          | `0 2px 8px text-primary 8%`    | `0 2px 8px bg-page 60%`   |
| `--fit-shadow-sm`          | `0 4px 12px text-primary 12%`  | `0 4px 12px bg-page 60%`  |
| `--fit-shadow-md`          | `0 4px 16px text-primary 14%`  | `0 4px 16px bg-page 60%`  |
| `--fit-shadow-lg`          | `0 12px 32px text-primary 16%` | `0 12px 32px bg-page 60%` |
| `--fit-color-overlay-mask` | `text-primary 45%`             | `bg-page 72%`             |

### 动效语义

`--fit-motion-duration-fast` / `-base` / `-overlay` / `-spin` / `-pulse` / `-bounce` / `-indeterminate` /
`-progress` / `-shimmer`，`--fit-motion-ease-standard` / `-linear` / `-in-out`。

### 状态层

| 令牌                                               | 用途                              |
| -------------------------------------------------- | --------------------------------- |
| `--fit-opacity-disabled` / `--fit-opacity-loading` | 禁用 0.5 / 加载 0.7               |
| `--fit-state-hover-bg` / `--fit-state-active-bg`   | 悬停 / 按下状态层底色（明暗两套） |

## 3. Component 组件层

组件内部变量以 `--_fit-<组件>-` 前缀在组件选择器内声明并解析（如 `--_fit-btn-color`、
`--_fit-dialog-width`、`--_fit-select-list-max-height`），保证局部主题与品牌色覆盖可传递。
组件 CSS 只引用 `var(--fit-*)` 与组件层变量，不出现十六进制色值、硬编码阴影 / 缓动 / 透明度。

## 4. 覆盖方式

- 全局：在根元素覆盖语义变量（如 `--fit-color-primary`、`--fit-radius-md`）。
- 局部：经 `FitConfigProvider` 注入主题 / 品牌色 / 尺寸，作用域限定在子树内；
  Teleport 浮层通过 `teleportProps` 继承主题与品牌色。
- 主题编辑器（[在线调整](/theme/editor)）可实时预览品牌色、明暗、尺寸与圆角变量并导出 CSS。
