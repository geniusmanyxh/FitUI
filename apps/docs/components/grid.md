# FitGrid 栅格

栅格布局组件用于快速构建响应式页面布局。`FitGrid` 提供列数与行列间距，
`FitGridItem` 提供跨列与偏移；列数、跨列、偏移均支持按断点响应式配置，
间距支持预设档位与像素数。纯布局组件，无弹层与交互状态，颜色与间距全部走
Design Tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui/grid'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/grid/basic" title="基础栅格、跨列与偏移" />

- `cols` 控制列数（默认 `12`，范围 `1–24`）；`FitGridItem` 的 `span` 控制跨列（默认 `1`），
  `offset` 控制左侧偏移列数（默认 `0`）。
- `gap` 控制行列间距，支持预设 `sm` / `md` / `lg`（对应 8 / 12 / 16px）与像素数；
  `rowGap` / `columnGap` 可分别覆盖行间距与列间距。
- 栅格轨道使用 `minmax(0, 1fr)`，子项默认 `min-width: 0`，长内容不会撑破轨道。

```vue
<script setup lang="ts" vapor>
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui/grid'
</script>

<template>
  <FitGrid :cols="3" gap="md">
    <FitGridItem><div>一</div></FitGridItem>
    <FitGridItem><div>二</div></FitGridItem>
    <FitGridItem><div>三</div></FitGridItem>
  </FitGrid>
  <FitGrid :cols="12" gap="sm">
    <FitGridItem :span="12"><div>span 12</div></FitGridItem>
    <FitGridItem :span="6"><div>span 6</div></FitGridItem>
    <FitGridItem :span="6"><div>span 6</div></FitGridItem>
    <FitGridItem :span="4" :offset="4"><div>span 4 / offset 4</div></FitGridItem>
  </FitGrid>
</template>
```

## 响应式、间距与偏移

<DemoFrame demo="core/grid/features" title="响应式列数 / 跨列 / 间距 / 偏移" />

- 响应式对象：`{ base, sm, md, lg, xl }`，移动优先；未提供的断点继承更小的断点值。
- `cols` 支持响应式对象，如 `:cols="{ base: 1, sm: 2, md: 3, lg: 4, xl: 6 }"`。
- `span` / `offset` 同样支持响应式对象，如 `:span="{ base: 12, md: 6, lg: 4 }"`、
  `:offset="{ base: 0, md: 6 }"`。
- 间距：`gap="sm"`、`gap="lg"`、`:gap="20"`，或 `row-gap="lg"` / `:column-gap="8"`
  分别覆盖行、列间距。

```vue
<script setup lang="ts" vapor>
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui/grid'
</script>

<template>
  <FitGrid :cols="{ base: 1, sm: 2, md: 3, lg: 4, xl: 6 }" gap="sm">
    <FitGridItem v-for="n in 6" :key="n"><div>{{ n }}</div></FitGridItem>
  </FitGrid>
  <FitGrid :cols="12" gap="sm" row-gap="lg">
    <FitGridItem :span="{ base: 12, md: 6, lg: 4 }"><div>响应式跨列</div></FitGridItem>
    <FitGridItem :span="{ base: 12, md: 6, lg: 4 }" :offset="{ base: 0, md: 6 }">
      <div>响应式偏移</div>
    </FitGridItem>
  </FitGrid>
</template>
```

## 嵌套与窄屏场景

<DemoFrame demo="core/grid/states" title="嵌套、条件渲染与窄屏" />

- 嵌套：`FitGrid` 可自由嵌套（如外层两列栅格内再放置内层栅格）。
- 条件渲染：`v-if` 隐藏子项后其余子项自动重排；`v-for` 列表子项按栅格自动换行。
- 窄屏：配合响应式 `cols`（如 `{ base: 1, sm: 2, md: 3 }`）在移动端自动降为单列。
- 边界：空栅格不渲染子项；单子项正常占位；长内容自动换行不溢出。

```vue
<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui/grid'

const show = ref(true)
</script>

<template>
  <FitGrid :cols="2" gap="md">
    <FitGridItem>
      <FitGrid :cols="2" gap="sm">
        <FitGridItem><div>A</div></FitGridItem>
        <FitGridItem><div>B</div></FitGridItem>
      </FitGrid>
    </FitGridItem>
    <FitGridItem><div>C</div></FitGridItem>
  </FitGrid>
  <FitGrid :cols="3" gap="sm">
    <FitGridItem><div>甲</div></FitGridItem>
    <FitGridItem v-if="show"><div>乙</div></FitGridItem>
    <FitGridItem><div>丙</div></FitGridItem>
  </FitGrid>
</template>
```

## 响应式断点

| 断点 | 最小宽度 | 说明                     |
| ---- | -------: | ------------------------ |
| base |      0px | 默认值（移动优先）       |
| sm   |    640px | 视口宽度 ≥ 640px 时生效  |
| md   |    768px | 视口宽度 ≥ 768px 时生效  |
| lg   |   1024px | 视口宽度 ≥ 1024px 时生效 |
| xl   |   1280px | 视口宽度 ≥ 1280px 时生效 |

- 响应式对象键为 `base` / `sm` / `md` / `lg` / `xl`；未提供的断点继承更小的断点值，
  未提供 `base` 时使用默认值（`cols` 为 `12`，`span` 为 `1`，`offset` 为 `0`）。
