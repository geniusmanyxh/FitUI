import { describe, expect, it } from 'vitest'
import type {
  FitTableColumn,
  FitTableEmits,
  FitTableEnhancement,
  FitTableExpose,
  FitTableProps,
  FitTableRow,
  FitTableSortState,
  FitTableTreeConfig,
} from '../../packages/ui/src/table/types'

// C12 泛型类型验收：FitTableColumn/Props/Emits/Expose 与行类型关联，
// 默认 Row = FitTableRow 保持向后兼容；负向断言由 @ts-expect-error 在 vue-tsc 阶段校验。

interface OrderRow {
  id: number
  name: string
  amount: number
}

const orderColumns: FitTableColumn<OrderRow>[] = [
  { key: 'name', label: '名称', sortable: true, resizable: true, fixed: 'left' },
  { key: 'amount', label: '金额', align: 'right', type: 'default', hidden: false },
  { key: 'id', label: '编号', type: 'index' },
]

const orderTree: FitTableTreeConfig<OrderRow> = {
  childrenKey: 'children',
  hasChildrenKey: 'hasChildren',
  lazy: true,
  load: (row) => [{ id: row.id + 1, name: '子项', amount: 0 }],
}

const orderProps: FitTableProps<OrderRow> = {
  data: [{ id: 1, name: '订单', amount: 10 }],
  columns: orderColumns,
  rowKey: 'id',
  remoteSort: true,
  selectedRowKeys: [1],
  expandedRowKeys: [1],
  virtual: true,
  rowHeight: 40,
  rowClassName: ({ row }) => (row.amount > 0 ? 'ok' : ''),
  rowStyle: ({ row }) => ({ fontWeight: row.id }),
  spanMethod: ({ row, column }) => (row.id > 0 && column.key === 'name' ? [1, 1] : undefined),
  summaryMethod: ({ columns, data }) =>
    columns.map((column) => String(data[0]?.[column.key] ?? '')),
  rowExpandable: (row) => row.id > 0,
  tree: orderTree,
}

const enhancement: FitTableEnhancement = {
  remoteSort: true,
  selectedRowKeys: [1],
  expandedRowKeys: [1],
  virtual: true,
  rowHeight: 40,
}

const defaultColumns: FitTableColumn[] = [{ key: 'anything', label: '任意列' }]
const defaultProps: FitTableProps = {
  data: [{ anything: true }],
  columns: defaultColumns,
  rowClassName: ({ row }) => String(row.anything),
}
const defaultRow: FitTableRow = { anything: true }
const sortState: FitTableSortState | null = null

const orderExpose: FitTableExpose<OrderRow> = {
  sort: () => {},
  clearSort: () => {},
  toggleRowSelection: (row) => {
    void row.name
  },
  clearSelection: () => {},
  toggleAllSelection: () => {},
  setCurrentRow: (row) => {
    void row?.id
  },
  setColumnVisible: () => {},
  setColumnOrder: () => {},
}

function checkEmits(emit: FitTableEmits<OrderRow>): void {
  emit('sort', 'name', 'ascending')
  emit('sort-change', { prop: 'name', order: 'descending' })
  emit('sort-change', null)
  emit('selection-change', [{ id: 1, name: '订单', amount: 10 }])
  emit('select', [], { id: 1, name: '订单', amount: 10 })
  emit('select-all', [])
  emit('update:selectedRowKeys', [1])
  emit('expand-change', [1], { id: 1, name: '订单', amount: 10 }, true)
  emit('update:expandedRowKeys', [1])
  emit('column-resize', { key: 'name', width: 160 })
  emit('row-click', { id: 1, name: '订单', amount: 10 }, 0)
  emit('row-dblclick', { id: 1, name: '订单', amount: 10 }, 0)
  emit(
    'row-contextmenu',
    { id: 1, name: '订单', amount: 10 },
    orderColumns[0]!,
    new MouseEvent('contextmenu'),
  )
  emit('header-click', orderColumns[0]!, new MouseEvent('click'))
  emit(
    'cell-click',
    { id: 1, name: '订单', amount: 10 },
    orderColumns[0]!,
    '订单',
    new MouseEvent('click'),
  )
}

