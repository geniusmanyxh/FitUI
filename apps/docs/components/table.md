# FitTable 表格

表格用于展示结构化行列数据。FitTable 基于原生 `<table>` 语义，提供稳定 rowKey、单列排序、
当前行高亮、选择列（单选/多选 + 表头全选半选）、合并单元格、合计行、斑马纹/边框/尺寸、
固定高度滚动，以及空态（FitEmpty）与加载态（FitLoading）。Beta.2 以兼容扩展方式新增远程排序、
受控选择、固定列、列宽调整、泛型类型、树形数据、虚拟滚动、行展开与列配置能力，新增高级能力
默认关闭，既有用法保持不变。数据按浅响应式消费，组件内部不做整份数据的深层 reactive 转换
（见「数据更新契约」）；分页切片由外层完成（见「与分页组合」）。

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

## 受控选择

<DemoFrame demo="core/table/controlled-selection" title="受控 selectedRowKeys 与跨页勾选" />

传入 `selectedRowKeys`（配合 `v-model:selectedRowKeys` / `update:selectedRowKeys`）后进入受控模式：
勾选状态以外部键集合为准，组件内部操作发出 `update:selectedRowKeys` 并同步
`selection-change` / `select` / `select-all`；不在当前页的键保持选中，数据回到当前页时恢复勾选。
非受控模式（不传 `selectedRowKeys`）保持既有内部维护行为，同时也会发出
`update:selectedRowKeys` 便于 `v-model` 从 `undefined` 起步。

## 排序、合并单元格与合计行

<DemoFrame demo="core/table/advanced" title="排序 / span-method / summary / 空态" />

- 排序：列 `sortable: true` 时表头整格可点（旧版契约），格内另渲染排序按钮供键盘/读屏
  触发；点击按 升序 → 降序 → 取消 循环（单列排序，取消不发出 `sort` 事件，旧版契约）；
  `defaultSort` 提供初始状态；表头标注 `aria-sort`。
- 排序状态事件：`sort-change` 在本地/远程排序的状态变化时发出，载荷为
  `{ prop, order }` 或取消时的 `null`；`sort()` / `clearSort()` 触发的状态变化同样发出。
- 合并：`spanMethod({ row, column, rowIndex, columnIndex })` 返回 `[rowspan, colspan]`
  元组或 `{ rowspan, colspan }` 对象；返回 0 值的单元格整体隐藏。
- 合计：`showSummary` 渲染 tfoot 合计行；`summaryMethod` 返回按列索引取值的数组，
  首列缺省被 `sumText` 覆盖；`summary` 插槽可逐列自定义（含首列）。
- 空态：数据为空时渲染 FitEmpty，`emptyText` 定制文案，`empty` 插槽完全自定义。

## 远程排序

<DemoFrame demo="core/table/remote-sort" title="remoteSort 与 sort-change" />

开启 `remoteSort` 后，表头仍按 升序 → 降序 → 取消 循环并更新 `aria-sort`，但组件不对当前页
数据本地重排，仅通过 `sort-change` 通知业务；业务按载荷请求服务端并替换 `data` 引用。
`sort` 事件保持旧版行为（取消排序不发出），`sort-change` 在取消时传递 `null`。
分页继续由 `FitPagination` 组合完成。

## 固定列

<DemoFrame demo="core/table/fixed-columns" title="左固定 / 右固定与横向滚动" />

列定义 `fixed: 'left' | 'right'` 启用固定列：表头与表体单元格使用 sticky 定位，偏移量按列宽
（调整后宽度 / 实测宽度 / 声明宽度）累加计算；表头与表体对齐，可与选择列、序号列组合。
固定列边缘渲染分隔阴影，明暗主题由语义 token 自动切换；横向滚动由根容器 `overflow: auto` 承担。

## 列宽调整

<DemoFrame demo="core/table/column-resize" title="resizable 拖动与键盘调整" />

