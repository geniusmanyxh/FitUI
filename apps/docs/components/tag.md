# FitTag 标签

标签用于标记、分类与筛选。FitTag 支持语义色全集 × 视觉变体全集 × 三档尺寸，
可关闭（close 事件）、图标插槽、全圆角胶囊形与高亮边框；颜色与尺寸全部走语义 tokens，
明暗主题自动适配。

## 安装及导入

```ts
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTag } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/tag/basic" title="语义色全集" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
</script>

<template>
  <FitTag label="默认标签" />
  <FitTag color="primary" label="主要" />
  <FitTag color="success" variant="soft" label="成功" />
  <FitTag color="warning" variant="outline" label="警告" />
</template>
```

## 变体 / 尺寸 / 形态

<DemoFrame demo="core/tag/variants" title="变体 × 尺寸 × 圆角 / 高亮边框 / 自定义色" />

变体 `solid / outline / soft / ghost / text`；尺寸 `sm / md / lg`（28 / 36 / 44px）；
`round` 全圆角、`hit` 高亮边框、`customColor` 自定义背景与边框色
（hex 值按相对亮度自动配黑/白前景，明暗主题均满足 WCAG AA）。

## 可关闭与图标插槽

<DemoFrame demo="core/tag/closable" title="closable / disabled / icon 插槽" />

`closable` 渲染带可访问名称的原生关闭按钮，点击发出 `close`（不冒泡 `click`）；
`disabled` 时关闭按钮原生禁用、`close` 不发出，根节点标注 `aria-disabled="true"`，
`click` 仍发出（保持旧版行为）。

```vue
<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'

const tags = ref(['标签一', '标签二', '标签三'])
function remove(index: number) {
  tags.value.splice(index, 1)
}
</script>

<template>
  <FitTag
    v-for="(tag, index) in tags"
    :key="tag"
    closable
    color="primary"
    variant="soft"
    :label="tag"
    @close="remove(index)"
  />
</template>
```

## 实时 Props 调试

<DemoPanel
  demo="core/tag/basic"
  :controls="[
    { key: 'color', label: '语义色', type: 'select', default: 'neutral', options: [
      { label: 'neutral', value: 'neutral' }, { label: 'primary', value: 'primary' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' },
      { label: 'danger', value: 'danger' }, { label: 'info', value: 'info' }] },
    { key: 'variant', label: '变体', type: 'select', default: 'solid', options: [
      { label: 'solid', value: 'solid' }, { label: 'outline', value: 'outline' },
      { label: 'soft', value: 'soft' }, { label: 'ghost', value: 'ghost' },
      { label: 'text', value: 'text' }] },
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' },
      { label: 'lg', value: 'lg' }] },
  ]"
/>

## Props

| 属性        | 说明                                                                       | 类型                                                                     | 默认值      |
| ----------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------- |
| label       | 标签文本（default 插槽优先覆盖）                                           | `string`                                                                 | —           |
| color       | 语义色                                                                     | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'` |
| variant     | 视觉变体                                                                   | `'solid' \| 'outline' \| 'soft' \| 'ghost' \| 'text'`                    | `'solid'`   |
| size        | 尺寸档位（sm 28 / md 36 / lg 44px）；缺省回退 ConfigProvider `size`        | `'sm' \| 'md' \| 'lg'`                                                   | `'md'`      |
| closable    | 可关闭：渲染带可访问名称的原生关闭按钮                                     | `boolean`                                                                | `false`     |
| disabled    | 禁用：关闭按钮原生禁用、根节点 aria-disabled；close 不发出，click 仍发出   | `boolean`                                                                | `false`     |
| round       | 全圆角胶囊形                                                               | `boolean`                                                                | `false`     |
| hit         | 高亮边框：边框提亮为语义基色                                               | `boolean`                                                                | `false`     |
| customColor | 自定义背景色（同时作为边框色），优先于变体背景；hex 值自动配黑/白前景保 AA | `string`                                                                 | —           |

## Events

| 事件  | 说明                                                       | 回调参数     |
| ----- | ---------------------------------------------------------- | ------------ |
| close | 点击关闭按钮（closable 且非 disabled；不冒泡根节点 click） | 无           |
| click | 根节点点击（含 disabled，保持旧版行为）                    | `MouseEvent` |

## Slots

| 插槽    | 说明                            |
| ------- | ------------------------------- |
| default | 标签内容（覆盖 label）          |
| icon    | 前置图标（装饰性，aria-hidden） |

## Exposes

无。

## CSS Variables

| 变量                                                                                                              | 用途                         |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `--fit-color-primary` / `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info` | 语义基色（明暗两套自动切换） |
| `--fit-color-text-primary`                                                                                        | neutral 基色 / 文字主色      |
| `--fit-color-on-primary`                                                                                          | solid 变体前景               |
| `--fit-color-bg-surface`                                                                                          | outline 变体背景             |
| `--fit-color-border-control`                                                                                      | neutral outline 常态弱边框   |
| `--fit-control-height-sm` / `--fit-control-height-md` / `--fit-control-height-lg`                                 | 尺寸高度 28 / 36 / 44px      |
| `--fit-space-4` / `--fit-space-8` / `--fit-space-12` / `--fit-space-16`                                           | 内边距与图标间距             |
| `--fit-radius-sm` / `--fit-radius-md`                                                                             | 圆角                         |
| `--fit-icon-size-14` / `--fit-icon-size-16`                                                                       | 图标 / 关闭按钮尺寸          |
| `--fit-font-family` / `--fit-font-size-aux` / `--fit-font-size-body`                                              | 排版                         |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                                                              | 关闭按钮焦点环               |

## 无障碍

- 关闭按钮为原生 `button`，可访问名称取语言字典（zh-CN「关闭标签」/ en-US `Close tag`），
  键盘可达（Tab + Enter/Space），`:focus-visible` 焦点环随语义色。
- `disabled` 时关闭按钮原生禁用、根节点 `aria-disabled="true"`（非活动控件语义）；
  图标插槽装饰性 `aria-hidden`。
- soft 变体前景向文字主色收敛 20%，保证 WCAG AA 对比度（C01 冻结规则）。
- `customColor`（hex）前景按 WCAG 相对亮度在黑/白间择优，任意自定义色明暗主题均 ≥4.5:1。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 关闭守卫为纯函数逻辑（disabled 直接 return），无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/tag/tag.vue`
- 类型：`packages/ui/src/tag/types.ts`
- 样式：`packages/ui/src/tag/style/index.css`
- 示例：`packages/ui/src/tag/examples/`
