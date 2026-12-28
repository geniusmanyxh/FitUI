<script setup lang="ts" vapor>
import { computed, shallowRef } from 'vue'
import { FitButton } from '../../button/index'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48 },
  { key: 'id', label: '编号', width: 80 },
  { key: 'name', label: '姓名', minWidth: 120 },
  { key: 'city', label: '城市', width: 100 },
]
const allRows: FitTableRow[] = [
  { id: 1, name: '陈立', city: '杭州' },
  { id: 2, name: '林晚', city: '上海' },
  { id: 3, name: '赵一鸣', city: '北京' },
  { id: 4, name: '苏晴', city: '深圳' },
  { id: 5, name: '周童', city: '成都' },
  { id: 6, name: '顾宁', city: '武汉' },
]
const page = shallowRef(1)
const pageRows = computed(() => allRows.slice((page.value - 1) * 3, page.value * 3))
const selectedKeys = shallowRef<(string | number)[]>([1])
const selectionCount = shallowRef(0)

function onSelectionChange() {
  selectionCount.value++
}
function selectCrossPage() {
  selectedKeys.value = [1, 4]
}
function clearKeys() {
  selectedKeys.value = []
}
</script>

<template>
  <div class="table-controlled-selection-example" data-testid="table-controlled-selection-example">
    <FitTable
      v-model:selected-row-keys="selectedKeys"
      :data="pageRows"
      :columns="columns"
      row-key="id"
      data-testid="table-controlled-selection"
      @selection-change="onSelectionChange"
    />
    <div class="table-controlled-selection-example__actions">
      <FitButton
        size="sm"
        :variant="page === 1 ? 'solid' : 'outline'"
        color="primary"
        data-testid="controlled-page-1"
        @click="page = 1"
        >第 1 页</FitButton
      >
      <FitButton
        size="sm"
        :variant="page === 2 ? 'solid' : 'outline'"
        color="primary"
        data-testid="controlled-page-2"
        @click="page = 2"
        >第 2 页</FitButton
      >
      <FitButton size="sm" data-testid="controlled-select-cross" @click="selectCrossPage"
        >选中 1、4</FitButton
      >
      <FitButton size="sm" data-testid="controlled-clear" @click="clearKeys">清空</FitButton>
    </div>
    <span data-testid="table-controlled-selection-state"
      >keys：{{ selectedKeys.join(',') || '无' }} · selection-change ×{{ selectionCount }}</span
    >
  </div>
</template>

<style>
.table-controlled-selection-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 640px;
}
.table-controlled-selection-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