列定义 `resizable: true` 时，表头右缘渲染拖动手柄（`role="separator"` +
`aria-orientation="vertical"` + 本地化 `aria-label` + `aria-valuenow` / `aria-valuemin`）。
指针拖动实时更新列宽；键盘聚焦手柄后 `ArrowLeft` / `ArrowRight` 每次调整 10px。
最小宽度取列 `minWidth`（缺省下限 48px）；每次宽度变化发出 `column-resize` 事件
（`{ key, width }`）。

## 树形数据

<DemoFrame demo="core/table/tree" title="树形展开、缩进与懒加载" />

`tree` 配置 `{ childrenKey?, hasChildrenKey?, lazy?, load? }`（默认 `children` / `hasChildren`）。
树形列取首个普通数据列，子节点按层级缩进；展开/收起按钮带 `aria-expanded`，懒加载期间带
`aria-busy` 与行内加载态。`expandedRowKeys` 受控（`v-model:expandedRowKeys` /
`update:expandedRowKeys`）或 `defaultExpandedRowKeys` 非受控；展开变化发出 `expand-change`
（`expandedRowKeys, row, expanded`）。选择与行点击作用于当前可见行；本地排序时各层级分别排序，
`remoteSort` 开启时不做本地排序。懒加载 Promise 在组件卸载后丢弃结果。

## 虚拟滚动

<DemoFrame demo="core/table/virtual" title="virtual 固定行高与可视区渲染" />

开启 `virtual` 并设置 `rowHeight`（默认 44px）与 `height` / `maxHeight` 滚动容器后，仅渲染
可视区 + 上下 overscan 行，并以 spacer 行撑起滚动高度；表格标注 `aria-rowcount`，行标注
`aria-rowindex`。根容器可聚焦，支持 `ArrowUp` / `ArrowDown` / `PageUp` / `PageDown` /
`Home` / `End` 键盘滚动。选择、固定列、排序在虚拟模式下保持正确。

- 缺少 `height` / `maxHeight`、使用 `spanMethod` 合并单元格或存在不定高展开行时，开发期告警
  一次并回退普通渲染。
- `rowHeight` 非正数时开发期告警并回退默认 44px。
- 首版要求固定行高；10000 行虚拟 vs 普通渲染耗时与 DOM 节点数对比见 C12 报告。

## 行展开

<DemoFrame demo="core/table/expand" title="expand 列、#expand 插槽与 rowExpandable" />

列定义 `type: 'expand'` 渲染展开按钮；`expandedRowKeys` 受控或 `defaultExpandedRowKeys` 非受控，
与树形共用展开键集合；`expand-change` 载荷为 `(expandedRowKeys, row, expanded)`。
`#expand` 插槽（作用域 `{ row, index }`）渲染跨全部列的详情行；`rowExpandable(row)` 返回 false
的行禁用展开按钮且不参与展开。展开行不定高时虚拟滚动回退普通渲染并告警。

## 列配置

<DemoFrame demo="core/table/column-config" title="显示隐藏、顺序调整与 localStorage 持久化" />

列定义 `hidden: true` 默认隐藏；expose `setColumnVisible(key, visible)` 动态切换显示/隐藏
（与 `hidden` 叠加，动态设置优先），`setColumnOrder(keys)` 按给定 key 顺序排列，未列出的列按
原顺序追加到末尾，未知 key 忽略。示例展示勾选显隐、顺序切换与 `localStorage` 持久化（仅在浏览器
环境读写并捕获存储异常）。

## 泛型类型

`FitTableColumn<Row>`、`FitTableProps<Row>`、`FitTableEmits<Row>`、`FitTableExpose<Row>` 与
`FitTableTreeConfig<Row>` 支持行类型关联，默认 `Row = FitTableRow` 保持向后兼容；列 `key` 约束为
`keyof Row & string`，回调（`rowClassName` / `rowStyle` / `spanMethod` / `selectable` /
`summaryMethod` / `rowExpandable` / `tree.load`）与事件载荷使用 `Row`。

