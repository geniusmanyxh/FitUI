import type { FitSize } from '@fit-internal/theme'

/** 表格行数据：任意键值对象（浅响应式纪律，组件不做深层转换）。 */
export type FitTableRow = Record<string, unknown>

/** 单元格对齐方式。 */
export type FitTableAlign = 'left' | 'center' | 'right'

/** 排序方向（沿用旧版契约词汇）。 */
export type FitTableSortOrder = 'ascending' | 'descending'

/** 单列排序状态。 */
export interface FitTableSortState {
  /** 排序列 key。 */
  prop: string
  /** 排序方向。 */
  order: FitTableSortOrder
}

/** spanMethod 返回值：元组 [rowspan, colspan] 或对象（旧版契约）。 */
export type FitTableSpan = [number, number] | { rowspan: number; colspan: number }

/** 列定义。 */
export interface FitTableColumn {
  /** 列标识，同时作为数据取值键。 */
  key: string
  /** 表头文案（header 插槽优先）。 */
  label?: string
  /** 列宽（number 归一为 px）。 */
  width?: string | number
  /** 最小列宽（number 归一为 px）。 */
  minWidth?: string | number
  /** 单元格对齐，默认 left。 */
  align?: FitTableAlign
  /** 可排序：表头渲染排序按钮，asc → desc → 取消 循环（旧版单列排序契约）。 */
  sortable?: boolean
  /** 整列（th + td）附加类名。 */
  className?: string
  /** 表头单元格附加类名。 */
  headerClassName?: string
  /** 数据单元格附加类名。 */
  cellClassName?: string
  /** 功能列：selection 选择列 / index 序号列，默认普通数据列。 */
  type?: 'default' | 'selection' | 'index'
  /** 选择列：行是否可勾选（不可勾选行禁用且不参与全选）。 */
  selectable?: (row: FitTableRow, index: number) => boolean
  /** 选择列：是否多选，默认 true；false 为单选（选中替换，表头无全选）。 */
  multiple?: boolean
  /** 序号列：起始偏移（number）或自定义序号函数，默认 index + 1。 */
  index?: number | ((index: number) => number)
}

/** FitTable 属性。 */
export interface FitTableProps {
  /**
   * 行数据（浅响应式消费，组件内部不做深层 reactive 转换）。
   * 数据刷新须替换数组引用（如 `rows.value = rows.value.map(...)` / `[...rows.value, row]`）；
   * 深层字段原地修改与 `push()` 不属于支持的数据刷新契约。
   */
  data?: FitTableRow[]
  /** 列定义。 */
  columns?: FitTableColumn[]
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 斑马纹（偶数行底色）。 */
  stripe?: boolean
  /** 纵向边框（单元格分隔线）。 */
  border?: boolean
  /** 固定表格布局（table-layout: fixed，列宽严格按 width 分配）。 */
  fit?: boolean
  /** 是否显示表头，默认 true。 */
  showHeader?: boolean
  /** 固定高度（number 归一为 px）：表体滚动、表头 sticky。 */
  height?: string | number
  /** 最大高度（number 归一为 px）：超出滚动、表头 sticky。 */
  maxHeight?: string | number
  /**
   * 行主键字段名。当前行与选中集合均按稳定行键管理：同主键替换行对象后保持高亮/选中，
   * 选中集合静默更新为最新行引用。缺省时按对象身份（WeakMap）生成稳定键并在开发期告警一次；
   * 不再使用旧版 'id' 默认值与索引兜底（破坏性变更，见迁移报告）。
   */
  rowKey?: string
  /** 初始排序状态（变化时同步应用）。 */
  defaultSort?: FitTableSortState
  /** 空数据文案，默认语言字典（zh-CN：「暂无数据」/ en-US：No data）。 */
  emptyText?: string
  /** 加载态：FitLoading 覆盖容器形态。 */
  loading?: boolean
  /** 加载文案；缺省时加载指示器使用语言字典 aria-label。 */
  loadingText?: string
  /** 点击行高亮当前行（is-current）；非受控模式配合点击行与 setCurrentRow()。 */
  highlightCurrentRow?: boolean
  /**
   * 受控当前行主键（配合 rowKey）。设置后以受控主键为准（点击行与 setCurrentRow 不覆盖）；
   * 同主键替换对象保持高亮，数据为空不显示、主键再次出现恢复，支持异步加载后定位。
   */
  currentRowKey?: string | number
  /** 行附加类名：字符串或 ({ row, rowIndex }) => 类名。 */
  rowClassName?: string | ((data: { row: FitTableRow; rowIndex: number }) => string)
  /** 行内联样式：对象或 ({ row, rowIndex }) => 对象。 */
  rowStyle?:
    | Record<string, string | number>
    | ((data: { row: FitTableRow; rowIndex: number }) => Record<string, string | number>)
  /** 显示合计行（tfoot，仅有数据时渲染）。 */
  showSummary?: boolean
  /** 合计行首列文案，默认语言字典（zh-CN：「合计」/ en-US：Total）。 */
  sumText?: string
  /** 合计方法：返回按列索引取值的数组（首列被 sumText 覆盖，旧版契约）。 */
  summaryMethod?: (data: { columns: FitTableColumn[]; data: FitTableRow[] }) => (string | number)[]
  /** 合并单元格：返回 [rowspan, colspan] 或 { rowspan, colspan }；0 值单元格隐藏。 */
  spanMethod?: (data: {
    row: FitTableRow
    column: FitTableColumn
    rowIndex: number
    columnIndex: number
  }) => FitTableSpan | undefined | null
}

