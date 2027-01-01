<script setup lang="ts" vapor>
import { computed, onMounted, onUnmounted, shallowRef, toRaw, useTemplateRef, watch } from 'vue'
import type { FitSize } from '@fit-internal/theme'
import { FitCheckbox } from '../checkbox/index'
import { FitEmpty } from '../empty/index'
import { useLocale } from '../locale'
import { FitLoading } from '../loading/index'
import { createRowKeyResolver } from './row-key'
import type { FitTableRowKey } from './row-key'
import type {
  FitTableColumn,
  FitTableEmits,
  FitTableProps,
  FitTableRow,
  FitTableSortOrder,
  FitTableSortState,
} from './types'

const {
  data = undefined,
  columns = undefined,
  size = 'md',
  stripe = false,
  border = false,
  fit = false,
  showHeader = true,
  height = undefined,
  maxHeight = undefined,
  rowKey = undefined,
  defaultSort = undefined,
  emptyText = undefined,
  loading = false,
  loadingText = undefined,
  highlightCurrentRow = false,
  currentRowKey = undefined,
  rowClassName = undefined,
  rowStyle = undefined,
  showSummary = false,
  sumText = undefined,
  summaryMethod = undefined,
  spanMethod = undefined,
  remoteSort = false,
  selectedRowKeys = undefined,
  expandedRowKeys = undefined,
  defaultExpandedRowKeys = undefined,
  tree = undefined,
  rowExpandable = undefined,
  virtual = false,
  rowHeight = 44,
} = defineProps<FitTableProps>()
const emit = defineEmits<FitTableEmits>()
const { messages } = useLocale()
const resolvedEmptyText = computed(() => emptyText ?? messages.value.table.empty)
const resolvedSumText = computed(() => sumText ?? messages.value.table.sum)

// 浅响应式纪律：props 源为深层 reactive，toRaw 剥代理保证事件载荷为原始行/列引用，
// 组件内部状态一律 shallowRef，不做整份数据深层转换。
const cols = computed<FitTableColumn[]>(() => toRaw(columns) ?? [])
const columnVisibility = shallowRef(new Map<string, boolean>())
const columnOrder = shallowRef<string[] | null>(null)
const visibleCols = computed<FitTableColumn[]>(() => {
  const list = cols.value
  const visibility = columnVisibility.value
  const visible = list.filter((column) => {
    const override = visibility.get(column.key)
    return override ?? !column.hidden
  })
  const order = columnOrder.value
  if (!order) return visible
  const orderIndex = new Map<string, number>()
  order.forEach((key, index) => orderIndex.set(key, index))
  const originalIndex = new Map<string, number>()
  list.forEach((column, index) => originalIndex.set(column.key, index))
  return [...visible].sort((a, b) => {
    const ai = orderIndex.get(a.key) ?? Number.MAX_SAFE_INTEGER
    const bi = orderIndex.get(b.key) ?? Number.MAX_SAFE_INTEGER
    if (ai !== bi) return ai - bi
    return (originalIndex.get(a.key) ?? 0) - (originalIndex.get(b.key) ?? 0)
  })
})
const rawRows = computed<FitTableRow[]>(() => toRaw(data) ?? [])
const rowKeyOf = createRowKeyResolver(() => rowKey)
const rootRef = useTemplateRef<HTMLElement>('root')
const tableRef = useTemplateRef<HTMLTableElement>('table')
const measuredWidths = shallowRef(new Map<string, number>())
const resizedWidths = shallowRef(new Map<string, number>())
const resizingKey = shallowRef<string | null>(null)

const sortState = shallowRef<FitTableSortState | null>(null)
let sortInitialized = false
watch(
  () => defaultSort,
  (value) => {
    const next = value ? { prop: value.prop, order: value.order } : null
    const changed = sortState.value?.prop !== next?.prop || sortState.value?.order !== next?.order
    sortState.value = next
    if (sortInitialized && changed) emit('sort-change', next)
    sortInitialized = true
  },
  { immediate: true },
)

const sortedRows = computed<FitTableRow[]>(() => {
  const rows = rawRows.value
  const state = sortState.value
  if (!state || remoteSort) return rows
  const factor = state.order === 'ascending' ? 1 : -1
  // 排序键预提取（Schwartzian）：String() 每行至多一次，避免比较器内 O(n log n) 次转换
  const keyed = rows.map((row) => {
    const v = row[state.prop]
    return { row, v, s: String(v) }
  })
  keyed.sort((a, b) => {
    if (typeof a.v === 'number' && typeof b.v === 'number') return (a.v - b.v) * factor
    return (a.s < b.s ? -1 : a.s > b.s ? 1 : 0) * factor
  })
  return keyed.map((k) => k.row)
})

/* ---------- 树形数据与行展开 ---------- */
const loadedChildren = shallowRef(new Map<FitTableRowKey, FitTableRow[]>())
const loadingKeys = shallowRef(new Set<FitTableRowKey>())
let disposed = false

const expandedKeysState = shallowRef<FitTableRowKey[]>(defaultExpandedRowKeys ?? [])
watch(
  () => defaultExpandedRowKeys,
  (value) => {
    if (expandedRowKeys === undefined) expandedKeysState.value = value ?? []
  },
)
const controlledExpandedKeys = computed<FitTableRowKey[] | null>(() => {
  if (expandedRowKeys === undefined) return null
  const seen = new Set<FitTableRowKey>()
  const keys: FitTableRowKey[] = []
  for (const key of expandedRowKeys) {
    if (seen.has(key)) continue
    seen.add(key)
    keys.push(key)
  }
  return keys
})
const activeExpandedKeys = computed<FitTableRowKey[]>(
  () => controlledExpandedKeys.value ?? expandedKeysState.value,
)
const expandedKeySet = computed(() => new Set(activeExpandedKeys.value))

const childrenKey = computed(() => tree?.childrenKey ?? 'children')
const hasChildrenKey = computed(() => tree?.hasChildrenKey ?? 'hasChildren')

function childrenOf(row: FitTableRow): FitTableRow[] {
  const key = rowKeyOf(row)
  if (loadedChildren.value.has(key)) return loadedChildren.value.get(key) ?? []
  const raw = row[childrenKey.value]
  return Array.isArray(raw) ? (raw as FitTableRow[]) : []
}
function hasTreeChildren(row: FitTableRow): boolean {
  if (childrenOf(row).length > 0) return true
  if (tree?.lazy && typeof tree.load === 'function' && !loadedChildren.value.has(rowKeyOf(row))) {
    return Boolean(row[hasChildrenKey.value])
  }
  return false
}
function isKeyExpanded(row: FitTableRow): boolean {
  return expandedKeySet.value.has(rowKeyOf(row))
}
function isRowExpandable(row: FitTableRow): boolean {
  return rowExpandable?.(row) ?? true
}
function isRowExpanded(row: FitTableRow): boolean {
  return isKeyExpanded(row) && isRowExpandable(row)
}

