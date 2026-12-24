<script setup lang="ts" vapor>
// C09 分片：Table 排序/选择/合并/空态 + Pagination 矩阵。
// 主题由外层 app.vue 驱动；数据规模克制（3-4 行）避免截图超长。
import { onMounted, shallowRef, useTemplateRef } from 'vue'
import { FitPagination, FitTable } from '@geniusmanyxh/fit-ui'
import type { FitTableColumn, FitTableRow, FitTableSpan } from '@geniusmanyxh/fit-ui'

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', minWidth: 100 },
  { key: 'score', label: '绩效分', width: 110, align: 'right', sortable: true },
  { key: 'city', label: '城市', width: 100 },
]
const rows: FitTableRow[] = [
  { id: 1, name: '陈立', score: 92, city: '杭州' },
  { id: 2, name: '林晚', score: 88, city: '上海' },
  { id: 3, name: '赵一鸣', score: 95, city: '北京' },
]

const selectionColumns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48 },
  { key: 'name', label: '姓名', minWidth: 100 },
  { key: 'city', label: '城市', width: 100 },
]
const selectionTable = useTemplateRef<{ toggleRowSelection: (row: FitTableRow) => void }>(
  'selection-table',
)
// 摆拍半选态：首行选中 → 表头 indeterminate（确定性，供视觉基准）
onMounted(() => selectionTable.value?.toggleRowSelection(rows[0]!))

const mergeColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', minWidth: 100 },
  { key: 'dept', label: '部门', width: 110 },
  { key: 'score', label: '绩效分', width: 110, align: 'right' },
]
function spanMethod({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) {
  if (columnIndex !== 1) return undefined
  const span: FitTableSpan = rowIndex === 0 ? [2, 1] : rowIndex === 1 ? [0, 0] : [1, 1]
  return span
}
function summaryMethod({ data }: { data: FitTableRow[] }) {
  return ['', '合计', data.reduce((sum, row) => sum + Number(row.score ?? 0), 0)]
}

const page = shallowRef(3)
const pageSize = shallowRef(20)
</script>

<template>
  <div data-testid="gallery-c09">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Table 排序 × 外观</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">排序</span>
        <div class="c09-table-cell">
          <FitTable
            :data="rows"
            :columns="columns"
            row-key="id"
            :default-sort="{ prop: 'score', order: 'descending' }"
            data-testid="gallery-table-sort"
          />
        </div>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">stripe / border</span>
        <div class="c09-table-cell">
          <FitTable :data="rows" :columns="columns" row-key="id" stripe />
        </div>
        <div class="c09-table-cell">
          <FitTable :data="rows" :columns="columns" row-key="id" border size="sm" />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Table 选择 / 合并 / 空态</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">半选</span>
        <div class="c09-table-cell">
          <FitTable
            ref="selection-table"
            :data="rows"
            :columns="selectionColumns"
            row-key="id"
            data-testid="gallery-table-selection"
          />
        </div>
        <span class="fit-gallery__label">合并+合计</span>
        <div class="c09-table-cell">
          <FitTable
            :data="rows"
            :columns="mergeColumns"
            row-key="id"
            border
            :span-method="spanMethod"
            show-summary
            :summary-method="summaryMethod"
            data-testid="gallery-table-merge"
          />
        </div>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">空态</span>
        <div class="c09-table-cell">
          <FitTable :data="[]" :columns="columns" data-testid="gallery-table-empty" />
        </div>
        <span class="fit-gallery__label">加载</span>
        <div class="c09-table-cell">
          <FitTable :data="rows" :columns="columns" row-key="id" loading loading-text="加载中" />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Pagination 矩阵</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">默认</span>
        <FitPagination
          :total="100"
          :layout="['prev', 'pager', 'next']"
          data-testid="gallery-pagination-default"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">background</span>
        <FitPagination
          :current-page="3"
          :total="100"
          :layout="['prev', 'pager', 'next']"
          background
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">完整</span>
        <FitPagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="402"
          :layout="['total', 'sizes', 'prev', 'pager', 'next', 'jumper']"
          background
          data-testid="gallery-pagination-full"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">sm / lg / 禁用</span>
        <FitPagination :total="50" :layout="['prev', 'pager', 'next']" size="sm" />
        <FitPagination :total="50" :layout="['prev', 'pager', 'next']" size="lg" />
        <FitPagination :total="50" :layout="['prev', 'pager', 'next']" disabled />
      </div>
    </section>
  </div>
</template>

<style>
.c09-table-cell {
  flex: 1 1 320px;
  max-width: 480px;
}
</style>