```ts
import type {
  FitTableColumn,
  FitTableProps,
  FitTableRow,
  FitTableTreeConfig,
} from '@geniusmanyxh/fit-ui'

interface OrderRow {
  id: number
  customer: string
  amount: number
}

const columns: FitTableColumn<OrderRow>[] = [
  { key: 'customer', label: '客户', sortable: true },
  { key: 'amount', label: '金额', align: 'right' },
]
const props: FitTableProps<OrderRow> = { data: [], columns, rowKey: 'id' }
const tree: FitTableTreeConfig<OrderRow> = {
  load: (row) => [{ ...row, id: row.id + 1 }],
}
const defaultColumns: FitTableColumn[] = [{ key: 'anything' }]
const defaultRow: FitTableRow = { anything: true }
```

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

| 属性                   | 说明                                                                                    | 类型                                                               | 默认值                                                |
| ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------- |
| data                   | 行数据（浅响应式消费，替换数组引用触发更新）                                            | `Row[]`（默认 `FitTableRow[]`，即 `Record<string, unknown>[]`）    | —                                                     |
| columns                | 列定义                                                                                  | `FitTableColumn<Row>[]`                                            | —                                                     |
| rowKey                 | 行主键字段名；当前行与选中集合按稳定行键管理；缺省按对象身份生成稳定键并开发期告警一次  | `string`                                                           | —                                                     |
| size                   | 尺寸档位                                                                                | `'sm' \| 'md' \| 'lg'`                                             | `'md'`                                                |
| stripe                 | 斑马纹（偶数行底色）                                                                    | `boolean`                                                          | `false`                                               |
| border                 | 纵向边框（单元格分隔线 + 外框圆角）                                                     | `boolean`                                                          | `false`                                               |
| fit                    | 固定表格布局（`table-layout: fixed`，列宽严格按 width）                                 | `boolean`                                                          | `false`                                               |
| showHeader             | 是否显示表头                                                                            | `boolean`                                                          | `true`                                                |
| height                 | 固定高度（number 归一 px）：表体滚动、表头 sticky                                       | `string \| number`                                                 | —                                                     |
| maxHeight              | 最大高度（number 归一 px）：超出滚动、表头 sticky                                       | `string \| number`                                                 | —                                                     |
| defaultSort            | 初始排序状态（变化时同步应用；初始挂载不触发 sort-change，后续变化触发）                | `{ prop: string; order: 'ascending' \| 'descending' }`             | —                                                     |
| emptyText              | 空数据文案                                                                              | `string`                                                           | —（语言字典：zh-CN `'暂无数据'` / en-US `'No data'`） |
| loading                | 加载态（FitLoading 覆盖容器）                                                           | `boolean`                                                          | `false`                                               |
| loadingText            | 加载文案                                                                                | `string`                                                           | —（缺省用 FitLoading 语言字典文案）                   |
| highlightCurrentRow    | 点击行高亮当前行（`is-current`）；非受控模式配合 `setCurrentRow()`                      | `boolean`                                                          | `false`                                               |
| currentRowKey          | 受控当前行主键（配合 rowKey；以受控主键为准，同主键刷新保持、数据为空不显示、再现恢复） | `string \| number`                                                 | —                                                     |
| rowClassName           | 行附加类名                                                                              | `string \| (({ row, rowIndex }) => string)`                        | —                                                     |
| rowStyle               | 行内联样式                                                                              | `object \| (({ row, rowIndex }) => object)`                        | —                                                     |
| showSummary            | 显示合计行（仅有数据时渲染）                                                            | `boolean`                                                          | `false`                                               |
| sumText                | 合计行首列文案                                                                          | `string`                                                           | —（语言字典：zh-CN `'合计'` / en-US `'Total'`）       |
| summaryMethod          | 合计方法：返回按列索引取值的数组（首列被 sumText 覆盖）                                 | `({ columns, data }) => (string \| number)[]`                      | —                                                     |
| spanMethod             | 合并单元格：返回元组/对象；0 值单元格隐藏                                               | `({ row, column, rowIndex, columnIndex }) => FitTableSpan \| null` | —                                                     |
| remoteSort             | 远程排序：开启时仅通知业务，不对当前页数据本地重排                                      | `boolean`                                                          | `false`                                               |
| selectedRowKeys        | 受控选中行键集合（配合 `v-model:selectedRowKeys` / `update:selectedRowKeys`）           | `(string \| number)[]`                                             | —                                                     |
| expandedRowKeys        | 受控展开行键集合（树形与行展开共用；配合 `v-model:expandedRowKeys`）                    | `(string \| number)[]`                                             | —                                                     |
| defaultExpandedRowKeys | 非受控展开行键初始值（树形与行展开共用）                                                | `(string \| number)[]`                                             | —                                                     |
| tree                   | 树形数据配置（childrenKey / hasChildrenKey / lazy / load）                              | `FitTableTreeConfig<Row>`                                          | —                                                     |
| rowExpandable          | 行展开列：行是否可展开（缺省全部可展开）                                                | `(row: Row) => boolean`                                            | —                                                     |
| virtual                | 虚拟滚动：仅渲染可视区 + overscan，需固定行高与 height/maxHeight 滚动容器               | `boolean`                                                          | `false`                                               |
| rowHeight              | 虚拟滚动固定行高（px）                                                                  | `number`                                                           | `44`                                                  |