interface TreeNode {
  row: FitTableRow
  children: TreeNode[]
}
function compareRows(a: FitTableRow, b: FitTableRow, state: FitTableSortState): number {
  const factor = state.order === 'ascending' ? 1 : -1
  const av = a[state.prop]
  const bv = b[state.prop]
  if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor
  const as = String(av)
  const bs = String(bv)
  return (as < bs ? -1 : as > bs ? 1 : 0) * factor
}
const treeNodes = computed<TreeNode[]>(() => {
  if (!tree) return []
  const build = (rows: FitTableRow[]): TreeNode[] =>
    rows.map((row) => ({ row, children: build(childrenOf(row)) }))
  let nodes = build(rawRows.value)
  const state = sortState.value
  if (state && !remoteSort) {
    const sortLevel = (list: TreeNode[]): TreeNode[] => {
      const sorted = [...list].sort((a, b) => compareRows(a.row, b.row, state))
      return sorted.map((node) => ({ row: node.row, children: sortLevel(node.children) }))
    }
    nodes = sortLevel(nodes)
  }
  return nodes
})

interface VisibleRow {
  row: FitTableRow
  rowIndex: number
  depth: number
  hasChildren: boolean
  treeExpanded: boolean
  treeLoading: boolean
}
const visibleRows = computed<VisibleRow[]>(() => {
  if (!tree) {
    return sortedRows.value.map((row, rowIndex) => ({
      row,
      rowIndex,
      depth: 0,
      hasChildren: false,
      treeExpanded: false,
      treeLoading: false,
    }))
  }
  const result: VisibleRow[] = []
  const walk = (nodes: TreeNode[], depth: number) => {
    for (const node of nodes) {
      const key = rowKeyOf(node.row)
      const hasChildren = hasTreeChildren(node.row)
      const expanded = hasChildren && expandedKeySet.value.has(key)
      result.push({
        row: node.row,
        rowIndex: result.length,
        depth,
        hasChildren,
        treeExpanded: expanded,
        treeLoading: loadingKeys.value.has(key),
      })
      if (expanded && node.children.length > 0) walk(node.children, depth + 1)
    }
  }
  walk(treeNodes.value, 0)
  return result
})
const displayData = computed<FitTableRow[]>(() => {
  if (!tree) return sortedRows.value
  return visibleRows.value.map((item) => item.row)
})

function setExpandedKeys(nextKeys: FitTableRowKey[], row: FitTableRow, expanded: boolean) {
  if (controlledExpandedKeys.value === null) expandedKeysState.value = nextKeys
  const publicKeys = toPublicKeys(nextKeys)
  emit('update:expandedRowKeys', publicKeys)
  emit('expand-change', publicKeys, row, expanded)
}
function toggleExpandedKey(row: FitTableRow): boolean {
  const key = rowKeyOf(row)
  const currentKeys = activeExpandedKeys.value
  const expanded = !expandedKeySet.value.has(key)
  const nextKeys = expanded ? [...currentKeys, key] : currentKeys.filter((item) => item !== key)
  setExpandedKeys(nextKeys, row, expanded)
  return expanded
}
function finishTreeLoad(key: FitTableRowKey, children: FitTableRow[] | null) {
  if (disposed) return
  if (loadingKeys.value.has(key)) {
    const nextLoading = new Set(loadingKeys.value)
    nextLoading.delete(key)
    loadingKeys.value = nextLoading
  }
  if (children !== null) {
    const nextLoaded = new Map(loadedChildren.value)
    nextLoaded.set(key, children)
    loadedChildren.value = nextLoaded
    cacheRows(children)
  }
}
function ensureTreeChildren(row: FitTableRow) {
  if (!tree?.lazy || typeof tree.load !== 'function') return
  const key = rowKeyOf(row)
  if (loadedChildren.value.has(key) || loadingKeys.value.has(key)) return
  if (childrenOf(row).length > 0) return
  loadingKeys.value = new Set(loadingKeys.value).add(key)
  let result: Promise<FitTableRow[]> | FitTableRow[]
  try {
    result = tree.load(row)
  } catch {
    finishTreeLoad(key, null)
    return
  }
  if (Array.isArray(result)) {
    finishTreeLoad(key, result)
    return
  }
  Promise.resolve(result).then(
    (children) => finishTreeLoad(key, Array.isArray(children) ? children : []),
    () => finishTreeLoad(key, null),
  )
}
function toggleTreeExpand(row: FitTableRow) {
  const expanded = toggleExpandedKey(row)
  if (expanded) ensureTreeChildren(row)
}
function toggleRowExpand(row: FitTableRow) {
  if (!isRowExpandable(row)) return
  toggleExpandedKey(row)
}

const treeColumnKey = computed<string | null>(() => {
  if (!tree) return null
  const column = visibleCols.value.find((item) => !item.type || item.type === 'default')
  return column?.key ?? null
})
const expandColumn = computed(() => visibleCols.value.find((column) => column.type === 'expand'))

/* ---------- 虚拟滚动 ---------- */
const DEFAULT_ROW_HEIGHT = 44
const DEFAULT_VIEWPORT_HEIGHT = 400
const VIRTUAL_OVERSCAN = 5
const resolvedRowHeight = computed(() => {
  const value = rowHeight
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : DEFAULT_ROW_HEIGHT
})
function hasSizeProp(value: string | number | undefined): boolean {
  if (value === undefined || value === null || value === '') return false
  if (typeof value === 'number') return Number.isFinite(value) && value > 0
  const parsed = parseNumericSize(value)
  return parsed === null ? true : parsed > 0
}
const hasScrollContainer = computed(() => hasSizeProp(height) || hasSizeProp(maxHeight))
const virtualFallbackReason = computed<'no-height' | 'span-method' | 'expand' | null>(() => {
  if (!virtual) return null
  if (!hasScrollContainer.value) return 'no-height'
  if (spanMethod) return 'span-method'
  if (expandColumn.value && visibleRows.value.some((item) => isRowExpanded(item.row))) {
    return 'expand'
  }
  return null
})
const virtualActive = computed(() => virtual && virtualFallbackReason.value === null)
const warnedVirtualReasons = new Set<string>()
watch(
  virtualFallbackReason,
  (reason) => {
    if (!reason || !import.meta.env.DEV || warnedVirtualReasons.has(reason)) return
    warnedVirtualReasons.add(reason)
    if (reason === 'no-height') {
      console.warn('[FitTable] 虚拟滚动需要 height 或 maxHeight 作为滚动容器，已回退普通渲染。')
    } else if (reason === 'span-method') {
      console.warn('[FitTable] 虚拟滚动暂不支持 spanMethod 合并单元格，已回退普通渲染。')
    } else {
      console.warn('[FitTable] 虚拟滚动暂不支持不定高展开行，已回退普通渲染。')
    }
  },
  { immediate: true },
)
let warnedRowHeight = false
watch(
  () => virtual && !(typeof rowHeight === 'number' && Number.isFinite(rowHeight) && rowHeight > 0),
  (invalid) => {
    if (!invalid || warnedRowHeight || !import.meta.env.DEV) return
    warnedRowHeight = true
    console.warn('[FitTable] rowHeight 必须为正数，已回退默认 44px。')
  },
  { immediate: true },
)

