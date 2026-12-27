<script setup lang="ts" vapor>
import { ref, shallowRef, watch } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：shallowRef 数据刷新契约、受控/非受控当前行与命令式选择入口
const {
  data = [],
  columns = [],
  rowKey = undefined,
  highlightCurrentRow = false,
  currentRowKey = undefined,
} = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
  rowKey?: string
  highlightCurrentRow?: boolean
  currentRowKey?: string | number
}>()
const emit = defineEmits<{
  'selection-change': [rows: FitTableRow[]]
  select: [rows: FitTableRow[], row: FitTableRow]
  'select-all': [rows: FitTableRow[]]
  'row-click': [row: FitTableRow, index: number]
  'rows-change': [rows: FitTableRow[]]
}>()

const rows = shallowRef<FitTableRow[]>(data)
const table = ref<FitTableExpose | null>(null)

watch(
  () => data,
  (next) => {
    rows.value = next
  },
)

function onSelectionChange(next: FitTableRow[]) {
  emit('selection-change', next)
}
function onSelect(next: FitTableRow[], row: FitTableRow) {
  emit('select', next, row)
}
function onSelectAll(next: FitTableRow[]) {
  emit('select-all', next)
}
function onRowClick(row: FitTableRow, index: number) {
  emit('row-click', row, index)
}

function refreshSameKeys() {
  rows.value = rows.value.map((row) => ({ ...row, name: `${String(row.name)}*` }))
  emit('rows-change', rows.value)
}
function appendRow() {
  rows.value = [...rows.value, { id: 4, name: '赵六', age: 22, address: '成都市' }]
  emit('rows-change', rows.value)
}
function clearRows() {
  rows.value = []
  emit('rows-change', rows.value)
}
function reloadRows() {
  rows.value = data.map((row) => ({ ...row }))
  emit('rows-change', rows.value)
}
function setCurrentFirst() {
  table.value?.setCurrentRow(rows.value[0] ?? null)
}
function setCurrentNull() {
  table.value?.setCurrentRow(null)
}
function toggleFirst(selected?: boolean) {
  const row = rows.value[0]
  if (row) table.value?.toggleRowSelection(row, selected)
}
function toggleSecond(selected?: boolean) {
  const row = rows.value[1]
  if (row) table.value?.toggleRowSelection(row, selected)
}
function toggleOriginalFirst(selected?: boolean) {
  const row = data[0]
  if (row) table.value?.toggleRowSelection(row, selected)
}
function toggleAll() {
  table.value?.toggleAllSelection()
}
function clearSelection() {
  table.value?.clearSelection()
}
</script>

<template>
  <FitTable
    ref="table"
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :highlight-current-row="highlightCurrentRow"
    :current-row-key="currentRowKey"
    @selection-change="onSelectionChange"
    @select="onSelect"
    @select-all="onSelectAll"
    @row-click="onRowClick"
  />
  <button class="refresh-same-keys" type="button" @click="refreshSameKeys">refresh</button>
  <button class="append-row" type="button" @click="appendRow">append</button>
  <button class="clear-rows" type="button" @click="clearRows">clearRows</button>
  <button class="reload-rows" type="button" @click="reloadRows">reloadRows</button>
  <button class="set-current-first" type="button" @click="setCurrentFirst">setCurrentFirst</button>
  <button class="set-current-null" type="button" @click="setCurrentNull">setCurrentNull</button>
  <button class="toggle-first-true" type="button" @click="toggleFirst(true)">
    toggleFirstTrue
  </button>
  <button class="toggle-first-false" type="button" @click="toggleFirst(false)">
    toggleFirstFalse
  </button>
  <button class="toggle-first" type="button" @click="toggleFirst()">toggleFirst</button>
  <button class="toggle-second-true" type="button" @click="toggleSecond(true)">
    toggleSecondTrue
  </button>
  <button class="toggle-second-false" type="button" @click="toggleSecond(false)">
    toggleSecondFalse
  </button>
  <button class="toggle-original-first-false" type="button" @click="toggleOriginalFirst(false)">
    toggleOriginalFirstFalse
  </button>
  <button class="toggle-all" type="button" @click="toggleAll">toggleAll</button>
  <button class="clear-selection" type="button" @click="clearSelection">clearSelection</button>
</template>
