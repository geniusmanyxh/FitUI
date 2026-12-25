<script setup lang="ts" vapor>
// 场景 8（跨组件组合）：Table 排序/选择/分页 —— 受控组合：
// 外层维护排序态对全量数据排序后切片（排序跨页生效，而非仅当前页），
// 选择经 row-key 跨页保留，sizes 切换重算切片且页码保持。
import { computed, shallowRef } from 'vue'
import { FitPagination } from '../../../../../packages/ui/src/pagination/index'
import { FitTable } from '../../../../../packages/ui/src/table/index'
import type { FitTableColumn, FitTableRow } from '../../../../../packages/ui/src/table/types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48 },
  { key: 'id', label: '编号', width: 70 },
  { key: 'name', label: '名称', minWidth: 120 },
  { key: 'value', label: '数值', width: 100, sortable: true, align: 'right' },
]
const allRows: FitTableRow[] = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: `记录 ${i + 1}`,
  value: (i + 1) * 7,
}))

const sortProp = shallowRef<string>('')
const sortOrder = shallowRef<string>('')
const currentPage = shallowRef(1)
const pageSize = shallowRef(5)
const selection = shallowRef<FitTableRow[]>([])

// 外部排序作用于全量数据：排序结果跨页一致（Table 内部排序仅当前页）
const sortedRows = computed(() => {
  if (!sortProp.value || !sortOrder.value) return allRows
  const factor = sortOrder.value === 'ascending' ? 1 : -1
  return [...allRows].sort(
    (a, b) => (Number(a[sortProp.value]) - Number(b[sortProp.value])) * factor,
  )
})
const pageRows = computed(() =>
  sortedRows.value.slice(
    (currentPage.value - 1) * pageSize.value,
    currentPage.value * pageSize.value,
  ),
)

function onSort(prop: string, order: string) {
  sortProp.value = prop
  sortOrder.value = order
}
</script>

<template>
  <div class="ig-tp">
    <FitTable
      :data="pageRows"
      :columns="columns"
      row-key="id"
      data-testid="ig-tp-table"
      @selection-change="selection = $event"
      @sort="onSort"
    />
    <FitPagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :total="allRows.length"
      :page-size-options="[5, 10, 20]"
      :layout="['prev', 'pager', 'next', 'sizes', 'total']"
      background
      data-testid="ig-tp-pagination"
    />
    <span data-testid="ig-tp-selection">已选：{{ selection.map((r) => r.name).join('、') }}</span>
    <span data-testid="ig-tp-state"
      >第 {{ currentPage }} 页 / 每页 {{ pageSize }} 条 / {{ sortOrder || '未排序' }}</span
    >
  </div>
</template>

<style>
.ig-tp {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
</style>
