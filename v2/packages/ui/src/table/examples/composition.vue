<script setup lang="ts" vapor>
import { computed, shallowRef } from 'vue'
import { FitPagination } from '../../pagination/index'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'id', label: '编号', width: 80 },
  { key: 'name', label: '名称', minWidth: 140 },
  { key: 'value', label: '数值', width: 110, align: 'right' },
]
const allRows: FitTableRow[] = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: `记录 ${i + 1}`,
  value: (i + 1) * 7,
}))

// 受控组合：分页切片在外层完成，FitTable 只消费当前页数据（不内置分页数据源）
const currentPage = shallowRef(1)
const pageSize = shallowRef(5)
const pageRows = computed(() =>
  allRows.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value),
)
</script>

<template>
  <div class="table-composition-example">
    <FitTable :data="pageRows" :columns="columns" row-key="id" data-testid="table-composition" />
    <FitPagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :total="allRows.length"
      :page-size-options="[5, 10, 20]"
      :layout="['prev', 'pager', 'next', 'sizes', 'total']"
      background
      data-testid="table-composition-pagination"
    />
    <span data-testid="table-composition-state"
      >第 {{ currentPage }} 页 / 每页 {{ pageSize }} 条</span
    >
  </div>
</template>

<style>
.table-composition-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
</style>