const scrollTop = shallowRef(0)
const viewportHeight = shallowRef(0)
function onScroll(event: Event) {
  scrollTop.value = (event.target as HTMLElement).scrollTop
}
function measureViewport() {
  const root = rootRef.value
  if (!root) return
  const value = root.clientHeight
  if (value > 0 && value !== viewportHeight.value) viewportHeight.value = value
}
const fallbackViewportHeight = computed(
  () => parseNumericSize(height) ?? parseNumericSize(maxHeight) ?? DEFAULT_VIEWPORT_HEIGHT,
)
const effectiveViewportHeight = computed(() =>
  viewportHeight.value > 0 ? viewportHeight.value : fallbackViewportHeight.value,
)
const virtualRange = computed(() => {
  const total = displayData.value.length
  if (!virtualActive.value || total === 0) return { start: 0, end: total }
  const rowH = resolvedRowHeight.value
  const viewport = effectiveViewportHeight.value
  const top = Math.max(0, scrollTop.value)
  const rawStart = Math.floor(top / rowH) - VIRTUAL_OVERSCAN
  const rawEnd = Math.ceil((top + viewport) / rowH) + VIRTUAL_OVERSCAN
  const start = Math.min(Math.max(0, rawStart), Math.max(0, total - 1))
  const end = Math.min(total, Math.max(start, rawEnd))
  return { start, end }
})
const topSpacerHeight = computed(() =>
  virtualActive.value ? virtualRange.value.start * resolvedRowHeight.value : 0,
)
const bottomSpacerHeight = computed(() =>
  virtualActive.value
    ? (displayData.value.length - virtualRange.value.end) * resolvedRowHeight.value
    : 0,
)
function onRootKeydown(event: KeyboardEvent) {
  if (!virtualActive.value) return
  const root = rootRef.value
  if (!root || event.target !== root) return
  const rowH = resolvedRowHeight.value
  const page = Math.max(rowH, effectiveViewportHeight.value - rowH)
  const maxScroll = Math.max(0, displayData.value.length * rowH - effectiveViewportHeight.value)
  let next: number | null = null
  if (event.key === 'ArrowDown') next = root.scrollTop + rowH
  else if (event.key === 'ArrowUp') next = root.scrollTop - rowH
  else if (event.key === 'PageDown') next = root.scrollTop + page
  else if (event.key === 'PageUp') next = root.scrollTop - page
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = maxScroll
  if (next === null) return
  event.preventDefault()
  const clamped = Math.min(maxScroll, Math.max(0, next))
  root.scrollTop = clamped
  scrollTop.value = root.scrollTop
}

/** number 归一 px，字符串原样透传。 */
function normalizeSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined
  return typeof value === 'number' ? `${value}px` : value
}

const rootClass = computed(() => [
  'fit-table',
  `fit-table--${size satisfies FitSize}`,
  {
    'is-striped': stripe,
    'is-bordered': border,
    'is-fit': fit,
    'is-resizing': resizingKey.value !== null,
    'is-virtual': virtualActive.value,
  },
])
const rootStyle = computed(() => ({
  height: normalizeSize(height),
  maxHeight: normalizeSize(maxHeight),
  '--_fit-table-row-height': `${resolvedRowHeight.value}px`,
}))

/** 解析 number 或 px 字符串为数值（百分比/其他单位返回 null）。 */
function parseNumericSize(value: string | number | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const match = /^(\d+(?:\.\d+)?)px$/.exec(value.trim())
    if (match) return Number(match[1])
  }
  return null
}

const DEFAULT_FIXED_COLUMN_WIDTH = 120
const DEFAULT_RESIZE_MIN_WIDTH = 48

function columnOffsetWidth(column: FitTableColumn): number {
  return (
    resizedWidths.value.get(column.key) ??
    measuredWidths.value.get(column.key) ??
    parseNumericSize(column.width) ??
    parseNumericSize(column.minWidth) ??
    DEFAULT_FIXED_COLUMN_WIDTH
  )
}

interface FixedColumnInfo {
  side: 'left' | 'right'
  offset: number
  edge: boolean
}

const fixedInfo = computed(() => {
  const map = new Map<string, FixedColumnInfo>()
  const list = visibleCols.value
  let leftOffset = 0
  let lastLeftKey: string | null = null
  for (const column of list) {
    if (column.fixed !== 'left') continue
    map.set(column.key, { side: 'left', offset: leftOffset, edge: false })
    leftOffset += columnOffsetWidth(column)
    lastLeftKey = column.key
  }
  if (lastLeftKey !== null) {
    const info = map.get(lastLeftKey)!
    map.set(lastLeftKey, { ...info, edge: true })
  }
  let rightOffset = 0
  let firstRightKey: string | null = null
  for (let index = list.length - 1; index >= 0; index--) {
    const column = list[index]!
    if (column.fixed !== 'right') continue
    map.set(column.key, { side: 'right', offset: rightOffset, edge: false })
    rightOffset += columnOffsetWidth(column)
    firstRightKey = column.key
  }
  if (firstRightKey !== null) {
    const info = map.get(firstRightKey)!
    map.set(firstRightKey, { ...info, edge: true })
  }
  return map
})

