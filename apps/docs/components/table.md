# FitTable 表格

表格用于展示结构化行列数据。FitTable 基于原生 `<table>` 语义，提供稳定 rowKey、单列排序、
当前行高亮、选择列（单选/多选 + 表头全选半选）、合并单元格、合计行、斑马纹/边框/尺寸、
固定高度滚动，以及空态（FitEmpty）与加载态（FitLoading）。数据按浅响应式消费，组件内部不做
整份数据的深层 reactive 转换（见「数据更新契约」）；分页切片由外层完成（见「与分页组合」）。

## 安装及导入

```ts
import { FitTable } from '@geniusmanyxh/fit-ui/table'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTable } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/table/basic" title="基础用法" />

`columns` 定义列（`key` 同时作为数据取值键），`data` 提供行数据。`rowKey` 指定行主键字段名；
缺省时按对象身份生成稳定键并在开发期告警一次（不再使用旧版 `'id'` 默认值与索引兜底，
属破坏性变更，建议始终显式传入）。`stripe` / `border` / `size` / `showHeader` 控制外观。

## 数据更新契约

FitTable 以浅响应式消费 `data`：内部状态使用 `shallowRef`，通过**替换数组引用**触发更新，
不做整份数据的深层 reactive 转换，事件载荷保留原始行/列引用。推荐业务写法：

```ts
import { shallowRef } from 'vue'

const rows = shallowRef<Order[]>([])

function updateOrder(updated: Order) {
  rows.value = rows.value.map((row) => (row.id === updated.id ? updated : row))
}

