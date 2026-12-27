# FitEmpty 空状态

空状态用于列表 / 页面暂无数据时的占位提示。FitEmpty 内置一枚 currentColor 插图，
支持自定义插图地址、描述文案与操作区插槽；插图颜色由语义 token 驱动，明暗主题自动适配。

## 安装及导入

```ts
import { FitEmpty } from '@geniusmanyxh/fit-ui/empty'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitEmpty } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/empty/basic" title="默认插图与描述" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitEmpty } from '@geniusmanyxh/fit-ui/empty'
</script>

<template>
  <FitEmpty />
  <FitEmpty description="没有找到相关内容" :image-size="72" />
</template>
```

## 自定义插图与操作区

<DemoFrame demo="core/empty/custom" title="image 插槽 / description 插槽 / 默认插槽" />

`image` 属性渲染 `<img>`（alt 为空，视为装饰性）；`image` 插槽可完全替换插图；
默认插槽渲染于描述之下，通常放置「重新加载 / 重新搜索」等操作。

## 实时 Props 调试

<DemoPanel
  demo="core/empty/basic"
  :controls="[
    { key: 'description', label: '描述文案', type: 'text', default: '暂无数据' },
    { key: 'imageSize', label: '插图尺寸(px)', type: 'select', default: 96, options: [
      { label: '72', value: 72 }, { label: '96', value: 96 }, { label: '128', value: 128 }] },
  ]"
/>

## Props

| 属性        | 说明                                           | 类型     | 默认值                                                |
| ----------- | ---------------------------------------------- | -------- | ----------------------------------------------------- |
| image       | 自定义插图地址（渲染 img，alt 为空视为装饰性） | `string` | —                                                     |
| description | 描述文案（可被 description 插槽覆盖）          | `string` | —（语言字典：zh-CN `'暂无数据'` / en-US `'No data'`） |
| imageSize   | 插图容器宽高（px）                             | `number` | `96`                                                  |

## Events

| 事件  | 说明           | 回调参数              |
| ----- | -------------- | --------------------- |
| click | 点击组件根节点 | `(event: MouseEvent)` |

## Slots

| 插槽        | 说明                                    |
| ----------- | --------------------------------------- |
| image       | 完全替换插图区域                        |
| description | 覆盖描述文案（覆盖 `description` 属性） |
| default     | 描述下方的操作区                        |

## Exposes

无。

## CSS Variables

| 变量                                                                    | 用途                           |
| ----------------------------------------------------------------------- | ------------------------------ |
| `--fit-color-border-control`                                            | 默认插图描边色（明暗自动切换） |
| `--fit-color-text-secondary`                                            | 描述文字色                     |
| `--fit-space-32` / `--fit-space-16` / `--fit-space-12`                  | 整体留白 / 插图与描述间距      |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body` | 描述排版                       |

## 无障碍

- 默认插图为装饰性 SVG：`aria-hidden="true"`、`focusable="false"`，不进入读屏。
- `image` 属性渲染的 `<img>` alt 为空，同样视为装饰性；承载语义的插图请经 `image` 插槽自备可访问名称。
- 描述文案为真实文本，可被屏幕阅读器读取。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 插图尺寸经内联样式绑定，插槽判定走 `useSlots()`，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/empty/empty.vue`
- 类型：`packages/ui/src/empty/types.ts`
- 样式：`packages/ui/src/empty/style/index.css`
- 示例：`packages/ui/src/empty/examples/`
