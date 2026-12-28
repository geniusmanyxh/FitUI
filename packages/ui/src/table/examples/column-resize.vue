<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableColumnResizePayload, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'id', label: '编号', width: 80 },
  { key: 'name', label: '姓名', width: 160, minWidth: 100, resizable: true },
  { key: 'role', label: '职位', width: 140, minWidth: 80, resizable: true },
  { key: 'city', label: '城市', width: 120, resizable: true },
]
const data: FitTableRow[] = [
  { id: 1, name: '陈立', role: '前端工程师', city: '杭州' },
  { id: 2, name: '林晚', role: '产品经理', city: '上海' },
  { id: 3, name: '赵一鸣', role: '后端工程师', city: '北京' },
  { id: 4, name: '苏晴', role: '设计师', city: '深圳' },
]
const lastResize = shallowRef<FitTableColumnResizePayload | null>(null)
const resizeCount = shallowRef(0)

function onColumnResize(payload: FitTableColumnResizePayload) {
  lastResize.value = payload
  resizeCount.value++
}
</script>

<template>
  <div class="table-column-resize-example" data-testid="table-column-resize-example">
    <FitTable
      :data="data"
      :columns="columns"
      row-key="id"
      data-testid="table-column-resize"
      @column-resize="onColumnResize"
    />
    <span data-testid="table-column-resize-state"
      >最近调整：{{ lastResize ? `${lastResize.key} → ${lastResize.width}px` : '无' }} · 事件 ×{{
        resizeCount
      }}</span
    >
  </div>
</template>

<style>
.table-column-resize-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 720px;
}
</style>
