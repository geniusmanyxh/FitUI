# FitResult 结果反馈

结果页用于操作后的整页 / 区块级反馈。FitResult 提供 success / warning / danger / info
四种状态图标，支持标题、副标题、操作区与补充内容插槽；状态色走语义 tokens，明暗主题自动适配。

自旧版迁移的破坏性变更：`status="error"` 更名为 `danger`；`404` / `500` 状态移除；
`icon` 属性由字符串图标名改为 `FitIconData` 图标数据对象。

## 安装及导入

```ts
import { FitResult } from '@geniusmanyxh/fit-ui/result'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitResult } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/result/basic" title="四种状态" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitResult } from '@geniusmanyxh/fit-ui/result'
</script>

<template>
  <FitResult status="success" title="操作成功" sub-title="预计两小时内到账" />
  <FitResult status="danger" title="提交失败" sub-title="请核对信息后重新提交。" />
</template>
```

## 操作区与补充内容

<DemoFrame demo="core/result/actions" title="extra 插槽 / 默认插槽 / 自定义图标" />

`extra` 插槽放置「返回 / 重试」等操作；默认插槽渲染浅底补充内容区（如错误明细）；
`icon` 属性传入 `FitIconData` 对象可替换状态图标，`icon` 插槽可完全自定义。

## 实时 Props 调试

<DemoPanel
  demo="core/result/basic"
  :controls="[
    { key: 'status', label: '状态', type: 'select', default: 'success', options: [
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' },
      { label: 'danger', value: 'danger' }, { label: 'info', value: 'info' }] },
    { key: 'title', label: '标题', type: 'text', default: '操作成功' },
    { key: 'subTitle', label: '副标题', type: 'text', default: '预计两小时内到账' },
  ]"
/>

## Props

| 属性     | 说明                                   | 类型                                           | 默认值   |
| -------- | -------------------------------------- | ---------------------------------------------- | -------- |
| status   | 结果状态（旧版 error 已更名为 danger） | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'` |
| title    | 标题（可被 title 插槽覆盖）            | `string`                                       | —        |
| subTitle | 副标题（可被 subTitle 插槽覆盖）       | `string`                                       | —        |
| icon     | 自定义状态图标数据对象                 | `FitIconData`                                  | —        |

## Events

| 事件  | 说明           | 回调参数              |
| ----- | -------------- | --------------------- |
| click | 点击组件根节点 | `(event: MouseEvent)` |

## Slots

| 插槽     | 说明                               |
| -------- | ---------------------------------- |
| icon     | 完全替换状态图标区域               |
| title    | 覆盖标题（覆盖 `title` 属性）      |
| subTitle | 覆盖副标题（覆盖 `subTitle` 属性） |
| extra    | 操作区（按钮等）                   |
| default  | 浅底补充内容区（错误明细等）       |

## Exposes

无。

## CSS Variables

| 变量                                                                                                           | 用途                                    |
| -------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info`                      | 四态状态色                              |
| `--fit-color-text-primary` / `--fit-color-text-secondary`                                                      | 标题 / 副标题文字色，并参与图标前景收敛 |
| `--fit-color-bg-page`                                                                                          | 补充内容区浅底                          |
| `--fit-space-8` / `--fit-space-16` / `--fit-space-20` / `--fit-space-24` / `--fit-space-32` / `--fit-space-48` | 间距与图标尺寸                          |
| `--fit-radius-md`                                                                                              | 补充内容区圆角                          |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body`                                        | 正文排版                                |
| `--fit-font-size-title` / `--fit-line-height-title`                                                            | 标题排版                                |

## 无障碍

- 状态图标为装饰性 SVG（`aria-hidden="true"`），语义由标题 / 副标题真实文本承载。
- 图标浅底 12% + 前景向文字主色收敛 20%，保证明暗两套对比度。
- 操作区按钮的可聚焦性与可访问名称由使用方传入的组件保证。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 状态图标经内置 `FitIconData` 对象渲染（`packages/ui/src/result/icons.ts`），
  与 icons 包数据逐字一致；插槽判定走 `useSlots()`，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/result/result.vue`
- 类型：`packages/ui/src/result/types.ts`
- 样式：`packages/ui/src/result/style/index.css`
- 示例：`packages/ui/src/result/examples/`
