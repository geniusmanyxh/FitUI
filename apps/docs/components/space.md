# FitSpace 间距

间距组件用于统一控制子项之间的水平 / 垂直间距。FitSpace 支持方向（水平 / 垂直）、
预设与数值间距、换行、交叉轴对齐（`align`）、主轴对齐（`justify`）以及分隔符
（`split` 属性或 `split` 插槽）；纯布局组件，无弹层与交互状态，颜色与间距全部走
Design Tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitSpace } from '@geniusmanyxh/fit-ui/space'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitSpace } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/space/basic" title="水平 / 垂直间距" />

`direction` 控制排列方向（默认 `horizontal`）；`size` 支持预设档位 `sm` / `md` / `lg`
（对应 8 / 12 / 16px）与自定义像素数（如 `:size="24"`，负数按 0 处理）。默认
`display: inline-flex`，需要占满整行时设置 `block`。

```vue
<script setup lang="ts" vapor>
import { FitSpace } from '@geniusmanyxh/fit-ui/space'
</script>

<template>
  <FitSpace size="md">
    <span>按钮一</span>
    <span>按钮二</span>
    <span>按钮三</span>
  </FitSpace>
  <FitSpace direction="vertical" size="sm">
    <span>垂直一</span>
    <span>垂直二</span>
  </FitSpace>
</template>
```

## 换行、对齐与分隔符

<DemoFrame demo="core/space/features" title="功能特性" />

- `wrap`：开启 `flex-wrap: wrap`，子项在容器宽度不足时自动换行（配合 `size` 同时作为
  行间距与列间距）。
- `align`：交叉轴对齐，可选 `start` / `center` / `end` / `baseline` / `stretch`；
  缺省时水平方向为 `center`，垂直方向为 `stretch`。
- `justify`：主轴对齐，可选 `start` / `center` / `end` / `between` / `around` /
  `evenly`，默认 `start`；需要配合 `block` 或固定宽度容器才能看到剩余空间分配。
- `split`：在相邻子项之间渲染分隔符文本（空字符串不渲染）；分隔符容器带
  `aria-hidden="true"`，不进入无障碍树。也可使用 `split` 插槽自定义分隔符内容，
  插槽优先于 `split` 属性。
- `block`：根节点切换为 `display: flex; width: 100%`，占满整行。

```vue
<script setup lang="ts" vapor>
import { FitSpace } from '@geniusmanyxh/fit-ui/space'
</script>

<template>
  <FitSpace wrap size="sm">
    <span>标签一</span>
    <span>标签二</span>
    <span>标签三</span>
  </FitSpace>
  <FitSpace split="/" size="sm">
    <span>首页</span>
    <span>组件</span>
    <span>间距</span>
  </FitSpace>
  <FitSpace block justify="between">
    <span>左</span>
    <span>右</span>
  </FitSpace>
</template>
```

## 响应式、嵌套与边界场景

<DemoFrame demo="core/space/states" title="状态与边界" />

- 嵌套：`FitSpace` 可自由嵌套（如垂直容器内放置多个水平工具栏）。
- 响应式：配合 `wrap` 与容器宽度，在窄屏 / 移动端自动换行。
- 条件渲染：`v-if` 隐藏的子项不会占位；其相邻分隔符由样式自动隐藏，不产生多余间距。
- 空插槽 / 单子项：空插槽不渲染子项与分隔符；单子项不渲染分隔符。
- 文本节点：默认插槽中的纯文本节点同样作为独立子项参与间距与分隔符。
- `v-for`：列表子项由 `gap` 统一提供间距；`split` 渲染在顶层插槽块之间。

```vue
<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSpace } from '@geniusmanyxh/fit-ui/space'

const show = ref(true)
</script>

<template>
  <FitSpace direction="vertical" size="md">
    <FitSpace size="sm">
      <span>工具栏一</span>
      <span>按钮</span>
    </FitSpace>
    <FitSpace split="|" size="sm">
      <span>甲</span>
      <span v-if="show">乙</span>
      <span>丙</span>
    </FitSpace>
  </FitSpace>
</template>
```

## 实时 Props 调试

