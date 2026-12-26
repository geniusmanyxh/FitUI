<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48, selectable: (row) => row.age !== 17 },
  { key: 'name', label: '姓名', minWidth: 120 },
  { key: 'age', label: '年龄', width: 90, align: 'center' },
  { key: 'city', label: '城市' },
]
const singleColumns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48, multiple: false },
  { key: 'name', label: '姓名', minWidth: 120 },
  { key: 'city', label: '城市' },
]
const data: FitTableRow[] = [
  { id: 1, name: '陈立', age: 28, city: '杭州' },
  { id: 2, name: '林晚', age: 32, city: '上海' },
  { id: 3, name: '周童', age: 17, city: '北京' },
  { id: 4, name: '苏晴', age: 29, city: '深圳' },
]

const selection = shallowRef<FitTableRow[]>([])
const single = shallowRef<FitTableRow[]>([])
</script>

<template>
  <div class="table-selection-example">
    <FitTable
      :data="data"
      :columns="columns"
      row-key="id"
      data-testid="table-selection-multi"
      @selection-change="selection = $event"
    />
    <span data-testid="table-selection-state"
      >已选：{{ selection.map((r) => r.name).join('、') }}</span
    >

    <FitTable
      :data="data"
      :columns="singleColumns"
      row-key="id"
      data-testid="table-selection-single"
      @selection-change="single = $event"
    />
    <span data-testid="table-selection-single-state"
      >单选：{{ single.map((r) => r.name).join('、') }}</span
    >
  </div>
</template>

<style>
.table-selection-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
</style>