### FitTableColumn

| 属性                                        | 说明                                         | 类型                                              |
| ------------------------------------------- | -------------------------------------------- | ------------------------------------------------- |
| key                                         | 列标识，同时作为数据取值键                   | `keyof Row & string`                              |
| label                                       | 表头文案（header 插槽优先）                  | `string`                                          |
| width / minWidth                            | 列宽 / 最小列宽（number 归一 px）            | `string \| number`                                |
| align                                       | 单元格对齐                                   | `'left' \| 'center' \| 'right'`（默认 left）      |
| sortable                                    | 可排序（asc → desc → 取消 循环）             | `boolean`                                         |
| className / headerClassName / cellClassName | 整列 / 表头 / 单元格附加类名                 | `string`                                          |
| type                                        | 功能列：`selection` / `index` / `expand`     | `'default' \| 'selection' \| 'index' \| 'expand'` |
| selectable                                  | 选择列：行是否可勾选                         | `(row: Row, index: number) => boolean`            |
| multiple                                    | 选择列：是否多选（false 为单选，表头无全选） | `boolean`（默认 `true`）                          |
| index                                       | 序号列：起始偏移或自定义序号函数             | `number \| ((index: number) => number)`           |
| fixed                                       | 固定列：左固定 / 右固定                      | `'left' \| 'right'`                               |
| resizable                                   | 是否可拖动调整列宽（表头右缘渲染拖动手柄）   | `boolean`                                         |
| hidden                                      | 是否隐藏该列（可通过 expose 动态切换）       | `boolean`                                         |

## Events

