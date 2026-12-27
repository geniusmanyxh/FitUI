# FitSkeleton 骨架屏

骨架屏在内容加载期间提供占位轮廓，降低等待焦虑。FitSkeleton 支持 text / image / custom
三种形态、行数与动画开关、throttle 防闪烁；FitSkeletonItem 是单个占位元素，可独立拼自定义骨架。
占位底色由 text-primary color-mix 派生，明暗主题自动适配。

## 安装及导入

```ts
import { FitSkeleton, FitSkeletonItem } from '@geniusmanyxh/fit-ui/skeleton'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitSkeleton, FitSkeletonItem } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/skeleton/basic" title="text / image / custom 形态" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitSkeleton } from '@geniusmanyxh/fit-ui/skeleton'
</script>

<template>
  <FitSkeleton :rows="3" />
  <FitSkeleton type="image" avatar />
</template>
```

## 加载切换与防闪烁

<DemoFrame demo="core/skeleton/toggle" title="loading 切换 / throttle" />

`loading` 为 `false` 时骨架让位，渲染默认插槽中的实际内容并经 `aria-live` 通知读屏；
`throttle` 设定延迟毫秒数，loading 在延迟窗口内回落则骨架不再闪现。

## FitSkeletonItem 独立使用

<DemoFrame demo="core/skeleton/item" title="变体与数字尺寸" />

`variant` 提供 9 种占位形态；`width` / `height` 数字转 px、字符串原样透传（如 `'40%'`）。

## 实时 Props 调试

<DemoPanel
  demo="core/skeleton/basic"
  :controls="[
    { key: 'rows', label: '段落行数', type: 'select', default: 3, options: [
      { label: '1', value: 1 }, { label: '3', value: 3 }, { label: '5', value: 5 }] },
    { key: 'type', label: '形态', type: 'select', default: 'text', options: [
      { label: 'text', value: 'text' }, { label: 'image', value: 'image' },
      { label: 'custom', value: 'custom' }] },
    { key: 'animated', label: '加载动画', type: 'switch', default: true },
  ]"
/>

## Props（FitSkeleton）

| 属性      | 说明                                           | 类型                            | 默认值   |
| --------- | ---------------------------------------------- | ------------------------------- | -------- |
| loading   | 加载中：true 显示骨架，false 渲染默认插槽内容  | `boolean`                       | `true`   |
| rows      | 段落行数                                       | `number`                        | `3`      |
| animated  | 加载动画（shimmer），reduced-motion 下自动关闭 | `boolean`                       | `true`   |
| type      | 骨架形态                                       | `'text' \| 'image' \| 'custom'` | `'text'` |
| avatar    | image 形态下显示圆形头像占位                   | `boolean`                       | `false`  |
| title     | 显示标题占位                                   | `boolean`                       | `true`   |
| paragraph | 显示段落占位                                   | `boolean`                       | `true`   |
| active    | 激活态（`is-active`，加深占位底色）            | `boolean`                       | `true`   |
| throttle  | 延迟显示骨架的毫秒数（防闪烁），0 不延迟       | `number`                        | `0`      |

## Props（FitSkeletonItem）

| 属性    | 说明                            | 类型                                                                                      | 默认值   |
| ------- | ------------------------------- | ----------------------------------------------------------------------------------------- | -------- |
| variant | 占位形态                        | `'text' \| 'image' \| 'circle' \| 'rect' \| 'button' \| 'p' \| 'h1' \| 'h3' \| 'caption'` | `'text'` |
| width   | 宽度：数字转 px，字符串原样透传 | `number \| string`                                                                        | —        |
| height  | 高度：数字转 px，字符串原样透传 | `number \| string`                                                                        | —        |

## Events

| 事件  | 说明                    | 回调参数              |
| ----- | ----------------------- | --------------------- |
| click | 点击 FitSkeleton 根节点 | `(event: MouseEvent)` |

FitSkeletonItem 无事件。

## Slots（FitSkeleton）

| 插槽     | 说明                                                         |
| -------- | ------------------------------------------------------------ |
| default  | `loading=false` 时渲染实际内容；`type=custom` 时作为骨架内容 |
| template | 完全替换骨架结构（优先级最高）                               |

## Exposes

无。

## CSS Variables

| 变量                                                                      | 用途                                           |
| ------------------------------------------------------------------------- | ---------------------------------------------- |
| `--fit-color-text-primary`                                                | 经 color-mix 派生占位底色 / 激活底色 / shimmer |
| `--fit-space-12` / `--fit-space-16` / `--fit-space-20` / `--fit-space-24` | 行高与行间距档位                               |
| `--fit-space-40` / `--fit-space-48`                                       | circle 直径 / button 宽度与图片占位图标        |
| `--fit-control-height-md`                                                 | button 变体高度                                |
| `--fit-radius-sm` / `--fit-radius-md`                                     | 占位圆角                                       |
| `--fit-duration-base`                                                     | shimmer 周期基数（×8）                         |

## 无障碍

- 加载中根节点 `aria-busy="true"`；加载完成渲染内容时切换为 `aria-live="polite"`，通知读屏内容就绪。
- 占位元素为无文本内容的纯装饰 `div`（不可聚焦，不进入 Tab 序列，读屏无内容可读）；
  `variant="image"` 内层的图片占位 SVG 显式标注 `aria-hidden="true"` 与 `focusable="false"`。
- `prefers-reduced-motion: reduce` 下 shimmer 动画自动关闭。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- throttle 用单定时器实现并在卸载时清理；插槽判定走 `useSlots()`，无 DOM 查询、无实例依赖。
- 旧版 `f-skeleton--active` 类已更名为 `is-active`（迁移注意）。

## 源码链接

- 组件：`packages/ui/src/skeleton/skeleton.vue`、`packages/ui/src/skeleton/skeleton-item.vue`
- 类型：`packages/ui/src/skeleton/types.ts`
- 样式：`packages/ui/src/skeleton/style/index.css`
- 示例：`packages/ui/src/skeleton/examples/`
