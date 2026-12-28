<script setup lang="ts" vapor>
import { onUnmounted, shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow, FitTableSortState } from '../types'

const columns: FitTableColumn[] = [
  { key: 'id', label: '编号', width: 80 },
  { key: 'customer', label: '客户', minWidth: 120 },
  { key: 'amount', label: '金额', width: 120, align: 'right', sortable: true },
  { key: 'status', label: '状态', width: 100 },
]
const initialRows: FitTableRow[] = [
  { id: 1, customer: '星河科技', amount: 3200, status: '待付款' },
  { id: 2, customer: '云杉设计', amount: 1800, status: '已付款' },
  { id: 3, customer: '远山制造', amount: 5600, status: '待发货' },
  { id: 4, customer: '青禾贸易', amount: 900, status: '已完成' },
]
const rows = shallowRef<FitTableRow[]>(initialRows)
const sortState = shallowRef<FitTableSortState | null>(null)
const loading = shallowRef(false)
const sortCount = shallowRef(0)
const requestCount = shallowRef(0)
let requestToken = 0
let timer: ReturnType<typeof setTimeout> | null = null

function clearTimer() {
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}
onUnmounted(clearTimer)

// 模拟服务端排序：remoteSort 下组件不本地重排，由业务按 sort-change 更新数据
function onSortChange(state: FitTableSortState | null) {
  sortState.value = state
  requestCount.value++
  requestToken++
  const token = requestToken
  clearTimer()
  if (!state) {
    rows.value = initialRows
    loading.value = false
    return
  }
  loading.value = true
  timer = setTimeout(() => {
    timer = null
    if (token !== requestToken) return
    const factor = state.order === 'ascending' ? 1 : -1
    rows.value = [...initialRows].sort(
      (a, b) => (Number(a[state.prop]) - Number(b[state.prop])) * factor,
    )
    loading.value = false
  }, 300)
}
</script>

<template>
  <div class="table-remote-sort-example" data-testid="table-remote-sort-example">
    <FitTable
      :data="rows"
      :columns="columns"
      row-key="id"
      remote-sort
      :loading="loading"
      data-testid="table-remote-sort"
      @sort="sortCount++"
      @sort-change="onSortChange"
    />
    <span data-testid="table-remote-sort-state"
      >排序：{{ sortState ? `${sortState.prop} ${sortState.order}` : '未排序' }} · sort ×{{
        sortCount
      }}
      · 请求 ×{{ requestCount }}</span
    >
  </div>
</template>

<style>
.table-remote-sort-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 640px;
}
</style>
