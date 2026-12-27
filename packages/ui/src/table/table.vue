<script setup lang="ts" vapor>
import { computed, shallowRef, toRaw, watch } from 'vue'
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
} = defineProps<FitTableProps>()
const emit = defineEmits<FitTableEmits>()
const { messages } = useLocale()
const resolvedEmptyText = computed(() => emptyText ?? messages.value.table.empty)
const resolvedSumText = computed(() => sumText ?? messages.value.table.sum)

// 浅响应式纪律：props 源为深层 reactive，toRaw 剥代理保证事件载荷为原始行/列引用，
// 组件内部状态一律 shallowRef，不做整份数据深层转换。
const cols = computed<FitTableColumn[]>(() => toRaw(columns) ?? [])
const rowKeyOf = createRowKeyResolver(() => rowKey)

const sortState = shallowRef<FitTableSortState | null>(null)
// 当前行与选中集合均按稳定行键索引：同主键替换行对象后仍能定位/保持选中，
// 事件载荷始终取最新原始行引用（浅响应式纪律，不做深层转换）。
const currentKey = shallowRef<FitTableRowKey | null>(null)
const selectionMap = shallowRef(new Map<FitTableRowKey, FitTableRow>())
const controlledCurrentKey = computed<FitTableRowKey | null>(() => currentRowKey ?? null)
const activeCurrentKey = computed<FitTableRowKey | null>(
  () => controlledCurrentKey.value ?? currentKey.value,
)

