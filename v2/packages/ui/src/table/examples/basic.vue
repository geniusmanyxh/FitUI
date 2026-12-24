<script setup lang="ts" vapor>
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  stripe = false,
  border = false,
  size = 'md',
  showHeader = true,
} = defineProps<{
  stripe?: boolean
  border?: boolean
  size?: 'sm' | 'md' | 'lg'
  showHeader?: boolean
}>()

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', minWidth: 120 },
  { key: 'age', label: '年龄', width: 90, align: 'center' },
  { key: 'city', label: '城市' },
]
const data: FitTableRow[] = [
  { id: 1, name: '陈立', age: 28, city: '杭州' },
  { id: 2, name: '林晚', age: 32, city: '上海' },
  { id: 3, name: '赵一鸣', age: 24, city: '北京' },
  { id: 4, name: '苏晴', age: 29, city: '深圳' },
]
</script>

<template>
  <FitTable
    :data="data"
    :columns="columns"
    row-key="id"
    :stripe="stripe"
    :border="border"
    :size="size"
    :show-header="showHeader"
    data-testid="table-basic"
  />
</template>