<DemoPanel
  demo="core/space/basic"
  :controls="[
    { key: 'direction', label: '方向', type: 'select', default: 'horizontal', options: [
      { label: 'horizontal', value: 'horizontal' },
      { label: 'vertical', value: 'vertical' }] },
    { key: 'size', label: '间距', type: 'select', default: 'md', options: [
      { label: 'sm (8px)', value: 'sm' }, { label: 'md (12px)', value: 'md' },
      { label: 'lg (16px)', value: 'lg' }] },
    { key: 'wrap', label: '换行', type: 'switch', default: false },
    { key: 'align', label: '交叉轴对齐', type: 'select', default: '', options: [
      { label: '自动', value: '' }, { label: 'start', value: 'start' },
      { label: 'center', value: 'center' }, { label: 'end', value: 'end' },
      { label: 'baseline', value: 'baseline' }, { label: 'stretch', value: 'stretch' }] },
    { key: 'justify', label: '主轴对齐', type: 'select', default: 'start', options: [
      { label: 'start', value: 'start' }, { label: 'center', value: 'center' },
      { label: 'end', value: 'end' }, { label: 'between', value: 'between' },
      { label: 'around', value: 'around' }, { label: 'evenly', value: 'evenly' }] },
    { key: 'split', label: '分隔符', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: '/', value: '/' },
      { label: '|', value: '|' }, { label: '·', value: '·' }] },
    { key: 'block', label: '占满整行', type: 'switch', default: false },
  ]"
/>

## Props

| 属性      | 说明                                                                            | 类型                                                                | 默认值                              |
| --------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------- |
| direction | 排列方向                                                                        | `'horizontal' \| 'vertical'`                                        | `'horizontal'`                      |
| size      | 间距大小：预设 sm/md/lg（8/12/16px）或自定义像素数（负数按 0 处理）             | `'sm' \| 'md' \| 'lg' \| number`                                    | `'md'`                              |
| wrap      | 是否允许换行（`flex-wrap: wrap`）                                               | `boolean`                                                           | `false`                             |
| align     | 交叉轴对齐；缺省时水平方向为 `center`，垂直方向为 `stretch`                     | `'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch'`           | —（水平 `center` / 垂直 `stretch`） |
| justify   | 主轴对齐                                                                        | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly'` | `'start'`                           |
| split     | 分隔符文本（渲染在相邻子项之间）；空字符串不渲染；也可经 `split` 插槽自定义内容 | `string`                                                            | —                                   |
| block     | 是否占满整行（`display: flex; width: 100%`）                                    | `boolean`                                                           | `false`                             |

## Events

无。

## Slots

| 插槽    | 说明                                                                         |
| ------- | ---------------------------------------------------------------------------- |
| default | 间距子项内容（文本节点、元素、组件或 `v-for` 列表）                          |
| split   | 自定义分隔符内容（覆盖 `split` 属性文本；分隔符容器带 `aria-hidden="true"`） |

## Exposes

无。

## CSS Variables

| 变量                                                   | 用途                               |
| ------------------------------------------------------ | ---------------------------------- |
| `--fit-space-8` / `--fit-space-12` / `--fit-space-16`  | 预设间距 sm / md / lg              |
| `--fit-color-text-primary`                             | 根节点文字颜色（明暗语义自动切换） |
| `--fit-color-text-secondary`                           | 分隔符文字颜色                     |
| `--fit-text-body-size` / `--fit-text-body-line-height` | 根节点排版                         |
| `--fit-text-aux-size` / `--fit-text-aux-line-height`   | 分隔符排版                         |
| `--fit-font-family`                                    | 字体族                             |

组件内部变量 `--_fit-space-gap` 为实现细节，不属于公开 API。

## 无障碍

- 根节点为普通 `div`，不添加多余 ARIA 角色；子项内容保持原有语义与可访问性。
- 分隔符容器标注 `aria-hidden="true"`，装饰性分隔符不会被屏幕阅读器朗读。
- 纯布局组件，不进入 Tab 序列、不拦截键盘事件；无动画，`prefers-reduced-motion`
  下显式关闭过渡。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；默认插槽经 `useSlots()` 调用一次得到
  Vapor Block 列表，由内部块渲染器渲染到子项容器，不解析 VNode。
- 子项容器使用 `display: contents`，使插槽内容（含文本节点与 `v-for` 子项）直接参与
  flex 布局；条件渲染为空时通过 `:empty` 与 `:has()` 隐藏相邻分隔符。
- 无计时器、监听器或观察器，无生命周期清理负担。

## 源码链接

- 组件：`packages/ui/src/space/space.vue`
- 类型：`packages/ui/src/space/types.ts`
- 样式：`packages/ui/src/space/style/index.css`
- 示例：`packages/ui/src/space/examples/`