| 事件                   | 说明                                                                      | 回调参数                                                                     |
| ---------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| sort                   | 排序变化（取消排序不发出，旧版契约）                                      | `(prop: string, order: FitTableSortOrder)`                                   |
| sort-change            | 排序状态变化（本地/远程均发出；取消传 null；sort()/clearSort() 同样触发） | `(state: FitTableSortState \| null)`                                         |
| selection-change       | 选中集合变化（仅主键集合/顺序变化时发出；同主键刷新静默更新引用）         | `(selection: Row[])`                                                         |
| select                 | 单行勾选变化（集合未变化不重复发出；载荷为最新原始行引用）                | `(selection: Row[], row: Row)`                                               |
| select-all             | 表头全选变化（当前页全选合并/取消仅影响当前页）                           | `(selection: Row[])`                                                         |
| update:selectedRowKeys | 受控选中键集合更新（v-model:selectedRowKeys）                             | `(keys: (string \| number)[])`                                               |
| expand-change          | 展开行键集合变化（树形与行展开共用）                                      | `(expandedRowKeys: (string \| number)[], row: Row, expanded: boolean)`       |
| update:expandedRowKeys | 受控展开键集合更新（v-model:expandedRowKeys）                             | `(keys: (string \| number)[])`                                               |
| column-resize          | 列宽调整（拖动或键盘调整时发出，载荷含列 key 与宽度 px）                  | `(payload: FitTableColumnResizePayload)`                                     |
| row-click              | 行点击                                                                    | `(row: Row, index: number)`                                                  |
| row-dblclick           | 行双击                                                                    | `(row: Row, index: number)`                                                  |
| row-contextmenu        | 行右键菜单                                                                | `(row: Row, column: FitTableColumn<Row>, event: MouseEvent)`                 |
| header-click           | 表头点击                                                                  | `(column: FitTableColumn<Row>, event: MouseEvent)`                           |
| cell-click             | 单元格点击                                                                | `(row: Row, column: FitTableColumn<Row>, value: unknown, event: MouseEvent)` |

## Slots

| 插槽    | 说明                                                            | 作用域参数                  |
| ------- | --------------------------------------------------------------- | --------------------------- |
| header  | 表头内容（优先于 label）                                        | `{ column, index }`         |
| default | 数据单元格内容（含 index 列；旧版 `cell` 插槽改名，破坏性变更） | `{ row, column, index }`    |
| empty   | 空态内容（优先于 FitEmpty + emptyText）                         | 无                          |
| summary | 合计行单元格内容（逐列覆盖，含首列）                            | `{ column, columns, data }` |
| expand  | 行展开详情内容（跨全部列）                                      | `{ row, index }`            |

## Exposes

| 方法                               | 说明                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------- |
| sort(prop, order)                  | 设置单列排序（命令式入口，不重复 emit sort；状态变化时发出 sort-change）   |
| clearSort()                        | 清除排序（状态变化时发出 sort-change(null)）                               |
| toggleRowSelection(row, selected?) | 切换行选中（缺省取反；行不在当前数据中忽略；禁用行不可新增；重复调用幂等） |
| clearSelection()                   | 清空全部选中（含其他页）                                                   |
| toggleAllSelection()               | 切换当前页全选（全选合并当前页可选行；取消仅移除当前页，保留其他页）       |
| setCurrentRow(row \| null)         | 设置当前行（null 清除；受控 currentRowKey 生效时以受控主键为准）           |
| setColumnVisible(key, visible)     | 设置列显示/隐藏（列 key 不存在时忽略；与 hidden 属性叠加，动态设置优先）   |
| setColumnOrder(keys)               | 设置列顺序（按 keys 排序，未列出的列按原顺序追加到末尾；未知 key 忽略）    |

## CSS Variables

| 变量                                                          | 用途                                    |
| ------------------------------------------------------------- | --------------------------------------- |
| `--fit-color-text-primary` / `-secondary`                     | 单元格 / 表头文字                       |
| `--fit-color-bg-surface` / `--fit-color-bg-page`              | 表体背景 / 表头·斑马纹·悬停底色         |
| `--fit-color-border` / `--fit-border-width`                   | 行分隔线与边框                          |
| `--fit-color-primary` / `--fit-color-primary-active`          | 排序激活箭头、焦点环、手柄激活          |
| `--fit-space-4` ~ `--fit-space-24`                            | 单元格内边距（随尺寸档位）              |
| `--fit-font-size-body` / `-aux` 及对应 line-height            | 正文字号（sm 档用 aux）                 |
| `--fit-radius-md` / `--fit-radius-sm` / `--fit-radius-circle` | 边框模式外框 / 手柄与按钮 / 加载圆环    |
| `--fit-icon-size-14` / `--fit-icon-size-20`                   | 排序箭头与树形图标 / 树形与展开触发按钮 |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard`   | 行悬停、手柄、树形/展开图标过渡         |
| `--fit-motion-duration-spin` / `--fit-motion-ease-linear`     | 树形懒加载旋转动画                      |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`          | 排序按钮、手柄、树形/展开按钮焦点环     |
| `--fit-opacity-disabled`                                      | 禁用展开/树形按钮透明度                 |