function fixedStyle(column: FitTableColumn) {
  const info = fixedInfo.value.get(column.key)
  if (!info) return undefined
  return info.side === 'left' ? { left: `${info.offset}px` } : { right: `${info.offset}px` }
}
function fixedClassObject(info: FixedColumnInfo) {
  return {
    'is-fixed-left': info.side === 'left',
    'is-fixed-right': info.side === 'right',
    'is-fixed-left-edge': info.side === 'left' && info.edge,
    'is-fixed-right-edge': info.side === 'right' && info.edge,
  }
}
function fixedClasses(column: FitTableColumn) {
  const info = fixedInfo.value.get(column.key)
  return info ? fixedClassObject(info) : undefined
}
function colStyle(column: FitTableColumn) {
  const resized = resizedWidths.value.get(column.key)
  return {
    width: normalizeSize(resized ?? column.width),
    minWidth: normalizeSize(column.minWidth),
  }
}
// auto 布局下 col 的 width 仅是建议值，容器收窄时列会被压缩；th 的 min-width
// 参与列最小宽度计算，保证声明列宽不塌陷（表超宽走根 overflow 滚动）。
// is-fit（table-layout: fixed）分支不受影响：fixed 布局忽略单元格 min-width。
function thStyle(column: FitTableColumn) {
  const resized = resizedWidths.value.get(column.key)
  const fixed = fixedStyle(column)
  const style: Record<string, string | undefined> = {
    minWidth: normalizeSize(resized ?? column.minWidth ?? column.width),
  }
  if (fixed) Object.assign(style, fixed)
  return style
}
function cellStyle(cell: BodyCell) {
  if (!cell.fixed) return undefined
  const info = fixedInfo.value.get(cell.column.key)
  if (!info) return undefined
  return info.side === 'left' ? { left: `${info.offset}px` } : { right: `${info.offset}px` }
}
function cellClass(cell: BodyCell) {
  if (!cell.fixed) return cell.baseClass
  const info = fixedInfo.value.get(cell.column.key)
  if (!info) return cell.baseClass
  return [cell.baseClass, fixedClassObject(info)]
}
function summaryCellStyle(column: FitTableColumn) {
  const info = fixedInfo.value.get(column.key)
  if (!info) return undefined
  return info.side === 'left' ? { left: `${info.offset}px` } : { right: `${info.offset}px` }
}
function summaryCellClass(column: FitTableColumn) {
  const info = fixedInfo.value.get(column.key)
  return [
    'fit-table__cell',
    `fit-table__cell--${column.align ?? 'left'}`,
    info ? fixedClassObject(info) : undefined,
    column.className,
    column.cellClassName,
  ]
}
function headerClass(column: FitTableColumn) {
  return [
    'fit-table__header-cell',
    `fit-table__cell--${column.align ?? 'left'}`,
    { 'is-sortable': column.sortable, 'is-resizable': column.resizable },
    fixedClasses(column),
    column.className,
    column.headerClassName,
  ]
}
function ariaSort(column: FitTableColumn): FitTableSortOrder | 'none' | undefined {
  if (!column.sortable) return undefined
  return sortState.value?.prop === column.key ? sortState.value.order : 'none'
}
function sortIconClass(column: FitTableColumn) {
  const state = sortState.value
  return {
    'is-asc': state?.prop === column.key && state.order === 'ascending',
    'is-desc': state?.prop === column.key && state.order === 'descending',
  }
}
function textOf(row: FitTableRow, column: FitTableColumn): string {
  return String(row[column.key] ?? '')
}
function indexText(column: FitTableColumn, rowIndex: number): string {
  const offset = column.index
  const value =
    typeof offset === 'function'
      ? offset(rowIndex)
      : typeof offset === 'number'
        ? offset + rowIndex
        : rowIndex + 1
  return String(value)
}
function rowClass(item: VisibleRow) {
  const row = item.row
  const rowIndex = item.rowIndex
  const activeKey = activeCurrentKey.value
  const isCurrent = highlightCurrentRow && activeKey !== null && rowKeyOf(row) === activeKey
  const expanded = item.treeExpanded || (expandedKeySet.value.size > 0 && isRowExpanded(row))
  let cls = 'fit-table__row'
  if (isCurrent) cls += ' is-current'
  if (expanded) cls += ' is-expanded'
  if (item.treeLoading) cls += ' is-tree-loading'
  const extra = typeof rowClassName === 'string' ? rowClassName : rowClassName?.({ row, rowIndex })
  return extra ? `${cls} ${extra}` : cls
}
function rowStyleOf(row: FitTableRow, rowIndex: number) {
  return typeof rowStyle === 'function' ? rowStyle({ row, rowIndex }) : rowStyle
}
const DEFAULT_SPAN = { rowspan: 1, colspan: 1 }
type SpanMethod = FitTableProps['spanMethod']
/** spanMethod 归一：缺省 1×1，元组/对象两种旧版契约。 */
function spanOf(
  row: FitTableRow,
  column: FitTableColumn,
  rowIndex: number,
  columnIndex: number,
  spanMethodFn: SpanMethod,
) {
  const span = spanMethodFn?.({ row, column, rowIndex, columnIndex })
  if (!span) return DEFAULT_SPAN
  const [rowspan, colspan] = Array.isArray(span) ? span : [span.rowspan, span.colspan]
  return { rowspan, colspan }
}

type CellKind = 'default' | 'selection' | 'expand' | 'tree'
interface BodyCell {
  column: FitTableColumn
  span: { rowspan: number; colspan: number }
  kind: CellKind
  fixed: boolean
  baseClass: string
}
interface ColumnCellMeta {
  column: FitTableColumn
  kind: CellKind
  fixed: boolean
  baseClass: string
}
/** 列级单元格元数据与行无关：每次 bodyRows 求值只算一次，避免逐行重复拼接类名。 */
function buildColumnCellMeta(columns: FitTableColumn[], treeKey: string | null) {
  const metas: ColumnCellMeta[] = []
  for (let columnIndex = 0; columnIndex < columns.length; columnIndex++) {
    const column = columns[columnIndex]!
    const kind: CellKind =
      column.type === 'selection'
        ? 'selection'
        : column.type === 'expand'
          ? 'expand'
          : treeKey !== null && column.key === treeKey
            ? 'tree'
            : 'default'
    let baseClass = `fit-table__cell fit-table__cell--${column.align ?? 'left'}`
    if (column.className) baseClass += ` ${column.className}`
    if (column.cellClassName) baseClass += ` ${column.cellClassName}`
    metas.push({
      column,
      kind,
      fixed: column.fixed === 'left' || column.fixed === 'right',
      baseClass,
    })
  }
  return metas
}
function buildCells(
  row: FitTableRow,
  rowIndex: number,
  metas: ColumnCellMeta[],
  spanMethodFn: SpanMethod,
) {
  const cells: BodyCell[] = []
  for (let columnIndex = 0; columnIndex < metas.length; columnIndex++) {
    const meta = metas[columnIndex]!
    const span = spanOf(row, meta.column, rowIndex, columnIndex, spanMethodFn)
    if (span.rowspan === 0 || span.colspan === 0) continue
    cells.push({
      column: meta.column,
      span,
      kind: meta.kind,
      fixed: meta.fixed,
      baseClass: meta.baseClass,
    })
  }
  return cells
}