// @ts-expect-error 列 key 必须属于行类型
const invalidColumnKey: FitTableColumn<OrderRow> = { key: 'missing' }
// @ts-expect-error 列 key 必须属于行类型
const invalidColumns: FitTableColumn<OrderRow>[] = [{ key: 'name' }, { key: 'nope' }]
// @ts-expect-error data 行类型必须匹配 OrderRow
const invalidData: FitTableProps<OrderRow> = { data: [{ id: 'x', name: '订单', amount: 1 }] }
const invalidRowClassName: FitTableProps<OrderRow> = {
  // @ts-expect-error rowClassName 回调 row 类型为 OrderRow，不存在 missing 字段
  rowClassName: ({ row }) => String(row.missing),
}
const invalidSelectable: FitTableColumn<OrderRow> = {
  key: 'name',
  // @ts-expect-error selectable 回调 row 类型为 OrderRow
  selectable: (row) => row.missing === true,
}
const invalidTree: FitTableProps<OrderRow> = {
  // @ts-expect-error tree.load 返回行类型必须匹配 OrderRow
  tree: { load: () => [{ id: 'x', name: '订单', amount: 1 }] },
}
const invalidSpanMethod: FitTableProps<OrderRow> = {
  // @ts-expect-error spanMethod 回调 row 类型为 OrderRow
  spanMethod: ({ row }) => (row.missing ? [1, 1] : undefined),
}
const invalidSummaryMethod: FitTableProps<OrderRow> = {
  // @ts-expect-error summaryMethod 回调 data 行类型为 OrderRow
  summaryMethod: ({ data }) => [data[0]?.missing ?? ''],
}
const invalidRowExpandable: FitTableProps<OrderRow> = {
  // @ts-expect-error rowExpandable 回调 row 类型为 OrderRow
  rowExpandable: (row) => row.missing === true,
}
// @ts-expect-error toggleRowSelection 行类型必须为 OrderRow
orderExpose.toggleRowSelection({ id: 'x' })
// @ts-expect-error setCurrentRow 行类型必须为 OrderRow
orderExpose.setCurrentRow({ id: 'x' })

function checkInvalidEmits(emit: FitTableEmits<OrderRow>): void {
  // @ts-expect-error select 事件 row 载荷必须为 OrderRow
  emit('select', [], { id: 'x' })
  // @ts-expect-error sort-change 载荷必须为 FitTableSortState | null
  emit('sort-change', 'name')
  // @ts-expect-error expand-change 行载荷必须为 OrderRow
  emit('expand-change', [1], { id: 'x' }, true)
  // @ts-expect-error column-resize 载荷必须包含 key 与 width
  emit('column-resize', { key: 'name' })
}

describe('FitTable 泛型类型', () => {
  it('类型断言在 vue-tsc 阶段校验（运行时占位）', () => {
    expect(orderProps.data?.[0]?.name).toBe('订单')
    expect(enhancement.virtual).toBe(true)
    expect(defaultProps.data?.[0]?.anything).toBe(true)
    expect(defaultRow.anything).toBe(true)
    expect(sortState).toBeNull()
    expect(typeof checkEmits).toBe('function')
    expect(typeof checkInvalidEmits).toBe('function')
    expect(invalidColumnKey).toBeDefined()
    expect(invalidColumns).toHaveLength(2)
    expect(invalidData).toBeDefined()
    expect(invalidRowClassName).toBeDefined()
    expect(invalidSelectable).toBeDefined()
    expect(invalidTree).toBeDefined()
    expect(invalidSpanMethod).toBeDefined()
    expect(invalidSummaryMethod).toBeDefined()
    expect(invalidRowExpandable).toBeDefined()
  })
})
