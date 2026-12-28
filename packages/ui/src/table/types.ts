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

/** 固定列方向。 */
export type FitTableFixed = 'left' | 'right'

/** 列宽调整事件载荷。 */
export interface FitTableColumnResizePayload {
  /** 被调整列的 key。 */
  key: string
  /** 调整后的列宽（px）。 */
  width: number
}

/** 树形数据配置。 */
export interface FitTableTreeConfig<Row = FitTableRow> {
  /** 子节点字段名，默认 'children'。 */
  childrenKey?: string
  /** 懒加载场景标记是否含子节点的字段名，默认 'hasChildren'。 */
  hasChildrenKey?: string
  /** 是否启用懒加载（展开时调用 load 加载子节点）。 */
  lazy?: boolean
  /** 懒加载方法：返回子节点数组或 Promise；同步数组立即生效。 */
  load?: (row: Row) => Promise<Row[]> | Row[]
}

/** 列定义。 */
export interface FitTableColumn<Row = FitTableRow> {
  /** 列标识，同时作为数据取值键（与行类型 Row 的键关联）。 */
  key: keyof Row & string
  /** 表头文案（header 插槽优先）。 */
  label?: string
  /** 列宽（number 归一为 px）。 */
  width?: string | number
  /** 最小列宽（number 归一为 px）；列宽调整缺省下限 48px。 */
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
  /** 功能列：selection 选择列 / index 序号列 / expand 行展开列，默认普通数据列。 */
  type?: 'default' | 'selection' | 'index' | 'expand'
  /** 选择列：行是否可勾选（不可勾选行禁用且不参与全选）。 */
  selectable?: (row: Row, index: number) => boolean
  /** 选择列：是否多选，默认 true；false 为单选（选中替换，表头无全选）。 */
  multiple?: boolean
  /** 序号列：起始偏移（number）或自定义序号函数，默认 index + 1。 */
  index?: number | ((index: number) => number)
  /** 固定列：left 左固定 / right 右固定（sticky 定位 + 偏移计算）。 */
  fixed?: FitTableFixed
  /** 是否可拖动调整列宽（表头右缘渲染可访问的拖动手柄）。 */
  resizable?: boolean
  /** 是否隐藏该列（可通过 expose setColumnVisible 动态切换）。 */
  hidden?: boolean
}

/** FitTable 企业级能力增强属性（Beta.2，默认全部关闭，兼容既有行为）。 */
export interface FitTableEnhancement {
  /** 远程排序：默认 false；开启时仅通知业务，不对当前页数据本地重排。 */
  remoteSort?: boolean
  /** 受控选中行键集合（配合 v-model:selectedRowKeys / update:selectedRowKeys）；缺省为非受控内部维护。 */
  selectedRowKeys?: (string | number)[]
  /** 受控展开行键集合（树形与行展开共用；配合 v-model:expandedRowKeys / update:expandedRowKeys）；缺省为非受控内部维护。 */
  expandedRowKeys?: (string | number)[]
  /** 虚拟滚动：默认 false；仅渲染可视区 + overscan，需固定行高与 height/maxHeight 滚动容器。 */
  virtual?: boolean
  /** 虚拟滚动固定行高（px），默认 44。 */
  rowHeight?: number
}

/** FitTable 属性。 */
export interface FitTableProps<Row = FitTableRow> extends FitTableEnhancement {
  /**
   * 行数据（浅响应式消费，组件内部不做深层 reactive 转换）。
   * 数据刷新须替换数组引用（如 `rows.value = rows.value.map(...)` / `[...rows.value, row]`）；
   * 深层字段原地修改与 `push()` 不属于支持的数据刷新契约。
   */
  data?: Row[]
  /** 列定义。 */
  columns?: FitTableColumn<Row>[]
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
  /** 初始排序状态（变化时同步应用；初始挂载不触发 sort-change，后续变化触发）。 */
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
  rowClassName?: string | ((data: { row: Row; rowIndex: number }) => string)
  /** 行内联样式：对象或 ({ row, rowIndex }) => 对象。 */
  rowStyle?:
    | Record<string, string | number>
    | ((data: { row: Row; rowIndex: number }) => Record<string, string | number>)
  /** 显示合计行（tfoot，仅有数据时渲染）。 */
  showSummary?: boolean
  /** 合计行首列文案，默认语言字典（zh-CN：「合计」/ en-US：Total）。 */
  sumText?: string
  /** 合计方法：返回按列索引取值的数组（首列被 sumText 覆盖，旧版契约）。 */
  summaryMethod?: (data: { columns: FitTableColumn<Row>[]; data: Row[] }) => (string | number)[]
  /** 合并单元格：返回 [rowspan, colspan] 或 { rowspan, colspan }；0 值单元格隐藏。 */
  spanMethod?: (data: {
    row: Row
    column: FitTableColumn<Row>
    rowIndex: number
    columnIndex: number
  }) => FitTableSpan | undefined | null
  /** 非受控展开行键初始值（缺省为空；树形与行展开共用）。 */
  defaultExpandedRowKeys?: (string | number)[]
  /** 树形数据配置（childrenKey / hasChildrenKey / lazy / load）。 */
  tree?: FitTableTreeConfig<Row>
  /** 行展开列：行是否可展开（缺省全部可展开）。 */
  rowExpandable?: (row: Row) => boolean
}

