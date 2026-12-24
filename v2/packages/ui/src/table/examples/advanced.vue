<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitTable } from '../index'
import type { FitTableColumn, FitTableRow, FitTableSpan } from '../types'

// 排序/表头点击计数：供 e2e 断言 th 整格与内部按钮均单次触发（不双发）
const sortCount = shallowRef(0)
const headerClickCount = shallowRef(0)

const sortColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', minWidth: 110 },
  { key: 'score', label: '绩效分', width: 110, align: 'right', sortable: true },
]
const mergeColumns: FitTableColumn[] = [
  { key: 'idx', type: 'index', label: '#', width: 56 },
  { key: 'name', label: '姓名', minWidth: 110 },
  { key: 'dept', label: '部门', minWidth: 100 },
  { key: 'score', label: '绩效分', width: 110, align: 'right' },
]
const data: FitTableRow[] = [
  { id: 1, name: '陈立', dept: '研发部', score: 92 },
  { id: 2, name: '林晚', dept: '研发部', score: 88 },
  { id: 3, name: '赵一鸣', dept: '设计部', score: 95 },
  { id: 4, name: '苏晴', dept: '市场部', score: 81 },
]

// 前两行同部门：首行纵向合并 2 行，次行隐藏（旧版 span-method 契约）
function spanMethod({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) {
  if (columnIndex !== 2) return undefined
  const span: FitTableSpan = rowIndex === 0 ? [2, 1] : rowIndex === 1 ? [0, 0] : [1, 1]
  return span
}
function summaryMethod({ data: rows }: { data: FitTableRow[] }) {
  const total = rows.reduce((sum, row) => sum + Number(row.score ?? 0), 0)
  return ['', '', '平均分', (total / rows.length).toFixed(1)]
}
</script>

<template>
  <div class="table-advanced-example">
    <FitTable
      :data="data"
      :columns="sortColumns"
      row-key="id"
      :default-sort="{ prop: 'score', order: 'descending' }"
      data-testid="table-advanced-sort"
      @sort="sortCount++"
      @header-click="headerClickCount++"
    />
    <span data-testid="table-advanced-events"
      >sort ×{{ sortCount }} · header-click ×{{ headerClickCount }}</span
    >
    <FitTable
      :data="data"
      :columns="mergeColumns"
      row-key="id"
      border
      :span-method="spanMethod"
      show-summary
      :summary-method="summaryMethod"
      data-testid="table-advanced-merge"
    />
    <FitTable
      :data="[]"
      :columns="sortColumns"
      empty-text="没有符合条件的记录"
      data-testid="table-advanced-empty"
    />
  </div>
</template>

<style>
.table-advanced-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}
</style>
