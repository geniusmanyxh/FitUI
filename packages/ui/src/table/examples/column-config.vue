<script setup lang="ts" vapor>
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'
import { FitButton } from '../../button/index'
import { FitCheckbox } from '../../checkbox/index'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

const STORAGE_KEY = 'fit-table-column-config'
const baseColumns: FitTableColumn[] = [
  { key: 'id', label: '编号', width: 80 },
  { key: 'name', label: '姓名', width: 120 },
  { key: 'dept', label: '部门', width: 120 },
  { key: 'email', label: '邮箱', width: 200, hidden: true },
  { key: 'city', label: '城市', width: 100 },
]
const data: FitTableRow[] = [
  { id: 1, name: '陈立', dept: '研发部', email: 'chenli@example.com', city: '杭州' },
  { id: 2, name: '林晚', dept: '设计部', email: 'linwan@example.com', city: '上海' },
  { id: 3, name: '赵一鸣', dept: '市场部', email: 'zhaoym@example.com', city: '北京' },
]
const tableRef = useTemplateRef<FitTableExpose>('table')
const visible = shallowRef<Record<string, boolean>>({
  id: true,
  name: true,
  dept: true,
  email: false,
  city: true,
})
const order = shallowRef<string[]>(['id', 'name', 'dept', 'email', 'city'])
const visibleKeys = computed(() => order.value.filter((key) => visible.value[key]))

function applyState() {
  const table = tableRef.value
  if (!table) return
  for (const column of baseColumns) {
    table.setColumnVisible(column.key, visible.value[column.key] ?? true)
  }
  table.setColumnOrder(order.value)
}
function persist() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ visible: visible.value, order: order.value }),
    )
  } catch {
    // 存储不可用时仅保留当前会话状态
  }
}
function toggleColumn(key: string, value: boolean) {
  visible.value = { ...visible.value, [key]: value }
  tableRef.value?.setColumnVisible(key, value)
  persist()
}
function setOrder(keys: string[]) {
  order.value = keys
  tableRef.value?.setColumnOrder(keys)
  persist()
}
function resetConfig() {
  visible.value = { id: true, name: true, dept: true, email: false, city: true }
  order.value = ['id', 'name', 'dept', 'email', 'city']
  applyState()
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略存储不可用
  }
}
onMounted(() => {
  if (typeof window === 'undefined') return
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return
    const record = parsed as { visible?: unknown; order?: unknown }
    if (typeof record.visible === 'object' && record.visible !== null) {
      const next: Record<string, boolean> = { ...visible.value }
      for (const column of baseColumns) {
        const value = (record.visible as Record<string, unknown>)[column.key]
        if (typeof value === 'boolean') next[column.key] = value
      }
      visible.value = next
    }
    if (Array.isArray(record.order)) {
      const nextOrder = record.order.filter((key): key is string => typeof key === 'string')
      if (nextOrder.length > 0) order.value = nextOrder
    }
    applyState()
  } catch {
    // 忽略损坏的持久化数据
  }
})
</script>

<template>
  <div class="table-column-config-example" data-testid="table-column-config-example">
    <div class="table-column-config-example__controls">
      <span
        v-for="column in baseColumns"
        :key="column.key"
        class="table-column-config-example__toggle"
        :data-testid="`column-config-toggle-${column.key}`"
      >
        <FitCheckbox
          :model-value="visible[column.key] ?? true"
          @update:model-value="(value: unknown) => toggleColumn(column.key, Boolean(value))"
          >{{ column.label }}</FitCheckbox
        >
      </span>
    </div>
    <div class="table-column-config-example__actions">
      <FitButton
        size="sm"
        data-testid="column-config-order-default"
        @click="setOrder(['id', 'name', 'dept', 'email', 'city'])"
        >默认顺序</FitButton
      >
      <FitButton
        size="sm"
        data-testid="column-config-order-name"
        @click="setOrder(['name', 'id', 'dept', 'email', 'city'])"
        >姓名优先</FitButton
      >
      <FitButton
        size="sm"
        data-testid="column-config-order-city"
        @click="setOrder(['city', 'id', 'name', 'dept', 'email'])"
        >城市前置</FitButton
      >
      <FitButton size="sm" data-testid="column-config-reset" @click="resetConfig">重置</FitButton>
    </div>
    <FitTable
      ref="table"
      :data="data"
      :columns="baseColumns"
      row-key="id"
      data-testid="table-column-config"
    />
    <span data-testid="table-column-config-state"
      >可见：{{ visibleKeys.join(',') || '无' }} · 顺序：{{ order.join(' > ') }}</span
    >
  </div>
</template>

<style>
.table-column-config-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 720px;
}
.table-column-config-example__controls,
.table-column-config-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.table-column-config-example__toggle {
  display: inline-flex;
}
</style>
