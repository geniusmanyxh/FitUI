<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：跨页/未知行键/命令式排序与当前行入口
const {
  data = [],
  columns = [],
  rowKey = undefined,
  highlightCurrentRow = false,
} = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
  rowKey?: string
  highlightCurrentRow?: boolean
}>()
const emit = defineEmits<{
  'selection-change': [rows: FitTableRow[]]
  'select-all': [rows: FitTableRow[]]
}>()

const table = ref<FitTableExpose | null>(null)

function toggleUnknown() {
  table.value?.toggleRowSelection({ id: 999, name: '不存在' })
}
function toggleAll() {
  table.value?.toggleAllSelection()
}
function clearSelection() {
  table.value?.clearSelection()
}
function setCurrentUnknown() {
  table.value?.setCurrentRow({ id: 999, name: '不存在' })
}
function setCurrentFirst() {
  table.value?.setCurrentRow(data[0] ?? null)
}
function sortAge(order: 'ascending' | 'descending') {
  table.value?.sort('age', order)
}
function clearSort() {
  table.value?.clearSort()
}
</script>

<template>
  <FitTable
    ref="table"
    :data="data"
    :columns="columns"
    :row-key="rowKey"
    :highlight-current-row="highlightCurrentRow"
    @selection-change="(rows) => emit('selection-change', rows)"
    @select-all="(rows) => emit('select-all', rows)"
  />
  <button class="toggle-unknown" type="button" @click="toggleUnknown">toggleUnknown</button>
  <button class="toggle-all" type="button" @click="toggleAll">toggleAll</button>
  <button class="clear-selection" type="button" @click="clearSelection">clearSelection</button>
  <button class="set-current-unknown" type="button" @click="setCurrentUnknown">
    setCurrentUnknown
  </button>
  <button class="set-current-first" type="button" @click="setCurrentFirst">setCurrentFirst</button>
  <button class="sort-asc" type="button" @click="sortAge('ascending')">sortAsc</button>
  <button class="sort-desc" type="button" @click="sortAge('descending')">sortDesc</button>
  <button class="clear-sort" type="button" @click="clearSort">clearSort</button>
</template>
