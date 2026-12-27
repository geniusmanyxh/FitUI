# FitDivider 分隔线

分隔线用于区隔内容层级。FitDivider 支持水平 / 垂直方向、实线 / 虚线 / 点线三种线型，
水平方向可嵌入文字并控制文字位置；颜色与间距全部走语义 tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitDivider } from '@geniusmanyxh/fit-ui/divider'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitDivider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/divider/basic" title="方向 / 线型 / 文字位置" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitDivider } from '@geniusmanyxh/fit-ui/divider'
</script>

<template>
  <FitDivider />
  <FitDivider line-style="dashed">虚线与文字</FitDivider>
  <FitDivider line-style="dotted" content-position="left">点线居左</FitDivider>
  <p>
    行内文字
    <FitDivider direction="vertical" />
    垂直分隔
  </p>
</template>
```

## 实时 Props 调试

<DemoPanel
  demo="core/divider/basic"
  :controls="[
    { key: 'direction', label: '方向', type: 'select', default: 'horizontal', options: [
      { label: 'horizontal', value: 'horizontal' },
      { label: 'vertical', value: 'vertical' }] },
    { key: 'lineStyle', label: '线型', type: 'select', default: 'solid', options: [
      { label: 'solid', value: 'solid' }, { label: 'dashed', value: 'dashed' },
      { label: 'dotted', value: 'dotted' }] },
    { key: 'contentPosition', label: '文字位置', type: 'select', default: 'center', options: [
      { label: 'left', value: 'left' }, { label: 'center', value: 'center' },
      { label: 'right', value: 'right' }] },
  ]"
/>

## Props

| 属性            | 说明                           | 类型                              | 默认值         |
| --------------- | ------------------------------ | --------------------------------- | -------------- |
| direction       | 方向                           | `'horizontal' \| 'vertical'`      | `'horizontal'` |
| lineStyle       | 线型                           | `'solid' \| 'dashed' \| 'dotted'` | `'solid'`      |
| contentPosition | 文字位置（仅水平带文字时生效） | `'left' \| 'center' \| 'right'`   | `'center'`     |

## Events

无。

## Slots

| 插槽    | 说明                                       |
| ------- | ------------------------------------------ |
| default | 分隔线文字（仅水平方向渲染；垂直方向忽略） |

## Exposes

无。

## CSS Variables

| 变量                                                                    | 用途                         |
| ----------------------------------------------------------------------- | ---------------------------- |
| `--fit-color-border`                                                    | 线色（明暗两套语义自动切换） |
| `--fit-border-width`                                                    | 线宽 1px                     |
| `--fit-space-16`                                                        | 水平上下间距 / 文字两侧留白  |
| `--fit-space-8`                                                         | 垂直左右间距                 |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body` | 文字排版                     |
| `--fit-color-text-primary`                                              | 文字颜色                     |

## 无障碍

- 根节点 `role="separator"`；垂直方向附加 `aria-orientation="vertical"`。
- 纯装饰性分隔，不进入 Tab 序列；带文字时文字可被屏幕阅读器读取。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 水平画线由 `::before` / `::after` 伪元素实现，文字位置经线段 flex 比例控制，
  无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/divider/divider.vue`
- 类型：`packages/ui/src/divider/types.ts`
- 样式：`packages/ui/src/divider/style/index.css`
- 示例：`packages/ui/src/divider/examples/`