function addOrder(order: Order) {
  rows.value = [...rows.value, order]
}
```

- 支持：`rows.value = rows.value.map(...)`、`rows.value = [...rows.value, row]`、整体替换数组。
- 不支持：深层字段原地修改（如 `rows.value[0].name = '新值'`）与 `rows.value.push(row)`——
  它们不会触发浅响应式更新，不属于当前支持的数据刷新契约。
- 当前行与选中集合按稳定行键（`rowKey`）管理：同主键替换为新对象后高亮/选中保持，
  选中集合静默更新为最新行引用（不重复发出选择事件），后续事件载荷返回最新原始对象。
- 仅行内容刷新且主键集合不变时静默更新引用；业务切换查询条件时，由业务调用
  `clearSelection()` 明确重置选择范围。

## 当前行

- 非受控模式：开启 `highlightCurrentRow` 后，点击行或调用 `setCurrentRow(row)` 高亮当前行
  （`is-current`），`setCurrentRow(null)` 清除。
- 受控模式：传入 `currentRowKey`（配合 `rowKey`）后以受控主键为准，点击行与 `setCurrentRow()`
  不覆盖受控高亮；同主键替换行对象后保持高亮；数据暂时为空时不显示，主键再次出现后恢复；
  异步加载数据后自动定位。
- 未提供 `rowKey` 时回退为对象身份键（WeakMap）并在开发期告警一次：同一对象重排保持高亮，
  替换为新对象后不再匹配。

## 选择列

<DemoFrame demo="core/table/selection" title="单选 / 多选与表头全选" />

列定义 `type: 'selection'` 渲染选择列：多选时表头为全选 FitCheckbox（部分选中呈
indeterminate 半选）；`multiple: false` 为单选（选中替换，表头无全选框）。
`selectable(row, index)` 返回 false 的行禁用勾选且不参与全选，用户点击与命令式
`toggleRowSelection` 均不可新增该行。

选中集合按行键索引并保留原始行对象作为事件载荷：

- 连续两次选中同一行仅保留一条记录；连续两次取消同一行第二次不触发事件；集合未变化时不重复
  发出 `selection-change`、`select` 或 `select-all`。
- 同主键数据刷新时静默更新为最新行引用（不重复发事件），后续事件返回最新原始对象。
- 切换分页保留其他页选中记录；当前页全选合并当前页可选行；当前页取消全选仅移除当前页，
  保留其他页已选记录；`clearSelection()` 清空全部选择（含其他页）。
- 单选模式新选择替换旧选择。
- 业务切换查询条件时，由业务调用 `clearSelection()` 明确重置选择范围。

## 排序、合并单元格与合计行

<DemoFrame demo="core/table/advanced" title="排序 / span-method / summary / 空态" />

- 排序：列 `sortable: true` 时表头整格可点（旧版契约），格内另渲染排序按钮供键盘/读屏
  触发；点击按 升序 → 降序 → 取消 循环（单列排序，取消不发出 `sort` 事件，旧版契约）；
  `defaultSort` 提供初始状态；表头标注 `aria-sort`。
- 合并：`spanMethod({ row, column, rowIndex, columnIndex })` 返回 `[rowspan, colspan]`
  元组或 `{ rowspan, colspan }` 对象；返回 0 值的单元格整体隐藏。
- 合计：`showSummary` 渲染 tfoot 合计行；`summaryMethod` 返回按列索引取值的数组，
  首列缺省被 `sumText` 覆盖；`summary` 插槽可逐列自定义（含首列）。
- 空态：数据为空时渲染 FitEmpty，`emptyText` 定制文案，`empty` 插槽完全自定义。

## 与分页组合

<DemoFrame demo="core/table/composition" title="Table + Pagination 受控组合" />

FitTable 不内置分页数据源：外层以 `currentPage` / `pageSize` 计算切片传入 `data`，
FitPagination 经 `v-model:current-page` / `v-model:page-size` 受控。
旧版内置分页假设的用法属破坏性变更，迁移时把切片逻辑上移。
选择集合按 `rowKey` 跨页保留；切换查询条件时调用 `clearSelection()` 重置选择范围。

## 实时 Props 调试

<DemoPanel
  demo="core/table/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'stripe', label: '斑马纹', type: 'switch', default: false },
    { key: 'border', label: '边框', type: 'switch', default: false },
    { key: 'showHeader', label: '显示表头', type: 'switch', default: true },
  ]"
/>

## Props

| 属性                | 说明                                                                                    | 类型                                                               | 默认值                                                |
| ------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------- |
| data                | 行数据（浅响应式消费，替换数组引用触发更新）                                            | `FitTableRow[]`（`Record<string, unknown>[]`）                     | —                                                     |
| columns             | 列定义                                                                                  | `FitTableColumn[]`                                                 | —                                                     |
| rowKey              | 行主键字段名；当前行与选中集合按稳定行键管理；缺省按对象身份生成稳定键并开发期告警一次  | `string`                                                           | —                                                     |
| size                | 尺寸档位                                                                                | `'sm' \| 'md' \| 'lg'`                                             | `'md'`                                                |
| stripe              | 斑马纹（偶数行底色）                                                                    | `boolean`                                                          | `false`                                               |
| border              | 纵向边框（单元格分隔线 + 外框圆角）                                                     | `boolean`                                                          | `false`                                               |
| fit                 | 固定表格布局（`table-layout: fixed`，列宽严格按 width）                                 | `boolean`                                                          | `false`                                               |
| showHeader          | 是否显示表头                                                                            | `boolean`                                                          | `true`                                                |
| height              | 固定高度（number 归一 px）：表体滚动、表头 sticky                                       | `string \| number`                                                 | —                                                     |
| maxHeight           | 最大高度（number 归一 px）：超出滚动、表头 sticky                                       | `string \| number`                                                 | —                                                     |
| defaultSort         | 初始排序状态（变化时同步应用）                                                          | `{ prop: string; order: 'ascending' \| 'descending' }`             | —                                                     |
| emptyText           | 空数据文案                                                                              | `string`                                                           | —（语言字典：zh-CN `'暂无数据'` / en-US `'No data'`） |
| loading             | 加载态（FitLoading 覆盖容器）                                                           | `boolean`                                                          | `false`                                               |
| loadingText         | 加载文案                                                                                | `string`                                                           | —（缺省用 FitLoading 语言字典文案）                   |
| highlightCurrentRow | 点击行高亮当前行（`is-current`）；非受控模式配合 `setCurrentRow()`                      | `boolean`                                                          | `false`                                               |
| currentRowKey       | 受控当前行主键（配合 rowKey；以受控主键为准，同主键刷新保持、数据为空不显示、再现恢复） | `string \| number`                                                 | —                                                     |
| rowClassName        | 行附加类名                                                                              | `string \| (({ row, rowIndex }) => string)`                        | —                                                     |
| rowStyle            | 行内联样式                                                                              | `object \| (({ row, rowIndex }) => object)`                        | —                                                     |
| showSummary         | 显示合计行（仅有数据时渲染）                                                            | `boolean`                                                          | `false`                                               |
| sumText             | 合计行首列文案                                                                          | `string`                                                           | —（语言字典：zh-CN `'合计'` / en-US `'Total'`）       |
| summaryMethod       | 合计方法：返回按列索引取值的数组（首列被 sumText 覆盖）                                 | `({ columns, data }) => (string \| number)[]`                      | —                                                     |
| spanMethod          | 合并单元格：返回元组/对象；0 值单元格隐藏                                               | `({ row, column, rowIndex, columnIndex }) => FitTableSpan \| null` | —                                                     |

### FitTableColumn

| 属性                                        | 说明                                         | 类型                                         |
| ------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| key                                         | 列标识，同时作为数据取值键                   | `string`                                     |
| label                                       | 表头文案（header 插槽优先）                  | `string`                                     |
| width / minWidth                            | 列宽 / 最小列宽（number 归一 px）            | `string \| number`                           |
| align                                       | 单元格对齐                                   | `'left' \| 'center' \| 'right'`（默认 left） |
| sortable                                    | 可排序（asc → desc → 取消 循环）             | `boolean`                                    |
| className / headerClassName / cellClassName | 整列 / 表头 / 单元格附加类名                 | `string`                                     |
| type                                        | 功能列：`selection` 选择列 / `index` 序号列  | `'default' \| 'selection' \| 'index'`        |
| selectable                                  | 选择列：行是否可勾选                         | `(row, index) => boolean`                    |
| multiple                                    | 选择列：是否多选（false 为单选，表头无全选） | `boolean`（默认 `true`）                     |
| index                                       | 序号列：起始偏移或自定义序号函数             | `number \| ((index) => number)`              |

## Events

| 事件             | 说明                                                              | 回调参数                                       |
| ---------------- | ----------------------------------------------------------------- | ---------------------------------------------- |
| sort             | 排序变化（取消排序不发出，旧版契约）                              | `(prop: string, order: FitTableSortOrder)`     |
| selection-change | 选中集合变化（仅主键集合/顺序变化时发出；同主键刷新静默更新引用） | `(selection: FitTableRow[])`                   |
| select           | 单行勾选变化（集合未变化不重复发出；载荷为最新原始行引用）        | `(selection: FitTableRow[], row: FitTableRow)` |
| select-all       | 表头全选变化（当前页全选合并/取消仅影响当前页）                   | `(selection: FitTableRow[])`                   |
| row-click        | 行点击                                                            | `(row, index)`                                 |
| row-dblclick     | 行双击                                                            | `(row, index)`                                 |
| row-contextmenu  | 行右键菜单                                                        | `(row, column, event)`                         |
| header-click     | 表头点击                                                          | `(column, event)`                              |
| cell-click       | 单元格点击                                                        | `(row, column, value, event)`                  |

## Slots

| 插槽    | 说明                                                            | 作用域参数                  |
| ------- | --------------------------------------------------------------- | --------------------------- |
| header  | 表头内容（优先于 label）                                        | `{ column, index }`         |
| default | 数据单元格内容（含 index 列；旧版 `cell` 插槽改名，破坏性变更） | `{ row, column, index }`    |
| empty   | 空态内容（优先于 FitEmpty + emptyText）                         | 无                          |
| summary | 合计行单元格内容（逐列覆盖，含首列）                            | `{ column, columns, data }` |

## Exposes

| 方法                               | 说明                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------- |
| sort(prop, order)                  | 设置单列排序（命令式入口，不重复 emit sort）                               |
| clearSort()                        | 清除排序                                                                   |
| toggleRowSelection(row, selected?) | 切换行选中（缺省取反；行不在当前数据中忽略；禁用行不可新增；重复调用幂等） |
| clearSelection()                   | 清空全部选中（含其他页）                                                   |
| toggleAllSelection()               | 切换当前页全选（全选合并当前页可选行；取消仅移除当前页，保留其他页）       |
| setCurrentRow(row \| null)         | 设置当前行（null 清除；受控 currentRowKey 生效时以受控主键为准）           |

## CSS Variables

| 变量                                                 | 用途                            |
| ---------------------------------------------------- | ------------------------------- |
| `--fit-color-text-primary` / `-secondary`            | 单元格 / 表头文字               |
| `--fit-color-bg-surface` / `--fit-color-bg-page`     | 表体背景 / 表头·斑马纹·悬停底色 |
| `--fit-color-border` / `--fit-border-width`          | 行分隔线与边框                  |
| `--fit-color-primary`                                | 排序激活箭头、焦点环            |
| `--fit-space-4` ~ `--fit-space-24`                   | 单元格内边距（随尺寸档位）      |
| `--fit-font-size-body` / `-aux` 及对应 line-height   | 正文字号（sm 档用 aux）         |
| `--fit-radius-md`                                    | 边框模式外框圆角                |
| `--fit-icon-size-14`                                 | 排序箭头尺寸                    |
| `--fit-duration-fast`                                | 行悬停过渡时长                  |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset` | 排序按钮焦点环                  |