/** spanMethod 每单元格只求值一次：按行预计算 span 并过滤 0 跨隐藏单元格，模板直接复用。 */
const bodyRows = computed(() => {
  const columns = visibleCols.value
  const metas = buildColumnCellMeta(columns, treeColumnKey.value)
  const spanMethodFn = spanMethod
  if (!tree && !virtualActive.value) {
    const rows = sortedRows.value
    const result: Array<{
      row: FitTableRow
      rowIndex: number
      depth: number
      hasChildren: boolean
      treeExpanded: boolean
      treeLoading: boolean
      cells: BodyCell[]
    }> = []
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex]!
      result.push({
        row,
        rowIndex,
        depth: 0,
        hasChildren: false,
        treeExpanded: false,
        treeLoading: false,
        cells: buildCells(row, rowIndex, metas, spanMethodFn),
      })
    }
    return result
  }
  const rows = visibleRows.value
  const start = virtualActive.value ? virtualRange.value.start : 0
  const end = virtualActive.value ? virtualRange.value.end : rows.length
  const result = []
  for (let index = start; index < end; index++) {
    const item = rows[index]!
    result.push({ ...item, cells: buildCells(item.row, item.rowIndex, metas, spanMethodFn) })
  }
  return result
})

const summaryValues = computed<(string | number)[]>(
  () => summaryMethod?.({ columns: visibleCols.value, data: displayData.value }) ?? [],
)

/* ---------- 排序（单列，asc → desc → 取消 循环，取消不 emit sort，旧版契约） ---------- */
function setSortState(next: FitTableSortState | null, emitSort: boolean): boolean {
  const current = sortState.value
  const changed = current?.prop !== next?.prop || current?.order !== next?.order
  if (!changed) return false
  sortState.value = next
  if (emitSort && next) emit('sort', next.prop, next.order)
  emit('sort-change', next)
  return true
}
function onSort(column: FitTableColumn) {
  if (!column.sortable) return
  const state = sortState.value
  const next: FitTableSortState | null =
    state?.prop !== column.key
      ? { prop: column.key, order: 'ascending' }
      : state.order === 'ascending'
        ? { prop: column.key, order: 'descending' }
        : null
  setSortState(next, true)
}

/** th 整格可点（旧版契约）：先广播 header-click，可排序列随即循环排序。 */
function onHeaderClick(column: FitTableColumn, event: MouseEvent) {
  emit('header-click', column, event)
  onSort(column)
}

/* ---------- 选择（按行键索引的 Map，保留原始行对象作为事件载荷） ---------- */
const selectionColumn = computed(() =>
  visibleCols.value.find((column) => column.type === 'selection'),
)
function isRowSelectable(row: FitTableRow, rowIndex: number): boolean {
  return selectionColumn.value?.selectable?.(row, rowIndex) ?? true
}
const currentKey = shallowRef<FitTableRowKey | null>(null)
const selectionMap = shallowRef(new Map<FitTableRowKey, FitTableRow>())
const rowCache = new Map<FitTableRowKey, FitTableRow>()
function cacheRows(rows: FitTableRow[]) {
  for (const row of rows) rowCache.set(rowKeyOf(row), row)
}
const hasControlledSelection = computed(() => selectedRowKeys !== undefined)
watch(
  [rawRows, hasControlledSelection],
  ([rows, controlled]) => {
    if (controlled) cacheRows(rows)
  },
  { immediate: true, flush: 'sync' },
)
watch(
  displayData,
  (rows) => {
    if (hasControlledSelection.value) cacheRows(rows)
  },
  { flush: 'sync' },
)

const controlledCurrentKey = computed<FitTableRowKey | null>(() => currentRowKey ?? null)
const activeCurrentKey = computed<FitTableRowKey | null>(
  () => controlledCurrentKey.value ?? currentKey.value,
)

const controlledSelectionKeys = computed<FitTableRowKey[] | null>(() => {
  if (selectedRowKeys === undefined) return null
  const seen = new Set<FitTableRowKey>()
  const keys: FitTableRowKey[] = []
  for (const key of selectedRowKeys) {
    if (seen.has(key)) continue
    seen.add(key)
    keys.push(key)
  }
  return keys
})
const activeSelectionKeys = computed<FitTableRowKey[]>(
  () => controlledSelectionKeys.value ?? [...selectionMap.value.keys()],
)
const selectionKeySet = computed(() => new Set(activeSelectionKeys.value))