暗色模式由 `data-fit-theme="dark"` 驱动语义 token 自动切换，组件无独立暗色覆写。

## 无障碍

- 原生 `<table>` / `<thead>` / `<tbody>` / `<tfoot>` 语义，表头 `<th scope="col">`。
- 可排序列表头标注 `aria-sort="ascending" | "descending" | "none"`；排序触发器为原生
  button，`aria-label` 取语言字典（zh-CN「按{列名}排序」/ en-US `Sort by {列名}`），
  Tab 聚焦 + Enter/Space 触发，`focus-visible` 焦点环。
- 选择列复用 FitCheckbox 原生语义；表头全选与行勾选分别带 sr-only 标签（语言字典：
  zh-CN「全选」「选择第 N 行」/ en-US `Select all` / `Select row N`），半选态 `aria-checked="mixed"`。
- 列宽调整手柄为 `role="separator"`、`aria-orientation="vertical"`，本地化 `aria-label`
  （zh-CN「调整{列名}列宽」/ en-US `Resize {列名} column`）、`aria-valuenow` 与 `aria-valuemin`；
  Tab 聚焦后 `ArrowLeft` / `ArrowRight` 调整，`focus-visible` 焦点环。
- 树形与行展开按钮为原生 button，带 `aria-expanded` 与本地化 `aria-label`
  （zh-CN「展开第 N 行」「收起第 N 行」/ en-US `Expand row N` / `Collapse row N`）；
  懒加载期间树形按钮带 `aria-busy="true"` 与行内 spinner；`rowExpandable` 为 false 时按钮 disabled。
- 虚拟滚动根容器 `tabindex="0"`，支持方向键 / PageUp / PageDown / Home / End 滚动；
  表格标注 `aria-rowcount`，行标注 `aria-rowindex`，spacer 行 `aria-hidden="true"`。
- 排序箭头、树形/展开图标与固定列分隔阴影为装饰，不参与读屏；空态由 FitEmpty 承载文案。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 浅响应式纪律：内部状态一律 `shallowRef`，`data` / `columns` 经 `toRaw` 剥代理消费，
  事件载荷为原始行/列引用；排序仅复制数组排序，不改动源数据。数据刷新须替换数组引用，
  深层字段原地修改与 `push()` 不属于支持的数据刷新契约（见「数据更新契约」）。
- 稳定 rowKey：当前行与选中集合按稳定行键管理；缺省时以 WeakMap 按对象身份分配键
  （同对象重排不销毁重建行），开发期告警一次提示显式传入 `rowKey`。
- 泛型类型仅存在于编译期，运行时仍按浅响应式消费；默认 `Row = FitTableRow` 保持兼容。
- 虚拟滚动要求固定行高；缺少滚动容器、使用 `spanMethod` 或存在不定高展开行时回退普通渲染
  并在开发期告警一次；`rowHeight` 非正数回退 44px 并告警。
- 树形懒加载 Promise 在组件卸载后丢弃结果；定时器、指针监听与 ResizeObserver 均在卸载时清理。
- 列配置持久化示例仅在浏览器环境读写 `localStorage`，并捕获存储异常；SSR/构建期不访问。

## 源码链接

- 组件：`packages/ui/src/table/table.vue`、`row-key.ts`
- 类型：`packages/ui/src/table/types.ts`
- 样式：`packages/ui/src/table/style/index.css`
- 示例：`packages/ui/src/table/examples/`
