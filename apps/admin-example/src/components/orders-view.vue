<script setup lang="ts" vapor>
import { computed, onUnmounted, ref, watch } from 'vue'
import { FitAlert } from '@geniusmanyxh/fit-ui/alert'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import {
  FitDateRangePicker,
  type FitDateRangePreset,
  type FitDateRangeValue,
} from '@geniusmanyxh/fit-ui/date-range-picker'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitEmpty } from '@geniusmanyxh/fit-ui/empty'
import { FitInput } from '@geniusmanyxh/fit-ui/input'
import { FitPagination, type FitPaginationLayoutItem } from '@geniusmanyxh/fit-ui/pagination'
import {
  FitTable,
  type FitTableColumn,
  type FitTableRow,
  type FitTableSortState,
} from '@geniusmanyxh/fit-ui/table'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import CustomerSelect from './customer-select.vue'
import { adminStore } from '../store'
import type { OrderPriority, OrderSortProp, OrderStatus } from '../types'
import {
  formatCurrency,
  isOrderPriority,
  isOrderStatus,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from '../utils/format'

const store = adminStore

const columns: FitTableColumn[] = [
  { key: 'selection', type: 'selection', width: 48, fixed: 'left' },
  { key: 'id', label: '订单号', width: 148, sortable: true },
  { key: 'customerName', label: '客户', minWidth: 120 },
  { key: 'product', label: '商品', minWidth: 160 },
  { key: 'amount', label: '金额', width: 128, align: 'right', sortable: true },
  { key: 'status', label: '状态', width: 100 },
  { key: 'priority', label: '优先级', width: 92 },
  { key: 'createdAt', label: '下单日期', width: 128, sortable: true },
  { key: 'actions', label: '操作', width: 88, fixed: 'right' },
]

const datePresets: FitDateRangePreset[] = [
  { label: '12 月上旬', value: ['2026-12-01', '2026-12-10'] },
  { label: '12 月中旬', value: ['2026-12-11', '2026-12-20'] },
  { label: '11 月下旬', value: ['2026-11-22', '2026-11-30'] },
]

const paginationLayout: FitPaginationLayoutItem[] = [
  'total',
  'sizes',
  'prev',
  'pager',
  'next',
  'jumper',
]

const keywordInput = ref(store.query.keyword)
let keywordTimer: ReturnType<typeof setTimeout> | undefined

function clearKeywordTimer(): void {
  if (keywordTimer !== undefined) {
    clearTimeout(keywordTimer)
    keywordTimer = undefined
  }
}

function applyKeyword(value: string): void {
  clearKeywordTimer()
  if (value === store.query.keyword) return
  void store.setKeyword(value)
}

function onKeywordInput(value: string): void {
  keywordInput.value = value
  clearKeywordTimer()
  keywordTimer = setTimeout(() => {
    keywordTimer = undefined
    applyKeyword(value)
  }, 300)
}

function onKeywordKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') applyKeyword(keywordInput.value)
}

watch(
  () => store.query.keyword,
  (value) => {
    if (value !== keywordInput.value) {
      clearKeywordTimer()
      keywordInput.value = value
    }
  },
)

onUnmounted(clearKeywordTimer)

const dateRange = computed<FitDateRangeValue>({
  get: () => store.query.dateRange,
  set: (value) => {
    void store.setDateRange(value)
  },
})

function onCustomerChange(value: string): void {
  void store.setCustomerId(value === '' ? null : value)
}

function refresh(): void {
  void store.refresh()
}

function resetAll(): void {
  clearKeywordTimer()
  keywordInput.value = ''
  store.simulation.emptyResult = false
  void store.resetFilters()
}

function isSortProp(prop: string): prop is OrderSortProp {
  return prop === 'id' || prop === 'amount' || prop === 'createdAt'
}

function onSortChange(state: FitTableSortState | null): void {
  if (!state || !isSortProp(state.prop)) {
    void store.setSort(null)
    return
  }
  void store.setSort({ prop: state.prop, order: state.order })
}

function statusOf(row: FitTableRow): OrderStatus {
  return isOrderStatus(row.status) ? row.status : 'pending'
}

function priorityOf(row: FitTableRow): OrderPriority {
  return isOrderPriority(row.priority) ? row.priority : 'normal'
}

function amountOf(row: FitTableRow): number {
  return typeof row.amount === 'number' ? row.amount : 0
}

function idOf(row: FitTableRow): string {
  return typeof row.id === 'string' ? row.id : ''
}

