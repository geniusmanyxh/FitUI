# FitPagination 分页

分页用于将大量数据分片浏览。FitPagination 以 `nav` + `aria-label` 承载语义，页码与每页条数经
`v-model:currentPage` / `v-model:pageSize` 受控；支持滑窗页码折叠（无省略号，旧版契约）、
每页条数切换、跳页输入、整体禁用与单页隐藏，`layout` 数组按顺序组合各部件。

## 安装及导入

```ts
import { FitPagination } from '@geniusmanyxh/fit-ui/pagination'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitPagination } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/pagination/basic" title="基础用法" />

`total` 提供总条数，页数由 `total / pageSize` 向上取整；显式 `pageCount` 优先于推算
（旧版忽略此 prop，新版生效）。`v-model:current-page` 受控当前页；`background` 为页码
背景模式；`disabled` 整体禁用；`hideOnSinglePage` 单页时隐藏整个组件。

## 完整功能

<DemoFrame demo="core/pagination/full" title="sizes / jumper / total 与 layout 组合" />

`layout` 数组按给定顺序渲染 `total` / `sizes` / `prev` / `pager` / `next` / `jumper`
（旧版仅控制显隐、顺序固定，新版按数组顺序渲染）。`sizes` 切换每页条数发出
`size-change(currentPage, pageSize)`，不重置页码（旧版契约）；`jumper` 输入经
floor + 钳制 `[1, max(1, pageCount)]`、非法输入回退当前页后提交（Enter 经原生 change
触发，单次提交只发出一次 `current-change`，同页仍发出）。
页码超过 `pagerCount`（默认 7）时滑窗折叠，无省略号按钮。

## 实时 Props 调试

<DemoPanel
  demo="core/pagination/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'background', label: '背景模式', type: 'switch', default: false },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
  ]"
/>

## Props

| 属性             | 说明                                           | 类型                                                                | 默认值                                                  |
| ---------------- | ---------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| currentPage      | 当前页（`v-model:current-page`）               | `number`                                                            | `1`                                                     |
| pageSize         | 每页条数（`v-model:page-size`）                | `number`                                                            | `10`                                                    |
| total            | 总条数                                         | `number`                                                            | `0`                                                     |
| pageCount        | 总页数（显式提供时优先于 total/pageSize 推算） | `number`                                                            | —                                                       |
| pagerCount       | 页码按钮数量（滑窗折叠，无省略号）             | `number`                                                            | `7`                                                     |
| pageSizeOptions  | 每页条数选项                                   | `number[]`                                                          | `[10, 20, 30, 50, 100]`                                 |
| layout           | 布局组合（按数组顺序渲染）                     | `('prev' \| 'pager' \| 'next' \| 'jumper' \| 'sizes' \| 'total')[]` | `['prev', 'pager', 'next', 'jumper', 'sizes', 'total']` |
| prevText         | 上一页按钮文案（prev 插槽优先）                | `string`                                                            | `'<'`                                                   |
| nextText         | 下一页按钮文案（next 插槽优先）                | `string`                                                            | `'>'`                                                   |
| disabled         | 整体禁用                                       | `boolean`                                                           | `false`                                                 |
| hideOnSinglePage | 单页时隐藏                                     | `boolean`                                                           | `false`                                                 |
| size             | 尺寸档位                                       | `'sm' \| 'md' \| 'lg'`                                              | `'md'`                                                  |
| background       | 页码背景模式                                   | `boolean`                                                           | `false`                                                 |
| ariaLabel        | nav 无障碍名称                                 | `string`                                                            | —（语言字典：zh-CN `'分页'` / en-US `'Pagination'`）    |

## Events

| 事件               | 说明                                         | 回调参数                                  |
| ------------------ | -------------------------------------------- | ----------------------------------------- |
| update:currentPage | 当前页变化（v-model）                        | `(page: number)`                          |
| update:pageSize    | 每页条数变化（v-model）                      | `(size: number)`                          |
| current-change     | 当前页变化（prev/next/页码/jumper 均发出）   | `(page: number)`                          |
| prev-click         | 上一页点击                                   | `(page: number)`                          |
| next-click         | 下一页点击                                   | `(page: number)`                          |
| size-change        | 每页条数变化（携带变化时当前页，不重置页码） | `(currentPage: number, pageSize: number)` |

## Slots

| 插槽 | 说明                              |
| ---- | --------------------------------- |
| prev | 上一页按钮内容（优先于 prevText） |
| next | 下一页按钮内容（优先于 nextText） |

## Exposes

| 方法         | 说明                      |
| ------------ | ------------------------- |
| handlePrev() | 上一页（边界/禁用时忽略） |
| handleNext() | 下一页（边界/禁用时忽略） |

## CSS Variables

| 变量                                                 | 用途                             |
| ---------------------------------------------------- | -------------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`            | 按钮/输入高度（随尺寸档位）      |
| `--fit-color-primary` / `-hover`                     | 激活页码、悬停描边、背景模式填充 |
| `--fit-color-on-primary`                             | 背景模式激活页码文字             |
| `--fit-color-bg-surface` / `--fit-color-bg-page`     | 按钮背景 / 背景模式底色          |
| `--fit-color-border-control` / `--fit-border-width`  | 按钮与输入边框                   |
| `--fit-color-text-primary` / `-secondary`            | 页码 / 总数与辅助文字            |
| `--fit-radius-sm`                                    | 按钮与输入圆角                   |
| `--fit-space-4` / `-8`                               | 部件间距与内边距                 |
| `--fit-duration-fast`                                | 悬停过渡时长                     |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset` | 焦点环                           |

暗色模式由 `data-fit-theme="dark"` 驱动语义 token 自动切换，组件无独立暗色覆写。

## 无障碍

- 根节点 `<nav :aria-label="ariaLabel">`（缺省取语言字典：zh-CN「分页」/ en-US `Pagination`），
  页码为 `<ul>/<li>` 列表。
- 当前页按钮标注 `aria-current="page"`；页码按钮 `aria-label` 取语言字典
  （zh-CN「第 N 页」/ en-US `Page N`）。
- prev/next 为原生 button，可访问名称取语言字典（zh-CN「上一页」「下一页」/
  en-US `Previous page` / `Next page`），Tab 聚焦 + Enter/Space 触发；
  边界页与 `disabled` 走原生 disabled 属性。
- jumper 输入 `aria-label` 取语言字典（zh-CN「前往页码」/ en-US `Go to page`，number 输入，
  min/max 约束）；sizes 下拉 `aria-label` 取语言字典（zh-CN「每页条数」/ en-US `Items per page`）；
  `focus-visible` 显示焦点环。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 页码/条数经 `defineModel` 受控；事件 handler 先计算 next 局部变量再赋值再 emit，
  规避 Vapor 受控 model 赋值后同步读回旧值的问题。
- sizes 下拉以 `option :selected` 绑定当前值，避免 Vapor 下 select value 绑定差异。

## 源码链接

- 组件：`packages/ui/src/pagination/pagination.vue`
- 类型：`packages/ui/src/pagination/types.ts`
- 样式：`packages/ui/src/pagination/style/index.css`
- 示例：`packages/ui/src/pagination/examples/`