暗色模式由 `data-fit-theme="dark"` 驱动语义 token 自动切换，组件无独立暗色覆写。

## 无障碍

- 原生 `<table>` / `<thead>` / `<tbody>` / `<tfoot>` 语义，表头 `<th scope="col">`。
- 可排序列表头标注 `aria-sort="ascending" | "descending" | "none"`；排序触发器为原生
  button，`aria-label` 取语言字典（zh-CN「按{列名}排序」/ en-US `Sort by {列名}`），
  Tab 聚焦 + Enter/Space 触发，`focus-visible` 焦点环。
- 选择列复用 FitCheckbox 原生语义；表头全选与行勾选分别带 sr-only 标签（语言字典：
  zh-CN「全选」「选择第 N 行」/ en-US `Select all` / `Select row N`），半选态 `aria-checked="mixed"`。
- 排序箭头装饰 `aria-hidden`；空态由 FitEmpty 承载文案。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 浅响应式纪律：内部状态一律 `shallowRef`，`data` / `columns` 经 `toRaw` 剥代理消费，
  事件载荷为原始行/列引用；排序仅复制数组排序，不改动源数据。数据刷新须替换数组引用，
  深层字段原地修改与 `push()` 不属于支持的数据刷新契约（见「数据更新契约」）。
- 稳定 rowKey：当前行与选中集合按稳定行键管理；缺省时以 WeakMap 按对象身份分配键
  （同对象重排不销毁重建行），开发期告警一次提示显式传入 `rowKey`。

## 源码链接

- 组件：`packages/ui/src/table/table.vue`、`row-key.ts`
- 类型：`packages/ui/src/table/types.ts`
- 样式：`packages/ui/src/table/style/index.css`
- 示例：`packages/ui/src/table/examples/`