const displayData = computed<FitTableRow[]>(() => {
  const rows = toRaw(data) ?? []
  const state = sortState.value
  if (!state) return rows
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

watch(
  () => defaultSort,
  (value) => {
    sortState.value = value ? { prop: value.prop, order: value.order } : null
  },
  { immediate: true },
)
/** number 归一 px，字符串原样透传。 */
function normalizeSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined
  return typeof value === 'number' ? `${value}px` : value
}

const rootClass = computed(() => [
  'fit-table',
  `fit-table--${size satisfies FitSize}`,
  { 'is-striped': stripe, 'is-bordered': border, 'is-fit': fit },
])
const rootStyle = computed(() => ({
  height: normalizeSize(height),
  maxHeight: normalizeSize(maxHeight),
}))

function colStyle(column: FitTableColumn) {
  return { width: normalizeSize(column.width), minWidth: normalizeSize(column.minWidth) }
}
// auto 布局下 col 的 width 仅是建议值，容器收窄时列会被压缩；th 的 min-width
// 参与列最小宽度计算，保证声明列宽不塌陷（表超宽走根 overflow 滚动）。
// is-fit（table-layout: fixed）分支不受影响：fixed 布局忽略单元格 min-width。
function thStyle(column: FitTableColumn) {
  return { minWidth: normalizeSize(column.minWidth ?? column.width) }
}
function cellClass(column: FitTableColumn) {
  return [
    'fit-table__cell',
    `fit-table__cell--${column.align ?? 'left'}`,
    column.className,
    column.cellClassName,
  ]
}
function headerClass(column: FitTableColumn) {
  return [
    'fit-table__header-cell',
    `fit-table__cell--${column.align ?? 'left'}`,
    { 'is-sortable': column.sortable },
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
function rowClass(row: FitTableRow, rowIndex: number) {
  const activeKey = activeCurrentKey.value
  return [
    'fit-table__row',
    {
      'is-current': highlightCurrentRow && activeKey !== null && rowKeyOf(row) === activeKey,
    },
    typeof rowClassName === 'string' ? rowClassName : rowClassName?.({ row, rowIndex }),
  ]
}
function rowStyleOf(row: FitTableRow, rowIndex: number) {
  return typeof rowStyle === 'function' ? rowStyle({ row, rowIndex }) : rowStyle
}
/** spanMethod 归一：缺省 1×1，元组/对象两种旧版契约。 */
function spanOf(row: FitTableRow, column: FitTableColumn, rowIndex: number, columnIndex: number) {
  const span = spanMethod?.({ row, column, rowIndex, columnIndex })
  if (!span) return { rowspan: 1, colspan: 1 }
  const [rowspan, colspan] = Array.isArray(span) ? span : [span.rowspan, span.colspan]
  return { rowspan, colspan }
}

/** spanMethod 每单元格只求值一次：按行预计算 span 并过滤 0 跨隐藏单元格，模板直接复用。 */
const bodyRows = computed(() =>
  displayData.value.map((row, rowIndex) => ({
    row,
    rowIndex,
    cells: cols.value
      .map((column, columnIndex) => ({
        column,
        span: spanOf(row, column, rowIndex, columnIndex),
      }))
      .filter(({ span }) => span.rowspan !== 0 && span.colspan !== 0),
  })),
)

const summaryValues = computed<(string | number)[]>(
  () => summaryMethod?.({ columns: cols.value, data: displayData.value }) ?? [],
)

/* ---------- 排序（单列，asc → desc → 取消 循环，取消不 emit，旧版契约） ---------- */
function onSort(column: FitTableColumn) {
  if (!column.sortable) return
  const state = sortState.value
  const next: FitTableSortState | null =
    state?.prop !== column.key
      ? { prop: column.key, order: 'ascending' }
      : state.order === 'ascending'
        ? { prop: column.key, order: 'descending' }
        : null
  sortState.value = next
  if (next) emit('sort', next.prop, next.order)
}

/** th 整格可点（旧版契约）：先广播 header-click，可排序列随即循环排序。 */
function onHeaderClick(column: FitTableColumn, event: MouseEvent) {
  emit('header-click', column, event)
  onSort(column)
}

/* ---------- 选择（按行键索引的 Map，保留原始行对象作为事件载荷） ---------- */
const selectionColumn = computed(() => cols.value.find((column) => column.type === 'selection'))
function isRowSelectable(row: FitTableRow, rowIndex: number): boolean {
  return selectionColumn.value?.selectable?.(row, rowIndex) ?? true
}
function isSelected(row: FitTableRow): boolean {
  return selectionMap.value.has(rowKeyOf(row))
}
const selectableRows = computed(() => displayData.value.filter(isRowSelectable))
const allSelected = computed(() => {
  const rows = selectableRows.value
  if (rows.length === 0) return false
  const map = selectionMap.value
  return rows.every((row) => map.has(rowKeyOf(row)))
})
const someSelected = computed(() => {
  if (allSelected.value) return false
  const map = selectionMap.value
  return selectableRows.value.some((row) => map.has(rowKeyOf(row)))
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
  emit('selection-change', [...next.values()])
  return true
}

function toggleRowSelection(row: FitTableRow, selected?: boolean) {
  const key = rowKeyOf(row)
  const rows = displayData.value
  const index = rows.findIndex((item) => rowKeyOf(item) === key)
  if (index < 0) return
  const target = rows[index]!
  const current = selectionMap.value
  const has = current.has(key)
  const next = selected ?? !has
  if (next === has) return
  if (next && !isRowSelectable(target, index)) return
  const single = selectionColumn.value?.multiple === false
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
  const next = new Map(selectionMap.value)
  if (allSelected.value) {
    for (const row of displayData.value) next.delete(rowKeyOf(row))
  } else {
    for (const row of selectableRows.value) next.set(rowKeyOf(row), row)
  }
  if (applySelection(next)) emit('select-all', [...next.values()])
}

function clearSelection() {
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

defineExpose({
  /** 设置单列排序（命令式入口，不重复 emit sort）。 */
  sort: (prop: string, order: FitTableSortOrder) => {
    sortState.value = { prop, order }
  },
  /** 清除排序。 */
  clearSort: () => {
    sortState.value = null
  },
  toggleRowSelection,
  clearSelection,
  toggleAllSelection,
  setCurrentRow,
})
</script>

<template>
  <div :class="rootClass" :style="rootStyle">
    <FitLoading :loading="loading" :text="loadingText">
      <table class="fit-table__table" :class="{ 'is-fit': fit }">
        <colgroup>
          <col v-for="column in cols" :key="column.key" :style="colStyle(column)" />
        </colgroup>
        <thead v-if="showHeader">
          <tr class="fit-table__header-row">
            <th
              v-for="(column, columnIndex) in cols"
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
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in bodyRows"
            :key="rowKeyOf(item.row)"
            :class="rowClass(item.row, item.rowIndex)"
            :style="rowStyleOf(item.row, item.rowIndex)"
            @click="onRowClick(item.row, item.rowIndex)"
            @dblclick="emit('row-dblclick', item.row, item.rowIndex)"
          >
            <td
              v-for="cell in item.cells"
              :key="cell.column.key"
              :class="cellClass(cell.column)"
              :rowspan="cell.span.rowspan"
              :colspan="cell.span.colspan"
              @click="emit('cell-click', item.row, cell.column, item.row[cell.column.key], $event)"
              @contextmenu="emit('row-contextmenu', item.row, cell.column, $event)"
            >
              <FitCheckbox
                v-if="cell.column.type === 'selection'"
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
              <slot v-else :row="item.row" :column="cell.column" :index="item.rowIndex">{{
                cell.column.type === 'index'
                  ? indexText(cell.column, item.rowIndex)
                  : textOf(item.row, cell.column)
              }}</slot>
            </td>
          </tr>
          <tr v-if="displayData.length === 0" class="fit-table__empty-row">
            <td class="fit-table__empty" :colspan="cols.length">
              <slot name="empty"><FitEmpty :description="resolvedEmptyText" /></slot>
            </td>
          </tr>
        </tbody>
        <tfoot v-if="showSummary && displayData.length > 0" class="fit-table__foot">
          <tr class="fit-table__summary-row">
            <td v-for="(column, columnIndex) in cols" :key="column.key" :class="cellClass(column)">
              <slot name="summary" :column="column" :columns="cols" :data="displayData">{{
                columnIndex === 0 ? resolvedSumText : String(summaryValues[columnIndex] ?? '')
              }}</slot>
            </td>
          </tr>
        </tfoot>
      </table>
    </FitLoading>
  </div>
</template>
