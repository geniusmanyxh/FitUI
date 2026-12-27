# FitAlert 提示

提示用于页面 / 区块内的静态重要信息展示。FitAlert 提供 success / warning / danger / info
四种语义色，支持标题、描述、可关闭（close 事件 + 自隐藏）与可选状态图标；
颜色走语义 tokens，明暗主题自动适配。

自旧版迁移的破坏性变更：`type="error"` 更名为 `danger`；`icon` 属性由字符串图标名
改为 `FitIconData` 图标数据对象（也可用 `icon` 插槽完全自定义）。

## 安装及导入

```ts
import { FitAlert } from '@geniusmanyxh/fit-ui/alert'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAlert } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/alert/basic" title="四种语义与关闭" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitAlert } from '@geniusmanyxh/fit-ui/alert'
</script>

<template>
  <FitAlert type="success" title="操作成功" show-icon />
  <FitAlert
    type="danger"
    title="提交失败"
    description="请核对信息后重新提交。"
    show-icon
    closable
    @close="onClose"
  />
</template>
```

## 自定义图标与插槽

<DemoFrame demo="core/alert/custom" title="图标数据对象 / icon·title 插槽 / 默认插槽" />

`icon` 属性传入 `FitIconData` 对象可替换状态图标；`icon` 插槽完全替换图标区域；
`title` 插槽覆盖标题，默认插槽覆盖描述（支持富文本）。

## 实时 Props 调试

<DemoPanel
  demo="core/alert/basic"
  :controls="[
    { key: 'type', label: '类型', type: 'select', default: 'info', options: [
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' },
      { label: 'danger', value: 'danger' }, { label: 'info', value: 'info' }] },
    { key: 'title', label: '标题', type: 'text', default: '提示标题' },
    { key: 'description', label: '描述', type: 'text', default: '这是一条提示描述，支持较长的文本内容。' },
    { key: 'closable', label: '可关闭', type: 'switch', default: true },
    { key: 'showIcon', label: '显示图标', type: 'switch', default: true },
  ]"
/>

## Props

| 属性        | 说明                                         | 类型                                           | 默认值   |
| ----------- | -------------------------------------------- | ---------------------------------------------- | -------- |
| type        | 语义类型（旧版 error 已更名为 danger）       | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'` |
| title       | 标题（可被 title 插槽覆盖）                  | `string`                                       | —        |
| description | 描述文字（可被默认插槽覆盖）                 | `string`                                       | —        |
| closable    | 显示关闭按钮；点击后自隐藏并发出 close       | `boolean`                                      | `false`  |
| showIcon    | 显示类型图标（icon 插槽存在时恒显示图标区）  | `boolean`                                      | `false`  |
| icon        | 自定义图标数据对象（旧版字符串图标名的替代） | `FitIconData`                                  | 类型图标 |

## Events

| 事件  | 说明                       | 回调参数 |
| ----- | -------------------------- | -------- |
| close | 点击关闭按钮（随后自隐藏） | —        |

## Slots

| 插槽    | 说明                           |
| ------- | ------------------------------ |
| icon    | 完全替换状态图标区域           |
| title   | 覆盖标题（覆盖 `title` 属性）  |
| default | 覆盖描述（覆盖 `description`） |

## Exposes

无。关闭为组件内部状态（点击关闭后自隐藏），不提供双向绑定。

## CSS Variables

| 变量                                                                                      | 用途                                   |
| ----------------------------------------------------------------------------------------- | -------------------------------------- |
| `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info` | 四态状态色（边框 / 浅底 / 图标派生源） |
| `--fit-color-bg-surface`                                                                  | 浅底混入基色（状态色 12%）             |
| `--fit-color-text-primary` / `--fit-color-text-secondary`                                 | 标题 / 描述文字色，并参与图标前景收敛  |
| `--fit-space-4` / `--fit-space-8` / `--fit-space-12`                                      | 内边距与间距                           |
| `--fit-radius-md` / `--fit-border-width`                                                  | 圆角与边框                             |
| `--fit-icon-size-14` / `--fit-icon-size-16`                                               | 关闭按钮 / 状态图标尺寸                |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body`                   | 正文排版                               |
| `--fit-font-size-title` / `--fit-line-height-title`                                       | 带描述形态的标题排版                   |
| `--fit-duration-fast` / `--fit-focus-ring-width` / `--fit-focus-ring-offset`              | 关闭按钮过渡与焦点环                   |

## 无障碍

- 根节点 `role="alert"`：适用于页面内重要的静态提示。即时插入的轻量反馈请改用
  FitMessage（宿主队列渲染），避免对非即时内容滥用 alert 语义。
- 状态图标与关闭图标为装饰性 SVG（`aria-hidden="true"`），语义由真实文本承载；
  关闭按钮 `aria-label` 取语言字典（zh-CN「关闭提示」/ en-US `Close alert`）与 `:focus-visible` 焦点环。
- 浅底 12% + 图标前景向文字主色收敛 20%，保证明暗两套对比度。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 状态图标经内置 `FitIconData` 对象渲染（`packages/ui/src/alert/icons.ts`），
  与 icons 包数据逐字一致；插槽判定走 `useSlots()`，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/alert/alert.vue`
- 类型：`packages/ui/src/alert/types.ts`
- 样式：`packages/ui/src/alert/style/index.css`
- 示例：`packages/ui/src/alert/examples/`
