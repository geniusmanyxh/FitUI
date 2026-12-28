<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48, fixed: 'left' },
  { key: 'id', label: '编号', width: 72, fixed: 'left' },
  { key: 'name', label: '姓名', width: 110, fixed: 'left' },
  { key: 'dept', label: '部门', width: 120 },
  { key: 'role', label: '职位', width: 140 },
  { key: 'city', label: '城市', width: 100 },
  { key: 'email', label: '邮箱', width: 220 },
  { key: 'phone', label: '电话', width: 150 },
  { key: 'status', label: '状态', width: 100 },
  { key: 'action', label: '操作', width: 100, fixed: 'right' },
]
const data: FitTableRow[] = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  name: ['陈立', '林晚', '赵一鸣', '苏晴', '周童', '顾宁'][i],
  dept: ['研发部', '设计部', '市场部'][i % 3],
  role: ['前端工程师', '产品经理', '销售经理', '设计师', '后端工程师', '运营专员'][i],
  city: ['杭州', '上海', '北京', '深圳', '成都', '武汉'][i],
  email: `user${i + 1}@example.com`,
  phone: `1380000000${i + 1}`,
  status: i % 2 === 0 ? '在职' : '休假',
  action: '查看',
}))
const selection = shallowRef<FitTableRow[]>([])
</script>

<template>
  <div class="table-fixed-columns-example" data-testid="table-fixed-columns-example">
    <div class="table-fixed-columns-example__scroll">
      <FitTable
        :data="data"
        :columns="columns"
        row-key="id"
        data-testid="table-fixed-columns"
        @selection-change="selection = $event"
      />
    </div>
    <span data-testid="table-fixed-columns-state"
      >已选：{{ selection.map((row) => row.name).join('、') || '无' }}</span
    >
  </div>
</template>

<style>
.table-fixed-columns-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.table-fixed-columns-example__scroll {
  max-width: 100%;
}
</style>