function textOf(row: FitTableRow, key: string): string {
  const value = row[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function editRow(row: FitTableRow): void {
  const id = idOf(row)
  const order = store.orders.find((item) => item.id === id)
  if (order) store.openEdit(order)
}

function onPageChange(page: number): void {
  void store.setPage(page)
}

function onPageSizeChange(pageSize: number): void {
  void store.setPageSize(pageSize)
}

function onBatchShip(): void {
  void store.runBatch('ship')
}

function onBatchComplete(): void {
  void store.runBatch('complete')
}

function openCancelDialog(): void {
  store.confirmCancelOpen = true
}

function closeCancelDialog(): void {
  store.confirmCancelOpen = false
}

function confirmCancel(): void {
  store.confirmCancelOpen = false
  void store.runBatch('cancel')
}

const selectedCount = computed(() => store.selectedRowKeys.length)
const hasSelection = computed(() => store.selectedRowKeys.length > 0)
const batchResultText = computed(() => {
  const result = store.lastBatchResult
  return result ? `已更新 ${result.updated} 个，跳过 ${result.skipped} 个` : ''
})
</script>

<template>
  <section class="admin-orders" data-testid="admin-orders">
    <FitCard class="admin-panel" shadow="always">
      <div class="admin-filters">
        <div class="admin-field admin-field--keyword">
          <span class="admin-field__label">关键词搜索</span>
          <FitInput
            :model-value="keywordInput"
            label="关键词搜索"
            placeholder="搜索订单号 / 客户 / 商品 / 联系人"
            clearable
            data-testid="admin-keyword"
            @update:model-value="onKeywordInput"
            @keydown="onKeywordKeydown"
          />
        </div>
        <div class="admin-field">
          <span class="admin-field__label">下单日期</span>
          <FitDateRangePicker
            v-model="dateRange"
            label="下单日期范围"
            clearable
            :presets="datePresets"
            data-testid="admin-date-range"
          />
        </div>
        <div class="admin-field">
          <span class="admin-field__label">客户</span>
          <CustomerSelect
            :model-value="store.query.customerId ?? ''"
            label="客户筛选"
            placeholder="搜索客户名称"
            clearable
            test-id="admin-customer-filter"
            @update:model-value="onCustomerChange"
          />
        </div>
        <div class="admin-field admin-field--actions">
          <FitButton :loading="store.loading" data-testid="admin-refresh" @click="refresh">
            刷新
          </FitButton>
          <FitButton data-testid="admin-reset-filters" @click="resetAll">重置筛选</FitButton>
        </div>
      </div>
    </FitCard>

    <FitAlert
      v-if="store.error"
      type="danger"
      title="订单列表加载失败"
      show-icon
      data-testid="admin-list-error"
    >
      <div class="admin-error-body">
        <span>{{ store.error }}</span>
        <FitButton
          size="sm"
          color="primary"
          variant="solid"
          data-testid="admin-retry"
          @click="store.retry()"
        >
          重试
        </FitButton>
      </div>
    </FitAlert>

    <div class="admin-toolbar" data-testid="admin-batch-toolbar">
      <div class="admin-toolbar__info">
        <span class="admin-toolbar__selected" data-testid="admin-selected-count">
          已选 {{ selectedCount }} 项
        </span>
        <span v-if="store.batchLoading" class="admin-toolbar__hint" role="status">
          批量处理中…
        </span>
        <span v-if="batchResultText" class="admin-toolbar__result" data-testid="admin-batch-result">
          {{ batchResultText }}
        </span>
        <span
          v-if="store.batchError"
          class="admin-toolbar__error"
          role="alert"
          data-testid="admin-batch-error"
        >
          {{ store.batchError }}
        </span>
      </div>
      <div class="admin-toolbar__actions">
        <FitButton
          color="primary"
          variant="solid"
          size="sm"
          :disabled="!hasSelection || store.batchLoading"
          data-testid="admin-batch-ship"
          @click="onBatchShip"
        >
          批量发货
        </FitButton>
        <FitButton
          color="success"
          variant="outline"
          size="sm"
          :disabled="!hasSelection || store.batchLoading"
          data-testid="admin-batch-complete"
          @click="onBatchComplete"
        >
          批量完成
        </FitButton>
        <FitButton
          color="danger"
          variant="outline"
          size="sm"
          :disabled="!hasSelection || store.batchLoading"
          data-testid="admin-batch-cancel"
          @click="openCancelDialog"
        >
          批量取消
        </FitButton>
        <FitButton
          variant="text"
          size="sm"
          :disabled="!hasSelection || store.batchLoading"
          data-testid="admin-clear-selection"
          @click="store.clearSelection()"
        >
          清空选择
        </FitButton>
      </div>
    </div>

    <FitCard class="admin-table-card" shadow="always">
      <FitTable
        v-model:selected-row-keys="store.selectedRowKeys"
        :data="store.orders"
        :columns="columns"
        row-key="id"
        remote-sort
        border
        stripe
        :loading="store.loading"
        data-testid="admin-table"
        @sort-change="onSortChange"
      >
        <template #default="{ row, column }">
          <template v-if="column.key === 'status'">
            <FitTag
              :label="STATUS_LABELS[statusOf(row)]"
              :color="STATUS_COLORS[statusOf(row)]"
              variant="soft"
              size="sm"
              :data-testid="`admin-status-${idOf(row)}`"
            />
          </template>
          <template v-else-if="column.key === 'priority'">
            <FitTag
              :label="PRIORITY_LABELS[priorityOf(row)]"
              :color="PRIORITY_COLORS[priorityOf(row)]"
              variant="soft"
              size="sm"
            />
          </template>
          <template v-else-if="column.key === 'amount'">
            <span class="admin-amount">{{ formatCurrency(amountOf(row)) }}</span>
          </template>
          <template v-else-if="column.key === 'actions'">
            <FitButton
              size="sm"
              variant="text"
              color="primary"
              :data-testid="`admin-edit-${idOf(row)}`"
              @click.stop="editRow(row)"
            >
              编辑
            </FitButton>
          </template>
          <template v-else>{{ textOf(row, column.key) }}</template>
        </template>
        <template #empty>
          <div class="admin-empty" data-testid="admin-empty">
            <FitEmpty description="没有符合条件的订单" />
            <FitButton size="sm" data-testid="admin-empty-reset" @click="resetAll">
              重置筛选
            </FitButton>
          </div>
        </template>
      </FitTable>
      <div class="admin-pagination-row">
        <FitPagination
          :current-page="store.query.page"
          :page-size="store.query.pageSize"
          :total="store.total"
          :page-size-options="[5, 10, 20]"
          :layout="paginationLayout"
          background
          data-testid="admin-pagination"
          @update:current-page="onPageChange"
          @update:page-size="onPageSizeChange"
        />
      </div>
    </FitCard>

    <FitDialog v-model:open="store.confirmCancelOpen" title="确认批量取消" width="420px">
      <p class="admin-confirm-text" data-testid="admin-confirm-cancel">
        将取消已选中的 {{ selectedCount }} 个订单；仅待付款 / 已付款订单会被取消，其余状态将跳过。
      </p>
      <template #footer>
        <FitButton data-testid="admin-confirm-cancel-cancel" @click="closeCancelDialog">
          再想想
        </FitButton>
        <FitButton
          color="danger"
          variant="solid"
          :loading="store.batchLoading"
          data-testid="admin-confirm-cancel-ok"
          @click="confirmCancel"
        >
          确认取消
        </FitButton>
      </template>
    </FitDialog>
  </section>
</template>

<style scoped>
.admin-orders {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

.admin-filters {
  display: grid;
  grid-template-columns: minmax(220px, 1.4fr) minmax(220px, 1.2fr) minmax(200px, 1fr) auto;
  gap: var(--fit-space-12);
  align-items: end;
}

.admin-field {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  min-width: 0;
}

.admin-field__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.admin-field--actions {
  flex-direction: row;
  align-items: center;
  gap: var(--fit-space-8);
}

.admin-error-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
}

.admin-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
}

.admin-toolbar__info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  min-width: 0;
}

.admin-toolbar__selected {
  font-weight: var(--fit-font-weight-medium);
}

.admin-toolbar__hint {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.admin-toolbar__result {
  color: var(--fit-color-success);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.admin-toolbar__error {
  color: var(--fit-color-danger);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.admin-toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

.admin-amount {
  font-variant-numeric: tabular-nums;
}

.admin-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--fit-space-12);
  padding: var(--fit-space-16) 0;
}

.admin-pagination-row {
  display: flex;
  justify-content: flex-end;
  padding-top: var(--fit-space-12);
}

.admin-confirm-text {
  margin: 0;
}

@media (max-width: 1023px) {
  .admin-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .admin-field--actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 639px) {
  .admin-filters {
    grid-template-columns: minmax(0, 1fr);
  }

  .admin-pagination-row {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
