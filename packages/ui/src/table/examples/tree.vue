<script setup lang="ts" vapor>
import { onUnmounted, shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow, FitTableTreeConfig } from '../types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48 },
  { key: 'name', label: '组织', minWidth: 180 },
  { key: 'owner', label: '负责人', width: 110 },
  { key: 'headcount', label: '人数', width: 90, align: 'right' },
]
const data: FitTableRow[] = [
  {
    id: 1,
    name: '研发中心',
    owner: '陈立',
    headcount: 42,
    children: [
      { id: 11, name: '前端组', owner: '林晚', headcount: 12 },
      { id: 12, name: '后端组', owner: '赵一鸣', headcount: 18 },
    ],
  },
  { id: 2, name: '市场中心', owner: '苏晴', headcount: 16, hasChildren: true },
  { id: 3, name: '设计中心', owner: '周童', headcount: 8 },
]
const pendingLoads = new Map<ReturnType<typeof setTimeout>, () => void>()
onUnmounted(() => {
  for (const [timer, cancel] of pendingLoads) {
    clearTimeout(timer)
    cancel()
  }
  pendingLoads.clear()
})
const tree: FitTableTreeConfig = {
  lazy: true,
  load: (row) =>
    new Promise<FitTableRow[]>((resolve) => {
      const timer = setTimeout(() => {
        pendingLoads.delete(timer)
        resolve([
          {
            id: Number(row.id) * 10 + 1,
            name: `${String(row.name)}一组`,
            owner: '顾宁',
            headcount: 6,
          },
          {
            id: Number(row.id) * 10 + 2,
            name: `${String(row.name)}二组`,
            owner: '周童',
            headcount: 4,
          },
        ])
      }, 250)
      pendingLoads.set(timer, () => resolve([]))
    }),
}
const expandedKeys = shallowRef<(string | number)[]>([])
const expandCount = shallowRef(0)
const selection = shallowRef<FitTableRow[]>([])

function onExpandChange() {
  expandCount.value++
}
</script>

<template>
  <div class="table-tree-example" data-testid="table-tree-example">
    <FitTable
      v-model:expanded-row-keys="expandedKeys"
      :data="data"
      :columns="columns"
      row-key="id"
      :tree="tree"
      data-testid="table-tree"
      @expand-change="onExpandChange"
      @selection-change="selection = $event"
    />
    <span data-testid="table-tree-state"
      >展开键：{{ expandedKeys.join(',') || '无' }} · expand-change ×{{ expandCount }} · 已选：{{
        selection.map((row) => row.name).join('、') || '无'
      }}</span
    >
  </div>
</template>

<style>
.table-tree-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 720px;
}
</style>