function toPublicKeys(keys: FitTableRowKey[]): (string | number)[] {
  return keys.filter(
    (key): key is string | number => typeof key === 'string' || typeof key === 'number',
  )
}
function sameKeys(a: FitTableRowKey[], b: FitTableRowKey[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
function rowsForKeys(keys: FitTableRowKey[]): FitTableRow[] {
  const rows: FitTableRow[] = []
  for (const key of keys) {
    const row = rowCache.get(key)
    if (row) rows.push(row)
  }
  return rows
}
function isSelected(row: FitTableRow): boolean {
  return selectionKeySet.value.has(rowKeyOf(row))
}
const selectableRows = computed(() => displayData.value.filter(isRowSelectable))
const allSelected = computed(() => {
  const rows = selectableRows.value
  if (rows.length === 0) return false
  const set = selectionKeySet.value
  return rows.every((row) => set.has(rowKeyOf(row)))
})
const someSelected = computed(() => {
  if (allSelected.value) return false
  const set = selectionKeySet.value
  return selectableRows.value.some((row) => set.has(rowKeyOf(row)))
})

/** 仅行内容刷新（主键集合不变）时静默更新选中行对象引用，不触发任何选择事件。 */
function syncSelectionReferences(rows: FitTableRow[]) {
  const current = selectionMap.value
  if (current.size === 0) return
  let next: Map<FitTableRowKey, FitTableRow> | null = null
  for (const row of rows) {
    const key = rowKeyOf(row)
    if (!current.has(key) || current.get(key) === row) continue
    if (next === null) next = new Map(current)
    next.set(key, row)
  }
  if (next !== null) selectionMap.value = next
}
watch(displayData, syncSelectionReferences, { flush: 'sync' })

// 受控/默认展开键包含懒加载行时自动触发加载（含初始挂载与外部键集合变化）
watch(
  [activeExpandedKeys, () => tree, rawRows],
  () => {
    if (!tree?.lazy || typeof tree.load !== 'function') return
    const visit = (rows: FitTableRow[]) => {
      for (const row of rows) {
        if (expandedKeySet.value.has(rowKeyOf(row)) && hasTreeChildren(row)) {
          ensureTreeChildren(row)
        }
        const children = childrenOf(row)
        if (children.length > 0) visit(children)
      }
    }
    visit(rawRows.value)
  },
  { immediate: true },
)

function sameSelectionKeys(
  a: Map<FitTableRowKey, FitTableRow>,
  b: Map<FitTableRowKey, FitTableRow>,
): boolean {
  if (a.size !== b.size) return false
  const iterA = a.keys()
  const iterB = b.keys()
  for (;;) {
    const nextA = iterA.next()
    const nextB = iterB.next()
    if (nextA.done || nextB.done) return nextA.done === nextB.done
    if (nextA.value !== nextB.value) return false
  }
}

/** 主键集合/顺序变化才广播 selection-change；引用刷新由 syncSelectionReferences 静默完成。 */
function applySelection(next: Map<FitTableRowKey, FitTableRow>): boolean {
  if (sameSelectionKeys(selectionMap.value, next)) return false
  selectionMap.value = next
  emit('update:selectedRowKeys', toPublicKeys([...next.keys()]))
  emit('selection-change', [...next.values()])
  return true
}

function toggleRowSelection(row: FitTableRow, selected?: boolean) {
  const key = rowKeyOf(row)
  const rows = displayData.value
  const index = rows.findIndex((item) => rowKeyOf(item) === key)
  if (index < 0) return
  const target = rows[index]!
  rowCache.set(key, target)
  const currentKeys = activeSelectionKeys.value
  const has = selectionKeySet.value.has(key)
  const next = selected ?? !has
  if (next === has) return
  if (next && !isRowSelectable(target, index)) return
  const single = selectionColumn.value?.multiple === false
  if (controlledSelectionKeys.value !== null) {
    let nextKeys: FitTableRowKey[]
    if (single) nextKeys = next ? [key] : []
    else if (next) nextKeys = [...currentKeys, key]
    else nextKeys = currentKeys.filter((item) => item !== key)
    const nextRows = rowsForKeys(nextKeys)
    emit('update:selectedRowKeys', toPublicKeys(nextKeys))
    emit('selection-change', nextRows)
    emit('select', nextRows, target)
    return
  }
  const current = selectionMap.value
  let nextMap: Map<FitTableRowKey, FitTableRow>
  if (single) {
    nextMap = next ? new Map([[key, target]]) : new Map()
  } else {
    nextMap = new Map(current)
    if (next) nextMap.set(key, target)
    else nextMap.delete(key)
  }
  if (applySelection(nextMap)) emit('select', [...nextMap.values()], target)
}

function toggleAllSelection() {
  const currentKeys = activeSelectionKeys.value
  const all = allSelected.value
  const pageRows = displayData.value
  const selectable = selectableRows.value
  if (controlledSelectionKeys.value !== null) {
    const pageKeySet = new Set(pageRows.map((row) => rowKeyOf(row)))
    let nextKeys: FitTableRowKey[]
    if (all) {
      nextKeys = currentKeys.filter((key) => !pageKeySet.has(key))
    } else {
      const existing = new Set(currentKeys)
      nextKeys = [...currentKeys]
      for (const row of selectable) {
        const key = rowKeyOf(row)
        if (existing.has(key)) continue
        existing.add(key)
        nextKeys.push(key)
      }
    }
    if (sameKeys(currentKeys, nextKeys)) return
    const nextRows = rowsForKeys(nextKeys)
    emit('update:selectedRowKeys', toPublicKeys(nextKeys))
    emit('selection-change', nextRows)
    emit('select-all', nextRows)
    return
  }
  const next = new Map(selectionMap.value)
  if (all) {
    for (const row of pageRows) next.delete(rowKeyOf(row))
  } else {
    for (const row of selectable) next.set(rowKeyOf(row), row)
  }
  if (applySelection(next)) emit('select-all', [...next.values()])
}

function clearSelection() {
  if (controlledSelectionKeys.value !== null) {
    const currentKeys = controlledSelectionKeys.value
    if (currentKeys.length === 0) return
    emit('update:selectedRowKeys', [])
    emit('selection-change', [])
    return
  }
  applySelection(new Map())
}

/* ---------- 行交互 ---------- */
function onRowClick(row: FitTableRow, rowIndex: number) {
  if (controlledCurrentKey.value === null) currentKey.value = rowKeyOf(row)
  emit('row-click', row, rowIndex)
}
function setCurrentRow(row: FitTableRow | null) {
  if (controlledCurrentKey.value !== null) return
  currentKey.value = row ? rowKeyOf(row) : null
}

/* ---------- 列宽调整 ---------- */
interface ResizeState {
  key: string
  startX: number
  startWidth: number
  minWidth: number
  lastWidth: number
}
let resizeState: ResizeState | null = null

function minWidthOf(column: FitTableColumn): number {
  return parseNumericSize(column.minWidth) ?? DEFAULT_RESIZE_MIN_WIDTH
}
function currentWidthOf(column: FitTableColumn): number {
  return (
    resizedWidths.value.get(column.key) ??
    measuredWidths.value.get(column.key) ??
    parseNumericSize(column.width) ??
    parseNumericSize(column.minWidth) ??
    DEFAULT_FIXED_COLUMN_WIDTH
  )
}
function resizeValueNow(column: FitTableColumn): number {
  return Math.round(currentWidthOf(column))
}
function applyColumnWidth(column: FitTableColumn, width: number) {
  const next = new Map(resizedWidths.value)
  next.set(column.key, width)
  resizedWidths.value = next
  emit('column-resize', { key: column.key, width })
}
function onResizeStart(column: FitTableColumn, event: MouseEvent) {
  if (event.button !== 0) return
  const startWidth = currentWidthOf(column)
  resizeState = {
    key: column.key,
    startX: event.clientX,
    startWidth,
    minWidth: minWidthOf(column),
    lastWidth: Math.round(startWidth),
  }
  resizingKey.value = column.key
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', onResizeEnd)
  window.addEventListener('pointercancel', onResizeEnd)
  event.preventDefault()
}
function onResizeMove(event: MouseEvent) {
  if (!resizeState) return
  const column = cols.value.find((item) => item.key === resizeState!.key)
  if (!column) return
  const width = Math.max(
    resizeState.minWidth,
    Math.round(resizeState.startWidth + (event.clientX - resizeState.startX)),
  )
  if (width === resizeState.lastWidth) return
  resizeState.lastWidth = width
  applyColumnWidth(column, width)
}
function onResizeEnd() {
  if (resizeState) {
    resizeState = null
    resizingKey.value = null
  }
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', onResizeEnd)
  window.removeEventListener('pointercancel', onResizeEnd)
}
function onResizeKeydown(column: FitTableColumn, event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const current = currentWidthOf(column)
  const next = Math.max(
    minWidthOf(column),
    Math.round(current + (event.key === 'ArrowRight' ? 10 : -10)),
  )
  if (next === current) return
  applyColumnWidth(column, next)
}
function onResizeClick(event: MouseEvent) {
  event.stopPropagation()
}

/* ---------- 列宽测量（固定列偏移 / 虚拟滚动视口） ---------- */
function measureColumnWidths() {
  const table = tableRef.value
  if (!table) return
  const list = visibleCols.value
  if (list.length === 0) return
  let cells = Array.from(table.querySelectorAll<HTMLElement>('thead th'))
  if (cells.length === 0) {
    const firstRow = table.querySelector<HTMLElement>('tbody tr.fit-table__row')
    cells = firstRow ? Array.from(firstRow.querySelectorAll<HTMLElement>('td')) : []
  }
  if (cells.length === 0) return
  const next = new Map<string, number>()
  let changed = false
  for (let index = 0; index < list.length; index++) {
    const cell = cells[index]
    const column = list[index]
    if (!cell || !column) continue
    const width = cell.getBoundingClientRect().width
    if (width <= 0) continue
    next.set(column.key, width)
    if (Math.abs((measuredWidths.value.get(column.key) ?? 0) - width) > 0.5) changed = true
  }
  if (next.size === 0) return
  if (changed || next.size !== measuredWidths.value.size) measuredWidths.value = next
}

const needsColumnMeasure = computed(() =>
  visibleCols.value.some(
    (column) => column.fixed === 'left' || column.fixed === 'right' || column.resizable,
  ),
)
let resizeObserver: ResizeObserver | null = null
function refreshObservers() {
  const measureColumns = needsColumnMeasure.value
  const measureViewportHeight = virtualActive.value
  if (!measureColumns && !measureViewportHeight) {
    resizeObserver?.disconnect()
    return
  }
  if (measureColumns) measureColumnWidths()
  if (measureViewportHeight) measureViewport()
  if (typeof ResizeObserver === 'undefined') return
  if (!resizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      if (needsColumnMeasure.value) measureColumnWidths()
      if (virtualActive.value) measureViewport()
    })
  }
  resizeObserver.disconnect()
  if (measureViewportHeight) {
    const root = rootRef.value
    if (root) resizeObserver.observe(root)
  }
  if (measureColumns) {
    const table = tableRef.value
    if (table) {
      resizeObserver.observe(table)
      const cells = table.querySelectorAll('thead th')
      for (const cell of cells) resizeObserver.observe(cell)
    }
  }
}
onMounted(() => {
  refreshObservers()
})
watch(
  [visibleCols, () => resizedWidths.value, () => showHeader, virtualActive],
  () => {
    refreshObservers()
  },
  { flush: 'post' },
)
onUnmounted(() => {
  disposed = true
  resizeObserver?.disconnect()
  resizeObserver = null
  onResizeEnd()
})