- 实现方式：组件根据属性输出断点类名（如 `fit-grid--cols-md-6`、
  `fit-grid-item--span-lg-4`、`fit-grid-item--offset-md-6`），样式通过 CSS 变量与
  `@media (min-width: ...)` 媒体查询切换；无 JS 监听器，SSR 安全。
- 数值四舍五入取整并钳制：`cols` / `span` 为 `1–24`，`offset` 为 `0–23`；非有限值或非法值回退默认值（`cols` 12 / `span` 1 / `offset` 0）。
- `offset` 表示左侧空出的列数（`0` 为自动放置，`N` 对应起始网格线 `N + 1`）；
  `offset + span` 不应超过 `cols`。

## 实时 Props 调试

<DemoPanel
  demo="core/grid/basic"
  :controls="[
    { key: 'cols', label: '列数', type: 'select', default: 3, options: [
      { label: '3 列', value: 3 }, { label: '4 列', value: 4 }, { label: '6 列', value: 6 }] },
    { key: 'gap', label: '间距', type: 'select', default: 'md', options: [
      { label: 'sm (8px)', value: 'sm' }, { label: 'md (12px)', value: 'md' },
      { label: 'lg (16px)', value: 'lg' }] },
    { key: 'span', label: '跨列', type: 'select', default: 1, options: [
      { label: '1 列', value: 1 }, { label: '2 列', value: 2 }, { label: '3 列', value: 3 }] },
  ]"
/>

## Props

### FitGrid

| 属性      | 说明                                                                                     | 类型                                                                        | 默认值 |
| --------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| cols      | 列数（1–24，四舍五入取整，非法值回退 12），支持响应式断点对象 `{ base, sm, md, lg, xl }` | `number \| Partial<Record<'base' \| 'sm' \| 'md' \| 'lg' \| 'xl', number>>` | `12`   |
| gap       | 行列间距：预设 sm/md/lg（8/12/16px）或像素数（负数按 0 处理，非法值回退 `'md'`）         | `'sm' \| 'md' \| 'lg' \| number`                                            | `'md'` |
| rowGap    | 行间距；缺省或非法时继承 gap（预设或像素数，负数按 0 处理）                              | `'sm' \| 'md' \| 'lg' \| number`                                            | —      |
| columnGap | 列间距；缺省或非法时继承 gap（预设或像素数，负数按 0 处理）                              | `'sm' \| 'md' \| 'lg' \| number`                                            | —      |

### FitGridItem

| 属性   | 说明                                                                                      | 类型                                                                        | 默认值 |
| ------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| span   | 跨列数（1–24，四舍五入取整，非法值回退 1），支持响应式断点对象 `{ base, sm, md, lg, xl }` | `number \| Partial<Record<'base' \| 'sm' \| 'md' \| 'lg' \| 'xl', number>>` | `1`    |
| offset | 左侧偏移列数（0–23，四舍五入取整，非法值回退 0），支持响应式断点对象                      | `number \| Partial<Record<'base' \| 'sm' \| 'md' \| 'lg' \| 'xl', number>>` | `0`    |

## Events

FitGrid / FitGridItem：无。

## Slots

### FitGrid

| 插槽    | 说明                                                                                 |
| ------- | ------------------------------------------------------------------------------------ |
| default | 栅格内容（通常为 FitGridItem，也可为任意元素、文本节点、`v-for` 列表或嵌套 FitGrid） |

### FitGridItem

| 插槽    | 说明         |
| ------- | ------------ |
| default | 栅格子项内容 |

## Exposes

FitGrid / FitGridItem：无。

## CSS Variables

| 变量                                                   | 用途                               |
| ------------------------------------------------------ | ---------------------------------- |
| `--fit-space-8` / `--fit-space-12` / `--fit-space-16`  | 预设间距 sm / md / lg              |
| `--fit-color-text-primary`                             | 根节点文字颜色（明暗语义自动切换） |
| `--fit-text-body-size` / `--fit-text-body-line-height` | 根节点排版                         |
| `--fit-font-family`                                    | 字体族                             |

组件内部变量 `--_fit-grid-cols`、`--_fit-grid-row-gap`、`--_fit-grid-column-gap`、
`--_fit-grid-item-span`、`--_fit-grid-item-start` 为实现细节，不属于公开 API。

## 无障碍

- 根节点为普通 `div`，不添加多余 ARIA 角色；子项内容保持原有语义与可访问性。
- 纯布局组件，不进入 Tab 序列、不拦截键盘事件；无动画，`prefers-reduced-motion`
  下显式关闭过渡与动画。
- 响应式断点由 CSS 媒体查询驱动，不依赖 JS 监听器，SSR 与无脚本环境布局一致。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；默认插槽直接经 `<slot />` 渲染，
  支持元素、组件、文本节点、条件渲染、`v-for` 与嵌套栅格。
- 无计时器、监听器或观察器，无生命周期清理负担。

## 源码链接

- 组件：`packages/ui/src/grid/grid.vue`、`grid-item.vue`
- 类型：`packages/ui/src/grid/types.ts`
- 样式：`packages/ui/src/grid/style/index.css`
- 示例：`packages/ui/src/grid/examples/`
