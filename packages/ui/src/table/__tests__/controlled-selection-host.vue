<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：v-model:selectedRowKeys 受控选择与外部键集合更新
const props = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
  initialKeys?: (string | number)[]
}>()
const emit = defineEmits<{
  'selection-change': [rows: FitTableRow[]]
  select: [rows: FitTableRow[], row: FitTableRow]
  'select-all': [rows: FitTableRow[]]
  'update:selectedRowKeys': [keys: (string | number)[]]
}>()

const keys = ref<(string | number)[]>(props.initialKeys ?? [])
const table = ref<FitTableExpose | null>(null)

function setKeys(next: (string | number)[]) {
  keys.value = next
}
function clearSelection() {
  table.value?.clearSelection()
}
function toggleFirst(selected?: boolean) {
  const row = props.data?.[0]
  if (row) table.value?.toggleRowSelection(row, selected)
}
function toggleSecond(selected?: boolean) {
  const row = props.data?.[1]
  if (row) table.value?.toggleRowSelection(row, selected)
}
function toggleUnknown() {
  table.value?.toggleRowSelection({ id: 999, name: '不存在' })
}
function toggleAll() {
  table.value?.toggleAllSelection()
}
</script>

<template>
  <FitTable
    ref="table"
    v-model:selected-row-keys="keys"
    :data="props.data"
    :columns="props.columns"
    row-key="id"
    @selection-change="(rows) => emit('selection-change', rows)"
    @select="(rows, row) => emit('select', rows, row)"
    @select-all="(rows) => emit('select-all', rows)"
    @update:selected-row-keys="(next) => emit('update:selectedRowKeys', next)"
  />
  <span class="keys-state">{{ keys.join(',') }}</span>
  <button class="set-keys-13" type="button" @click="setKeys([1, 3])">set13</button>
  <button class="set-keys-empty" type="button" @click="setKeys([])">setEmpty</button>
  <button class="clear-selection" type="button" @click="clearSelection">clearSelection</button>
  <button class="toggle-first-true" type="button" @click="toggleFirst(true)">firstTrue</button>
  <button class="toggle-first-false" type="button" @click="toggleFirst(false)">firstFalse</button>
  <button class="toggle-second-true" type="button" @click="toggleSecond(true)">secondTrue</button>
  <button class="toggle-unknown" type="button" @click="toggleUnknown">unknown</button>
  <button class="toggle-all" type="button" @click="toggleAll">toggleAll</button>
</template>