/* ---------- 列配置 ---------- */
function setColumnVisible(key: string, visible: boolean) {
  const column = cols.value.find((item) => item.key === key)
  if (!column) return
  const current = columnVisibility.value.get(key) ?? !column.hidden
  if (current === visible) return
  const next = new Map(columnVisibility.value)
  next.set(key, visible)
  columnVisibility.value = next
}
function setColumnOrder(keys: string[]) {
  const existing = new Set(cols.value.map((column) => column.key))
  const ordered: string[] = []
  const seen = new Set<string>()
  for (const key of keys) {
    if (!existing.has(key) || seen.has(key)) continue
    seen.add(key)
    ordered.push(key)
  }
  for (const column of cols.value) {
    if (seen.has(column.key)) continue
    seen.add(column.key)
    ordered.push(column.key)
  }
  const current = columnOrder.value ?? cols.value.map((column) => column.key)
  if (sameKeys(current, ordered)) return
  columnOrder.value = ordered
}

defineExpose({
  /** 设置单列排序（命令式入口，不重复 emit sort；状态变化时发出 sort-change）。 */
  sort: (prop: string, order: FitTableSortOrder) => {
    setSortState({ prop, order }, false)
  },
  /** 清除排序（状态变化时发出 sort-change(null)）。 */
  clearSort: () => {
    setSortState(null, false)
  },
  toggleRowSelection,
  clearSelection,
  toggleAllSelection,
  setCurrentRow,
  setColumnVisible,
  setColumnOrder,
})
</script>

