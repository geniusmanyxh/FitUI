<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：经模板 ref 驱动 FitTable 的 defineExpose 方法集
const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection' },
  { key: 'name', label: '姓名' },
  { key: 'age', label: '年龄', sortable: true },
]
const data: FitTableRow[] = [
  { id: 1, name: '张三', age: 25 },
  { id: 2, name: '李四', age: 30 },
  { id: 3, name: '王五', age: 28 },
]
const table = ref<FitTableExpose | null>(null)
const selectionCount = ref(0)
function onSelection(rows: FitTableRow[]) {
  selectionCount.value = rows.length
}
</script>

<template>
  <FitTable
    ref="table"
    :data="data"
    :columns="columns"
    row-key="id"
    highlight-current-row
    @selection-change="onSelection"
  />
  <button class="sort-asc" @click="table?.sort('age', 'ascending')">asc</button>
  <button class="sort-desc" @click="table?.sort('age', 'descending')">desc</button>
  <button class="clear-sort" @click="table?.clearSort()">clearSort</button>
  <button class="toggle-row" @click="table?.toggleRowSelection(data[0]!)">toggleRow</button>
  <button class="toggle-all" @click="table?.toggleAllSelection()">toggleAll</button>
  <button class="clear-selection" @click="table?.clearSelection()">clearSelection</button>
  <button class="set-current" @click="table?.setCurrentRow(data[1]!)">setCurrent</button>
  <button class="unset-current" @click="table?.setCurrentRow(null)">unsetCurrent</button>
  <span class="selection-count">{{ selectionCount }}</span>
</template>
