# FitButton 按钮

按钮用于触发一个即时操作。FitButton 提供语义色 × 变体 × 尺寸的完整组合，内置
loading/disabled/block/虚线边框与图标插槽；FitButtonGroup 为子按钮提供统一的上下文默认值。
本组件是 FitUI 2.0 的首个冻结设计样板，后续组件的视觉与工程实现以此为唯一参考。

## 安装及导入

```ts
import { FitButton, FitButtonGroup } from '@geniusmanyxh/fit-ui/button'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitButton, FitButtonGroup } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/button/basic" title="基础用法" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换（`demo:update-theme`），独立打开时可经 URL `?theme=light|dark` 指定。

默认按钮为 `color="neutral"`、`variant="outline"`、`size="md"`（36px 高）。

## 变体与语义色

<DemoFrame demo="core/button/variants" title="变体 × 语义色" />

- 变体：`solid`（实心）/ `outline`（描边）/ `soft`（浅色底）/ `ghost`（幽灵）/ `text`（文字）。
- 语义色：`primary` / `neutral` / `success` / `warning` / `danger` / `info`。
- hover/active 状态色由语义变量经 `color-mix` 派生，不硬编码色值。

## 尺寸

<DemoFrame demo="core/button/sizes" title="尺寸档位" />

`sm` / `md` / `lg` 对应高度 28 / 36 / 44px。未显式设置时依次继承
ButtonGroup 上下文 → FitConfigProvider 全局 `size` → 默认 `md`。

## 加载状态

<DemoFrame demo="core/button/loading" title="加载中" />

`loading` 时以 spinner 替换图标插槽，标注 `aria-busy` / `aria-disabled`，
保持可聚焦但阻断点击。

## 按钮组

<DemoFrame demo="core/button/group" title="按钮组上下文继承" />

FitButtonGroup 的 `size` / `color` / `variant` / `disabled` 作为子按钮默认值，
子按钮显式 props 优先；相邻描边按钮自动合并 1px 边框，两端保留圆角。

## 实时 Props 调试

<DemoPanel
  demo="core/button/basic"
  :controls="[
    { key: 'color', label: '语义色', type: 'select', default: 'neutral', options: [
      { label: 'neutral', value: 'neutral' }, { label: 'primary', value: 'primary' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' },
      { label: 'danger', value: 'danger' }, { label: 'info', value: 'info' }] },
    { key: 'variant', label: '变体', type: 'select', default: 'outline', options: [
      { label: 'solid', value: 'solid' }, { label: 'outline', value: 'outline' },
      { label: 'soft', value: 'soft' }, { label: 'ghost', value: 'ghost' },
      { label: 'text', value: 'text' }] },
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'loading', label: '加载中', type: 'switch', default: false },
    { key: 'block', label: '块级', type: 'switch', default: false },
    { key: 'dashed', label: '虚线边框', type: 'switch', default: false },
  ]"
/>

## Props

### FitButton

| 属性     | 说明                                 | 类型                                                                     | 默认值                         |
| -------- | ------------------------------------ | ------------------------------------------------------------------------ | ------------------------------ |
| color    | 语义色                               | `'primary' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'`                    |
| variant  | 视觉变体                             | `'solid' \| 'outline' \| 'soft' \| 'ghost' \| 'text'`                    | `'outline'`                    |
| size     | 尺寸档位（28/36/44px）               | `'sm' \| 'md' \| 'lg'`                                                   | `'md'`（可继承分组与全局配置） |
| type     | 原生 button 类型                     | `'button' \| 'submit' \| 'reset'`                                        | `'button'`                     |
| disabled | 禁用（原生 disabled，阻断点击）      | `boolean`                                                                | `false`（可继承分组）          |
| loading  | 加载中（阻断点击，spinner 替换图标） | `boolean`                                                                | `false`                        |
| block    | 块级，占满父容器宽度                 | `boolean`                                                                | `false`                        |
| dashed   | 虚线边框（配合 outline/ghost）       | `boolean`                                                                | `false`                        |

生效值优先级：显式 props > ButtonGroup 上下文 > FitConfigProvider（仅 size）> 组件默认。

### FitButtonGroup

| 属性     | 说明             | 类型                   | 默认值  |
| -------- | ---------------- | ---------------------- | ------- |
| size     | 子按钮默认尺寸   | `'sm' \| 'md' \| 'lg'` | —       |
| color    | 子按钮默认语义色 | `FitColor`             | —       |
| variant  | 子按钮默认变体   | `FitVariant`           | —       |
| disabled | 整组禁用         | `boolean`              | `false` |

## Events

| 事件  | 说明                                | 回调参数              |
| ----- | ----------------------------------- | --------------------- |
| click | 点击触发；disabled/loading 时不触发 | `(event: MouseEvent)` |

FitButtonGroup：无。

## Slots

| 插槽    | 说明                                                 |
| ------- | ---------------------------------------------------- |
| default | 按钮内容                                             |
| icon    | 图标插槽（`aria-hidden`，loading 时被 spinner 替换） |

FitButtonGroup：仅 `default`。

## Exposes

| 方法    | 说明         |
| ------- | ------------ |
| focus() | 聚焦原生按钮 |
| blur()  | 失焦原生按钮 |

FitButtonGroup：无。

## CSS Variables

| 变量                                                           | 用途                              |
| -------------------------------------------------------------- | --------------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档高度 28 / 36 / 44px           |
| `--fit-radius-sm` / `--fit-radius-md`                          | 圆角（sm 档 / md、lg 档）         |
| `--fit-icon-size-14` / `-16` / `-20`                           | 图标插槽尺寸（随尺寸档位）        |
| `--fit-color-primary` / `-hover` / `-active`                   | 品牌色及交互态                    |
| `--fit-color-success` / `warning` / `danger` / `info`          | 语义色（交互态由 color-mix 派生） |
| `--fit-color-text-primary`                                     | neutral 基色与 soft 前景收敛目标  |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | outline 背景 / neutral 弱边框     |
| `--fit-color-on-primary`                                       | solid 前景                        |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px           |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长              |

组件内部变量 `--_fit-btn-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<button>`，天然支持 Enter / Space 键盘触发与 Tab 聚焦。
- `disabled` 走原生属性；`loading` 标注 `aria-busy="true"` 与 `aria-disabled="true"`，保持可聚焦。
- `focus-visible` 显示 2px 焦点环、外偏移 2px，颜色跟随语义色。
- 图标插槽 `aria-hidden`；纯图标按钮必须提供 `aria-label`。
- soft 变体前景向文字主色收敛 20%，保证 success/warning 在常态与 hover/active
  背景下均满足 WCAG AA 4.5:1（axe 明暗两主题零严重违规）。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；上下文经 `hasInjectionContext()` 守卫的
  provide/inject 传递。
- `disabled` prop 显式 `default: undefined` 绕过 Vue Boolean casting，保证分组回退生效。

## 源码链接

- 组件：`packages/ui/src/button/button.vue`、`button-group.vue`
- 类型：`packages/ui/src/button/types.ts`
- 样式：`packages/ui/src/button/style/index.css`
- 示例：`packages/ui/src/button/examples/`