/** FitTable 事件契约（沿用旧版签名）。 */
export interface FitTableEmits {
  /** 排序变化（取消排序不发出，旧版契约）。 */
  (e: 'sort', prop: string, order: FitTableSortOrder): void
  /** 选中集合变化（仅主键集合/顺序变化时发出；同主键数据刷新静默更新引用）。 */
  (e: 'selection-change', selection: FitTableRow[]): void
  /** 单行勾选变化（集合未变化时不重复发出；载荷为最新原始行引用）。 */
  (e: 'select', selection: FitTableRow[], row: FitTableRow): void
  /** 表头全选变化（当前页全选合并/取消仅影响当前页；集合未变化时不重复发出）。 */
  (e: 'select-all', selection: FitTableRow[]): void
  /** 行点击。 */
  (e: 'row-click', row: FitTableRow, index: number): void
  /** 行双击。 */
  (e: 'row-dblclick', row: FitTableRow, index: number): void
  /** 行右键菜单。 */
  (e: 'row-contextmenu', row: FitTableRow, column: FitTableColumn, event: MouseEvent): void
  /** 表头点击。 */
  (e: 'header-click', column: FitTableColumn, event: MouseEvent): void
  /** 单元格点击。 */
  (
    e: 'cell-click',
    row: FitTableRow,
    column: FitTableColumn,
    value: unknown,
    event: MouseEvent,
  ): void
}

/** FitTable 暴露方法。 */
export interface FitTableExpose {
  /** 设置单列排序。 */
  sort: (prop: string, order: FitTableSortOrder) => void
  /** 清除排序。 */
  clearSort: () => void
  /**
   * 切换行选中（selected 缺省取反；行不在当前数据中时忽略）。
   * 重复选中/取消幂等且不重复发事件；禁用行不可新增；单选模式新选择替换旧选择。
   */
  toggleRowSelection: (row: FitTableRow, selected?: boolean) => void
  /** 清空全部选中（含其他页）；集合为空时不发事件。 */
  clearSelection: () => void
  /** 切换当前页全选：全选合并当前页可选行，取消全选仅移除当前页并保留其他页选中。 */
  toggleAllSelection: () => void
  /** 设置当前行（null 清除）；受控 currentRowKey 生效时以受控主键为准。 */
  setCurrentRow: (row: FitTableRow | null) => void
}
