<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'expand', type: 'expand', width: 48 },
  { key: 'id', label: '编号', width: 80 },
  { key: 'customer', label: '客户', minWidth: 120 },
  { key: 'amount', label: '金额', width: 110, align: 'right' },
  { key: 'status', label: '状态', width: 100 },
]
const data: FitTableRow[] = [
  { id: 1, customer: '星河科技', amount: 3200, status: '待付款', note: '需在 24 小时内确认合同' },
  { id: 2, customer: '云杉设计', amount: 1800, status: '已付款', note: '已开具电子发票' },
  { id: 3, customer: '远山制造', amount: 5600, status: '待发货', note: '分两批出库' },
  { id: 4, customer: '青禾贸易', amount: 900, status: '已取消', note: '客户主动取消' },
]
const expandedKeys = shallowRef<(string | number)[]>([])
const expandCount = shallowRef(0)
const lastExpand = shallowRef('')

function onExpandChange(_keys: (string | number)[], row: FitTableRow, expanded: boolean) {
  expandCount.value++
  lastExpand.value = `${String(row.id)}:${expanded ? '展开' : '收起'}`
}
function rowExpandable(row: FitTableRow) {
  return row.status !== '已取消'
}
</script>

<template>
  <div class="table-expand-example" data-testid="table-expand-example">
    <FitTable
      v-model:expanded-row-keys="expandedKeys"
      :data="data"
      :columns="columns"
      row-key="id"
      :row-expandable="rowExpandable"
      data-testid="table-expand"
      @expand-change="onExpandChange"
    >
      <template #expand="{ row, index }">
        <div class="table-expand-example__detail" data-testid="table-expand-detail">
          第 {{ index + 1 }} 行 · {{ row.customer }} · 备注：{{ row.note }}
        </div>
      </template>
    </FitTable>
    <span data-testid="table-expand-state"
      >展开键：{{ expandedKeys.join(',') || '无' }} · expand-change ×{{ expandCount }} · 最近：{{
        lastExpand || '无'
      }}</span
    >
  </div>
</template>

<style>
.table-expand-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 720px;
}
.table-expand-example__detail {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
</style>
