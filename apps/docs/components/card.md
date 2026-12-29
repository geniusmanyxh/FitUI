# FitCard 卡片

卡片是通用的内容容器。FitCard 提供封面 / 标题 / 额外操作 / 内容 / 底部五个区域，
支持三种阴影显示时机与 hover 抬升交互态；颜色与间距全部走语义 tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitCard } from '@geniusmanyxh/fit-ui/card'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitCard } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/card/basic" title="阴影时机 / hover 抬升" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitCard } from '@geniusmanyxh/fit-ui/card'
</script>

<template>
  <FitCard header="卡片标题">卡片内容区域。</FitCard>
  <FitCard header="悬浮显影" shadow="hover">hover 时显示阴影。</FitCard>
  <FitCard header="可点击" shadow="hover" hoverable @click="onCardClick">
    悬浮抬升 2px 并加深阴影。
  </FitCard>
</template>
```

## 完整插槽结构

<DemoFrame demo="core/card/slots" title="封面 / 标题 / 额外操作 / 底部" />

`header` 属性、`header` 插槽、`extra` 插槽任一存在即渲染头部区域；
`cover` 位于头部之上，`footer` 位于内容之下，均按需渲染。

## 实时 Props 调试

<DemoPanel
  demo="core/card/basic"
  :controls="[
    { key: 'header', label: '标题', type: 'text', default: '卡片标题' },
    { key: 'shadow', label: '阴影时机', type: 'select', default: 'always', options: [
      { label: 'always', value: 'always' }, { label: 'hover', value: 'hover' },
      { label: 'never', value: 'never' }] },
    { key: 'hoverable', label: '悬浮抬升', type: 'switch', default: false },
  ]"
/>

## Props

| 属性      | 说明                                    | 类型                             | 默认值     |
| --------- | --------------------------------------- | -------------------------------- | ---------- |
| header    | 卡片标题（可被 header 插槽覆盖）        | `string`                         | —          |
| shadow    | 阴影显示时机                            | `'always' \| 'hover' \| 'never'` | `'always'` |
| bodyStyle | body 区域内联样式                       | `Record<string, string>`         | —          |
| bodyClass | body 区域附加类名                       | `string`                         | —          |
| hoverable | 悬浮抬升交互态（translateY + 阴影加深） | `boolean`                        | `false`    |

## Events

| 事件  | 说明           | 回调参数              |
| ----- | -------------- | --------------------- |
| click | 点击卡片根节点 | `(event: MouseEvent)` |

## Slots

| 插槽    | 说明                                     |
| ------- | ---------------------------------------- |
| default | 卡片内容（body 区域）                    |
| cover   | 封面，渲染于头部之上（img 自动铺满宽度） |
| header  | 标题区域，覆盖 `header` 属性             |
| extra   | 头部右侧额外操作区                       |
| footer  | 底部区域                                 |

## Exposes

无。

## CSS Variables

| 变量                                                                    | 用途                                    |
| ----------------------------------------------------------------------- | --------------------------------------- |
| `--fit-color-bg-surface` / `--fit-color-border`                         | 卡片底色 / 边框与分隔线                 |
| `--fit-color-text-primary`                                              | 文字主色，同时经 color-mix 派生两档阴影 |
| `--fit-color-text-secondary`                                            | extra 区域文字色                        |
| `--fit-radius-card` / `--fit-border-width`                              | 圆角 / 线宽                             |
| `--fit-space-12` / `--fit-space-16` / `--fit-space-20`                  | 头部 / 底部 / 内容间距                  |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body` | 正文排版                                |
| `--fit-font-size-title` / `--fit-line-height-title`                     | 标题排版                                |
| `--fit-duration-base`                                                   | 阴影 / 抬升过渡时长                     |

## 无障碍

- 头部与底部分别使用语义化 `<header>` / `<footer>` 元素。
- `hoverable` 仅是视觉交互态（cursor + 抬升），不改变焦点行为；
  若整卡可点击，请由使用方补充键盘可达性（如内部放置可聚焦控件）。
- `prefers-reduced-motion: reduce` 下关闭过渡与抬升位移。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 区域按需渲染由 `useSlots()` 判定，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/card/card.vue`
- 类型：`packages/ui/src/card/types.ts`
- 样式：`packages/ui/src/card/style/index.css`
- 示例：`packages/ui/src/card/examples/`
