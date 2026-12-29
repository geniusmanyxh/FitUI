# FitBadge 徽标

徽标用于消息计数与状态提示。FitBadge 支持数值 / 字符串内容、max 溢出（如 99+）、
小红点模式、隐藏与语义色；可独立使用，也可包裹子内容固定到右上角。
颜色全部走语义 tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitBadge } from '@geniusmanyxh/fit-ui/badge'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitBadge } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/badge/basic" title="包裹模式 / 独立使用 / 字符串内容" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitBadge } from '@geniusmanyxh/fit-ui/badge'
</script>

<template>
  <FitBadge :value="12">
    <span>消息</span>
  </FitBadge>
  <FitBadge :value="3" color="primary">
    <span>通知</span>
  </FitBadge>
  <FitBadge value="new" color="success">
    <span>上新</span>
  </FitBadge>
  <FitBadge :value="8" />
</template>
```

有 default 插槽即包裹模式：徽标绝对定位到子内容右上角；无插槽时独立行内展示。
数值 `0` 照常显示；字符串内容原样显示（不参与 max 溢出）。

## 小红点与隐藏

<DemoFrame demo="core/badge/dot" title="isDot / hidden" />

`isDot` 渲染装饰性小红点（无文本、`aria-hidden`）；`hidden` 隐藏徽标内容，
包裹的子内容仍渲染。

## max 溢出

<DemoFrame demo="core/badge/max" title="默认上限 99 / 自定义 max" />

数值超过 `max` 时显示 `${max}+`（如 `99+`、`10+`），仅对数值 value 生效。

## 实时 Props 调试

<DemoPanel
  demo="core/badge/basic"
  :controls="[
    { key: 'color', label: '语义色', type: 'select', default: 'danger', options: [
      { label: 'neutral', value: 'neutral' }, { label: 'primary', value: 'primary' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' },
      { label: 'danger', value: 'danger' }, { label: 'info', value: 'info' }] },
    { key: 'isDot', label: '小红点', type: 'switch', default: false },
    { key: 'hidden', label: '隐藏', type: 'switch', default: false },
  ]"
/>

## Props

| 属性   | 说明                                                                  | 类型                                                                     | 默认值     |
| ------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------- |
| value  | 徽标内容：数值（超过 max 显示 `${max}+`，0 照常显示）或字符串（原样） | `number \| string`                                                       | —          |
| max    | 数值上限，仅对数值 value 生效                                         | `number`                                                                 | `99`       |
| isDot  | 小红点模式：不显示内容，装饰性 aria-hidden                            | `boolean`                                                                | `false`    |
| hidden | 隐藏徽标内容（包裹的子内容仍渲染）                                    | `boolean`                                                                | `false`    |
| color  | 语义色                                                                | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'danger'` |

## Events

| 事件  | 说明       | 回调参数     |
| ----- | ---------- | ------------ |
| click | 根节点点击 | `MouseEvent` |

## Slots

| 插槽    | 说明                                               |
| ------- | -------------------------------------------------- |
| default | 包裹的子内容（提供即进入包裹模式，徽标固定右上角） |

## Exposes

无。

## CSS Variables

| 变量                                                                                                              | 用途                         |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `--fit-color-primary` / `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info` | 语义基色（明暗两套自动切换） |
| `--fit-color-text-primary`                                                                                        | neutral 基色                 |
| `--fit-color-on-primary`                                                                                          | 徽标前景                     |
| `--fit-space-4`                                                                                                   | 徽标水平内边距               |
| `--fit-font-family` / `--fit-font-size-aux`                                                                       | 排版                         |

## 无障碍

- 数值 / 字符串内容渲染为 `sup` 且 `role="status"`，数值更新可被屏幕阅读器播报。
- 小红点为纯装饰：`aria-hidden="true"`，不进入可访问树。
- `hidden` 直接移除徽标内容，包裹子内容不受影响。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 包裹模式由 `useSlots()` 判定，定位纯 CSS（absolute + translate），无 DOM 查询。

## 源码链接

- 组件：`packages/ui/src/badge/badge.vue`
- 类型：`packages/ui/src/badge/types.ts`
- 样式：`packages/ui/src/badge/style/index.css`
- 示例：`packages/ui/src/badge/examples/`
