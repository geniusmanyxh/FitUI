<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48, fixed: 'left' },
  { key: 'id', label: '编号', width: 72, fixed: 'left' },
  { key: 'name', label: '姓名', width: 120 },
  { key: 'dept', label: '部门', width: 100 },
  { key: 'score', label: '绩效分', width: 100, align: 'right', sortable: true },
  { key: 'city', label: '城市', width: 90 },
  { key: 'email', label: '邮箱', width: 210 },
  { key: 'status', label: '状态', width: 90, fixed: 'right' },
]
const data: FitTableRow[] = Array.from({ length: 1000 }, (_, i) => ({
  id: i + 1,
  name: `用户 ${i + 1}`,
  dept: ['研发部', '设计部', '市场部'][i % 3],
  score: 60 + ((i * 37) % 40),
  city: ['杭州', '上海', '北京', '深圳'][i % 4],
  email: `user${i + 1}@example.com`,
  status: i % 2 === 0 ? '在职' : '休假',
}))
const selection = shallowRef<FitTableRow[]>([])
</script>

<template>
  <div class="table-virtual-example" data-testid="table-virtual-example">
    <FitTable
      :data="data"
      :columns="columns"
      row-key="id"
      virtual
      :row-height="40"
      :height="320"
      data-testid="table-virtual"
      @selection-change="selection = $event"
    />
    <span data-testid="table-virtual-state"
      >共 1000 行 · 固定行高 40px · 已选：{{
        selection.map((row) => row.name).join('、') || '无'
      }}</span
    >
  </div>
</template>

<style>
.table-virtual-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 720px;
}
</style>
