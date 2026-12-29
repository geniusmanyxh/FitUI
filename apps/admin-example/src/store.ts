import { reactive, ref, shallowRef } from 'vue'
import type { FitUploadFile } from '@geniusmanyxh/fit-ui/upload'
import {
  createMockApi,
  DEFAULT_MOCK_CONFIG,
  type MockApi,
  type MockApiConfig,
} from './api/mock-api'
import { cloneOrder } from './data/seed'
import type {
  ActivityEntry,
  AdminView,
  BatchAction,
  BatchResult,
  Order,
  OrderPage,
  OrderQuery,
  OrderUpdate,
} from './types'

/** store 创建选项（测试可注入假 API / 初始查询 / 时钟）。 */
export interface AdminStoreOptions {
  api?: MockApi
  initialQuery?: Partial<OrderQuery>
  initialSimulation?: Partial<MockApiConfig>
  now?: () => string
}

/** 列表加载结果。 */
export interface LoadResult {
  discarded: boolean
  page?: OrderPage
  error?: string
}

function defaultNow(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

/** 创建订单管理响应式 store：请求序号丢弃迟到响应、失败重试、批量、保存与上传日志。 */
export function createAdminStore(options: AdminStoreOptions = {}) {
  const simulation = reactive<MockApiConfig>({
    ...DEFAULT_MOCK_CONFIG,
    ...options.initialSimulation,
  })
  const api = options.api ?? createMockApi(simulation)
  const now = options.now ?? defaultNow
  const disposeController = new AbortController()
  let disposed = false
  let listRequestSeq = 0
  let logSeq = 0

  const orders = shallowRef<Order[]>([])
  const total = ref(0)
  const loading = ref(false)
  const error = ref('')
  const query = reactive<OrderQuery>({
    keyword: '',
    dateRange: null,
    customerId: null,
    sort: null,
    page: 1,
    pageSize: 5,
    ...options.initialQuery,
  })
  const selectedRowKeys = ref<(string | number)[]>([])
  const discardedResponses = ref(0)
  const activityLog = ref<ActivityEntry[]>([])
  const view = ref<AdminView>('orders')
  const drawerOpen = ref(false)
  const editingOrder = ref<Order | null>(null)
  const saving = ref(false)
  const saveError = ref('')
  const batchLoading = ref(false)
  const batchError = ref('')
  const lastBatchResult = ref<BatchResult | null>(null)
  const confirmCancelOpen = ref(false)
  const stats = reactive({
    listRequests: 0,
    discarded: 0,
    saves: 0,
    saveFailures: 0,
    uploads: 0,
    uploadFailures: 0,
    batches: 0,
  })

  function recordActivity(kind: ActivityEntry['kind'], title: string, detail = ''): void {
    const entry: ActivityEntry = { id: ++logSeq, time: now(), kind, title, detail }
    activityLog.value = [entry, ...activityLog.value].slice(0, 60)
  }

  function recordDiscarded(source: string, detail = ''): void {
    stats.discarded += 1
    discardedResponses.value = stats.discarded
    recordActivity('warning', '丢弃迟到响应', detail ? `${source}：${detail}` : source)
  }

  async function loadOrders(): Promise<LoadResult> {
    const seq = ++listRequestSeq
    const requestNo = ++stats.listRequests
    loading.value = true
    error.value = ''
    recordActivity(
      'info',
      '请求订单列表',
      `#${requestNo} · 第 ${query.page} 页 · 每页 ${query.pageSize}`,
    )
    const snapshot: OrderQuery = {
      keyword: query.keyword,
      dateRange: query.dateRange ? [query.dateRange[0], query.dateRange[1]] : null,
      customerId: query.customerId,
      sort: query.sort ? { ...query.sort } : null,
      page: query.page,
      pageSize: query.pageSize,
    }
    try {
      const page = await api.fetchOrders(snapshot, disposeController.signal)
      if (disposed) return { discarded: true }
      if (seq !== listRequestSeq) {
        recordDiscarded('订单列表', `请求 #${requestNo} 晚于 #${stats.listRequests} 返回`)
        return { discarded: true, page }
      }
      orders.value = page.items
      total.value = page.total
      if (page.page !== query.page) query.page = page.page
      loading.value = false
      recordActivity('success', '订单列表已更新', `共 ${page.total} 条 · 第 ${page.page} 页`)
      return { discarded: false, page }
    } catch (caught) {
      if (disposed) return { discarded: true }
      if (seq !== listRequestSeq) {
        stats.discarded += 1
        discardedResponses.value = stats.discarded
        recordActivity('warning', '丢弃迟到失败响应', `订单列表 · 请求 #${requestNo} 迟到失败`)
        return { discarded: true, error: errorMessage(caught) }
      }
      loading.value = false
      error.value = errorMessage(caught)
      recordActivity('danger', '订单列表加载失败', error.value)
      return { discarded: false, error: error.value }
    }
  }

  function refresh(): Promise<LoadResult> {
    return loadOrders()
  }

  function retry(): Promise<LoadResult> {
    return loadOrders()
  }

  function setKeyword(keyword: string): Promise<LoadResult> {
    query.keyword = keyword
    query.page = 1
    return loadOrders()
  }

  function setDateRange(dateRange: [string, string] | null): Promise<LoadResult> {
    query.dateRange = dateRange ? [dateRange[0], dateRange[1]] : null
    query.page = 1
    return loadOrders()
  }

  function setCustomerId(customerId: string | null): Promise<LoadResult> {
    query.customerId = customerId
    query.page = 1
    return loadOrders()
  }

  function setSort(sort: OrderQuery['sort']): Promise<LoadResult> {
    query.sort = sort ? { ...sort } : null
    query.page = 1
    return loadOrders()
  }

  function setPage(page: number): Promise<LoadResult> {
    query.page = Math.max(1, Math.floor(page))
    return loadOrders()
  }

  function setPageSize(pageSize: number): Promise<LoadResult> {
    query.pageSize = Math.max(1, Math.floor(pageSize))
    query.page = 1
    return loadOrders()
  }

  function resetFilters(): Promise<LoadResult> {
    query.keyword = ''
    query.dateRange = null
    query.customerId = null
    query.sort = null
    query.page = 1
    return loadOrders()
  }

  function setSelectedRowKeys(keys: (string | number)[]): void {
    selectedRowKeys.value = [...keys]
  }

  function clearSelection(): void {
    selectedRowKeys.value = []
  }

  async function runBatch(action: BatchAction): Promise<BatchResult | null> {
    if (batchLoading.value || selectedRowKeys.value.length === 0) return null
    const labels: Record<BatchAction, string> = {
      ship: '批量发货',
      complete: '批量完成',
      cancel: '批量取消',
    }
    const ids = selectedRowKeys.value.map(String)
    batchLoading.value = true
    batchError.value = ''
    lastBatchResult.value = null
    recordActivity('info', labels[action], `共 ${ids.length} 个订单`)
    try {
      const result = await api.batchUpdate(ids, action, disposeController.signal)
      if (disposed) return null
      stats.batches += 1
      lastBatchResult.value = result
      batchLoading.value = false
      selectedRowKeys.value = []
      recordActivity(
        'success',
        `${labels[action]}完成`,
        `更新 ${result.updated} 个 · 跳过 ${result.skipped} 个`,
      )
      await loadOrders()
      return result
    } catch (caught) {
      if (disposed) return null
      batchLoading.value = false
      batchError.value = errorMessage(caught)
      recordActivity('danger', `${labels[action]}失败`, batchError.value)
      return null
    }
  }

  function openEdit(order: Order): void {
    editingOrder.value = cloneOrder(order)
    saveError.value = ''
    saving.value = false
    drawerOpen.value = true
  }

  function closeDrawer(): void {
    drawerOpen.value = false
    editingOrder.value = null
    saveError.value = ''
  }

  async function saveOrder(id: string, update: OrderUpdate): Promise<boolean> {
    if (!editingOrder.value || saving.value) return false
    saving.value = true
    saveError.value = ''
    recordActivity('info', '保存订单', id)
    try {
      const updated = await api.saveOrder(id, update, disposeController.signal)
      if (disposed) return false
      stats.saves += 1
      saving.value = false
      recordActivity('success', '订单保存成功', `${id} · ${updated.product}`)
      drawerOpen.value = false
      editingOrder.value = null
      await loadOrders()
      return true
    } catch (caught) {
      if (disposed) return false
      saving.value = false
      saveError.value = errorMessage(caught)
      stats.saveFailures += 1
      recordActivity('danger', '订单保存失败', saveError.value)
      return false
    }
  }

  async function uploadAttachment(
    file: FitUploadFile,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string }> {
    stats.uploads += 1
    recordActivity('info', '上传附件', file.name)
    try {
      const result = await api.uploadAttachment(file, signal, onProgress)
      if (disposed) return result
      recordActivity('success', '附件上传成功', file.name)
      return result
    } catch (caught) {
      if (isAbortError(caught)) {
        recordActivity('warning', '附件上传已取消', file.name)
        throw caught
      }
      stats.uploadFailures += 1
      recordActivity('danger', '附件上传失败', `${file.name} · ${errorMessage(caught)}`)
      throw caught
    }
  }

  async function resetMockData(): Promise<LoadResult> {
    api.reset()
    simulation.failNextList = false
    simulation.failNextSave = false
    simulation.failNextUpload = false
    simulation.failNextBatch = false
    simulation.failNextCustomer = false
    simulation.outOfOrder = false
    simulation.emptyResult = false
    selectedRowKeys.value = []
    query.page = 1
    recordActivity('info', '已重置模拟数据', '订单恢复初始种子')
    return loadOrders()
  }

  function clearLog(): void {
    activityLog.value = []
  }

  function setView(next: AdminView): void {
    view.value = next
  }

  function dispose(): void {
    if (disposed) return
    disposed = true
    disposeController.abort()
    listRequestSeq += 1
    loading.value = false
  }

  return reactive({
    orders,
    total,
    loading,
    error,
    query,
    selectedRowKeys,
    discardedResponses,
    activityLog,
    view,
    drawerOpen,
    editingOrder,
    saving,
    saveError,
    batchLoading,
    batchError,
    lastBatchResult,
    confirmCancelOpen,
    stats,
    simulation,
    api,
    loadOrders,
    refresh,
    retry,
    setKeyword,
    setDateRange,
    setCustomerId,
    setSort,
    setPage,
    setPageSize,
    resetFilters,
    setSelectedRowKeys,
    clearSelection,
    runBatch,
    openEdit,
    closeDrawer,
    saveOrder,
    uploadAttachment,
    resetMockData,
    clearLog,
    recordDiscarded,
    setView,
    dispose,
  })
}

/** 应用单例 store。 */
export const adminStore = createAdminStore()
