# FitAvatar 头像

头像用于展示用户或实体形象。FitAvatar 支持图片 / 图标 / 文字回退链
（src 未失败 → icon → text → default 插槽）、加载失败自动回退、预设与数字尺寸、
circle / square 形状；回退底色由文字主色透明混合派生，明暗主题自动适配。

## 安装及导入

```ts
import { FitAvatar } from '@geniusmanyxh/fit-ui/avatar'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAvatar } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/avatar/basic" title="图片 / 尺寸 / 形状" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitAvatar } from '@geniusmanyxh/fit-ui/avatar'
</script>

<template>
  <FitAvatar src="/avatar.png" alt="用户头像" />
  <FitAvatar size="sm" text="用户" />
  <FitAvatar :size="64" text="自定义" />
  <FitAvatar shape="square" text="方" />
</template>
```

尺寸：预设 `sm / md / lg`（28 / 36 / 44px）或自定义像素数（文字随尺寸折半缩放）。

## 加载失败回退链

<DemoFrame demo="core/avatar/fallback" title="error 事件 / icon 与 text 回退 / 换 src 重试" />

图片加载失败发出 `error` 并按 icon → text → default 插槽回退；`src` 变化重置错误态，
重新尝试加载新图片。`icon` 为 `FitIconData` 数据对象（与 FitIcon 契约一致）。

```vue
<script setup lang="ts" vapor>
import { FitAvatar } from '@geniusmanyxh/fit-ui/avatar'
import type { FitIconData } from '@geniusmanyxh/fit-ui'

const userIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" fill="currentColor"/>',
}
</script>

<template>
  <FitAvatar src="/broken.png" :icon="userIcon" :size="48" @error="onError" />
  <FitAvatar src="/broken.png" text="回退" :size="48" />
</template>
```

## 实时 Props 调试

<DemoPanel
  demo="core/avatar/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' },
      { label: 'lg', value: 'lg' }] },
    { key: 'shape', label: '形状', type: 'select', default: 'circle', options: [
      { label: 'circle', value: 'circle' }, { label: 'square', value: 'square' }] },
    { key: 'text', label: '文字', type: 'text', default: '用户' },
  ]"
/>

## Props

| 属性   | 说明                                                                          | 类型                                                       | 默认值     |
| ------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------- |
| src    | 图片地址                                                                      | `string`                                                   | —          |
| srcSet | 原生 srcset（多分辨率适配）                                                   | `string`                                                   | —          |
| alt    | 图片替代文本；有意义时请提供描述                                              | `string`                                                   | `''`       |
| size   | 预设档位 sm/md/lg（28/36/44px）或自定义像素数；缺省回退 ConfigProvider `size` | `'sm' \| 'md' \| 'lg' \| number`                           | `'md'`     |
| shape  | 形状                                                                          | `'circle' \| 'square'`                                     | `'circle'` |
| icon   | 图标回退（FitIconData 数据对象）                                              | `FitIconData`                                              | —          |
| text   | 文字回退                                                                      | `string`                                                   | —          |
| fit    | 图片 object-fit                                                               | `'fill' \| 'contain' \| 'cover' \| 'none' \| 'scale-down'` | `'cover'`  |

## Events

| 事件  | 说明                     | 回调参数     |
| ----- | ------------------------ | ------------ |
| click | 根节点点击               | `MouseEvent` |
| error | 图片加载失败（随后回退） | `Event`      |

## Slots

| 插槽    | 说明                                          |
| ------- | --------------------------------------------- |
| default | 回退链末端兜底内容（无 src/icon/text 时渲染） |

## Exposes

无。

## CSS Variables

| 变量                                                                                           | 用途                              |
| ---------------------------------------------------------------------------------------------- | --------------------------------- |
| `--fit-control-height-sm` / `--fit-control-height-md` / `--fit-control-height-lg`              | 预设尺寸 28 / 36 / 44px           |
| `--fit-color-text-primary`                                                                     | 回退底色混合基色 / 文字与图标颜色 |
| `--fit-radius-md`                                                                              | square 形状圆角                   |
| `--fit-font-family` / `--fit-font-size-aux` / `--fit-font-size-body` / `--fit-font-size-title` | 文字排版（随尺寸档位）            |

## 无障碍

- `alt` 默认空串（装饰性头像）；承载用户身份等有意义信息时请提供描述性 alt。
- 文字回退可被屏幕阅读器读取；图标回退经 FitIcon 渲染，装饰性 `aria-hidden`。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 错误态为 `ref` + `watch(src)` 重置，回退链纯 computed 判定，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/avatar/avatar.vue`
- 类型：`packages/ui/src/avatar/types.ts`
- 样式：`packages/ui/src/avatar/style/index.css`
- 示例：`packages/ui/src/avatar/examples/`