<template>
  <div
    ref="root"
    :class="rootClass"
    :style="rootStyle"
    :tabindex="virtualActive ? 0 : undefined"
    @scroll="onScroll"
    @keydown="onRootKeydown"
  >
    <FitLoading :loading="loading" :text="loadingText">
      <table
        ref="table"
        class="fit-table__table"
        :class="{ 'is-fit': fit }"
        :aria-rowcount="virtualActive ? displayData.length + (showHeader ? 1 : 0) : undefined"
      >
        <colgroup>
          <col v-for="column in visibleCols" :key="column.key" :style="colStyle(column)" />
        </colgroup>
        <thead v-if="showHeader">
          <tr class="fit-table__header-row" :aria-rowindex="virtualActive ? 1 : undefined">
            <th
              v-for="(column, columnIndex) in visibleCols"
              :key="column.key"
              scope="col"
              :class="headerClass(column)"
              :style="thStyle(column)"
              :aria-sort="ariaSort(column)"
              @click="onHeaderClick(column, $event)"
            >
              <FitCheckbox
                v-if="column.type === 'selection' && column.multiple !== false"
                :model-value="allSelected"
                :indeterminate="someSelected"
                @update:model-value="toggleAllSelection()"
              >
                <span class="fit-table__sr-only">{{ messages.table.selectAll }}</span>
              </FitCheckbox>
              <template v-else-if="column.type !== 'selection'">
                <slot name="header" :column="column" :index="columnIndex">{{
                  column.label ?? ''
                }}</slot>
                <button
                  v-if="column.sortable"
                  type="button"
                  class="fit-table__sort-trigger"
                  :aria-label="messages.table.sortBy(column.label ?? column.key)"
                  @click.stop="onHeaderClick(column, $event)"
                >
                  <span
                    class="fit-table__sort-icon"
                    :class="sortIconClass(column)"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 10 14" fill="currentColor">
                      <path d="M5 1l4 5H1z" />
                      <path d="M5 13l-4-5h8z" />
                    </svg>
                  </span>
                </button>
              </template>
              <span
                v-if="column.resizable"
                class="fit-table__resize-handle"
                role="separator"
                aria-orientation="vertical"
                :aria-label="messages.table.resizeColumn(column.label ?? column.key)"
                :aria-valuenow="resizeValueNow(column)"
                :aria-valuemin="minWidthOf(column)"
                tabindex="0"
                @pointerdown.stop="onResizeStart(column, $event)"
                @keydown="onResizeKeydown(column, $event)"
                @click="onResizeClick"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-if="virtualActive && topSpacerHeight > 0"
            class="fit-table__spacer-row"
            aria-hidden="true"
          >
            <td
              class="fit-table__spacer-cell"
              :colspan="visibleCols.length"
              :style="{ height: `${topSpacerHeight}px` }"
            ></td>
          </tr>
          <template v-for="item in bodyRows" :key="rowKeyOf(item.row)">
            <tr
              :class="rowClass(item)"
              :aria-rowindex="virtualActive ? item.rowIndex + (showHeader ? 2 : 1) : undefined"
              :style="rowStyleOf(item.row, item.rowIndex)"
              @click="onRowClick(item.row, item.rowIndex)"
              @dblclick="emit('row-dblclick', item.row, item.rowIndex)"
            >
              <td
                v-for="cell in item.cells"
                :key="cell.column.key"
                :class="cellClass(cell)"
                :style="cellStyle(cell)"
                :rowspan="cell.span.rowspan"
                :colspan="cell.span.colspan"
                @click="
                  emit('cell-click', item.row, cell.column, item.row[cell.column.key], $event)
                "
                @contextmenu="emit('row-contextmenu', item.row, cell.column, $event)"
              >
                <slot
                  v-if="cell.kind === 'default'"
                  :row="item.row"
                  :column="cell.column"
                  :index="item.rowIndex"
                  >{{
                    cell.column.type === 'index'
                      ? indexText(cell.column, item.rowIndex)
                      : textOf(item.row, cell.column)
                  }}</slot
                >
                <FitCheckbox
                  v-else-if="cell.kind === 'selection'"
                  :model-value="isSelected(item.row)"
                  :disabled="!isRowSelectable(item.row, item.rowIndex)"
                  @update:model-value="
                    (value: unknown) => toggleRowSelection(item.row, Boolean(value))
                  "
                >
                  <span class="fit-table__sr-only">{{
                    messages.table.selectRow(item.rowIndex + 1)
                  }}</span>
                </FitCheckbox>
                <button
                  v-else-if="cell.kind === 'expand'"
                  type="button"
                  class="fit-table__expand-trigger"
                  :class="{ 'is-expanded': isRowExpanded(item.row) }"
                  :disabled="!isRowExpandable(item.row)"
                  :aria-expanded="isRowExpanded(item.row)"
                  :aria-label="
                    isRowExpanded(item.row)
                      ? messages.table.collapseRow(item.rowIndex + 1)
                      : messages.table.expandRow(item.rowIndex + 1)
                  "
                  @click.stop="toggleRowExpand(item.row)"
                >
                  <svg class="fit-table__expand-icon" viewBox="0 0 12 12" aria-hidden="true">
                    <path
                      d="M4 2l4 4-4 4"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
                <span
                  v-else
                  class="fit-table__tree-cell"
                  :style="`--_fit-table-tree-depth: ${item.depth}`"
                >
                  <button
                    v-if="item.hasChildren"
                    type="button"
                    class="fit-table__tree-toggle"
                    :class="{ 'is-expanded': item.treeExpanded, 'is-loading': item.treeLoading }"
                    :aria-expanded="item.treeExpanded"
                    :aria-busy="item.treeLoading ? 'true' : undefined"
                    :aria-label="
                      item.treeExpanded
                        ? messages.table.collapseRow(item.rowIndex + 1)
                        : messages.table.expandRow(item.rowIndex + 1)
                    "
                    @click.stop="toggleTreeExpand(item.row)"
                  >
                    <span
                      v-if="item.treeLoading"
                      class="fit-table__tree-spinner"
                      aria-hidden="true"
                    />
                    <svg v-else class="fit-table__tree-icon" viewBox="0 0 12 12" aria-hidden="true">
                      <path
                        d="M4 2l4 4-4 4"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                  <span v-else class="fit-table__tree-spacer" aria-hidden="true" />
                  <slot :row="item.row" :column="cell.column" :index="item.rowIndex">{{
                    textOf(item.row, cell.column)
                  }}</slot>
                </span>
              </td>
            </tr>
            <tr v-if="expandColumn && isRowExpanded(item.row)" class="fit-table__expand-row">
              <td class="fit-table__expand-cell" :colspan="visibleCols.length">
                <slot name="expand" :row="item.row" :index="item.rowIndex" />
              </td>
            </tr>
          </template>
          <tr
            v-if="virtualActive && bottomSpacerHeight > 0"
            class="fit-table__spacer-row"
            aria-hidden="true"
          >
            <td
              class="fit-table__spacer-cell"
              :colspan="visibleCols.length"
              :style="{ height: `${bottomSpacerHeight}px` }"
            ></td>
          </tr>
          <tr v-if="displayData.length === 0 && !loading" class="fit-table__empty-row">
            <td class="fit-table__empty" :colspan="visibleCols.length">
              <slot name="empty"><FitEmpty :description="resolvedEmptyText" /></slot>
            </td>
          </tr>
          <tr
            v-else-if="displayData.length === 0 && loading"
            aria-hidden="true"
            class="fit-table__loading-row"
          >
            <td class="fit-table__loading-cell" :colspan="visibleCols.length"></td>
          </tr>
        </tbody>
        <tfoot v-if="showSummary && displayData.length > 0" class="fit-table__foot">
          <tr class="fit-table__summary-row">
            <td
              v-for="(column, columnIndex) in visibleCols"
              :key="column.key"
              :class="summaryCellClass(column)"
              :style="summaryCellStyle(column)"
            >
              <slot name="summary" :column="column" :columns="visibleCols" :data="displayData">{{
                columnIndex === 0 ? resolvedSumText : String(summaryValues[columnIndex] ?? '')
              }}</slot>
            </td>
          </tr>
        </tfoot>
      </table>
    </FitLoading>
  </div>
</template>