/** FitTable 事件契约（沿用旧版签名，新增事件为兼容扩展）。 */
export interface FitTableEmits<Row = FitTableRow> {
  /** 排序变化（取消排序不发出，旧版契约）。 */
  (e: 'sort', prop: string, order: FitTableSortOrder): void
  /** 排序状态变化（本地/远程排序均发出；取消排序传 null；sort()/clearSort() 同样触发）。 */
  (e: 'sort-change', state: FitTableSortState | null): void
  /** 选中集合变化（仅主键集合/顺序变化时发出；同主键数据刷新静默更新引用）。 */
  (e: 'selection-change', selection: Row[]): void
  /** 单行勾选变化（集合未变化时不重复发出；载荷为最新原始行引用）。 */
  (e: 'select', selection: Row[], row: Row): void
  /** 表头全选变化（当前页全选合并/取消仅影响当前页；集合未变化时不重复发出）。 */
  (e: 'select-all', selection: Row[]): void
  /** 受控选中键集合更新（v-model:selectedRowKeys）。 */
  (e: 'update:selectedRowKeys', keys: (string | number)[]): void
  /** 展开行键集合变化（树形与行展开共用；载荷为最新键集合、触发行与展开状态）。 */
  (e: 'expand-change', expandedRowKeys: (string | number)[], row: Row, expanded: boolean): void
  /** 受控展开键集合更新（v-model:expandedRowKeys）。 */
  (e: 'update:expandedRowKeys', keys: (string | number)[]): void
  /** 列宽调整（拖动或键盘调整时发出，载荷含列 key 与宽度 px）。 */
  (e: 'column-resize', payload: FitTableColumnResizePayload): void
  /** 行点击。 */
  (e: 'row-click', row: Row, index: number): void
  /** 行双击。 */
  (e: 'row-dblclick', row: Row, index: number): void
  /** 行右键菜单。 */
  (e: 'row-contextmenu', row: Row, column: FitTableColumn<Row>, event: MouseEvent): void
  /** 表头点击。 */
  (e: 'header-click', column: FitTableColumn<Row>, event: MouseEvent): void
  /** 单元格点击。 */
  (e: 'cell-click', row: Row, column: FitTableColumn<Row>, value: unknown, event: MouseEvent): void
}

/** FitTable 暴露方法。 */
export interface FitTableExpose<Row = FitTableRow> {
  /** 设置单列排序（命令式入口，不重复 emit sort；排序状态变化时发出 sort-change）。 */
  sort: (prop: string, order: FitTableSortOrder) => void
  /** 清除排序（排序状态变化时发出 sort-change(null)）。 */
  clearSort: () => void
  /**
   * 切换行选中（selected 缺省取反；行不在当前数据中时忽略）。
   * 重复选中/取消幂等且不重复发事件；禁用行不可新增；单选模式新选择替换旧选择。
   */
  toggleRowSelection: (row: Row, selected?: boolean) => void
  /** 清空全部选中（含其他页）；集合为空时不发事件。 */
  clearSelection: () => void
  /** 切换当前页全选：全选合并当前页可选行，取消全选仅移除当前页并保留其他页选中。 */
  toggleAllSelection: () => void
  /** 设置当前行（null 清除）；受控 currentRowKey 生效时以受控主键为准。 */
  setCurrentRow: (row: Row | null) => void
  /** 设置列显示/隐藏（列 key 不存在时忽略；与 hidden 属性叠加，动态设置优先）。 */
  setColumnVisible: (key: string, visible: boolean) => void
  /** 设置列顺序（按 keys 排序，未列出的列按原顺序追加到末尾；未知 key 忽略）。 */
  setColumnOrder: (keys: string[]) => void
}
