// C15 订单管理参考应用：响应式 store 单测（请求竞态/迟到响应丢弃/失败重试/批量/保存/上传/重置）。
import { describe, expect, it, vi } from 'vitest'
import type { MockApi } from '../../../apps/admin-example/src/api/mock-api'
import { cloneOrder, ORDERS } from '../../../apps/admin-example/src/data/seed'
import { createAdminStore } from '../../../apps/admin-example/src/store'
import type {
  BatchResult,
  Order,
  OrderPage,
  OrderUpdate,
} from '../../../apps/admin-example/src/types'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createFakeApi(): MockApi {
  return {
    fetchOrders: vi.fn<MockApi['fetchOrders']>(),
    searchCustomers: vi.fn<MockApi['searchCustomers']>(),
    saveOrder: vi.fn<MockApi['saveOrder']>(),
    batchUpdate: vi.fn<MockApi['batchUpdate']>(),
    uploadAttachment: vi.fn<MockApi['uploadAttachment']>(),
    reset: vi.fn<MockApi['reset']>(),
  }
}

function emptyPage(patch: Partial<OrderPage> = {}): OrderPage {
  return { items: [], total: 0, page: 1, pageSize: 5, ...patch }
}

function sampleOrder(index = 0): Order {
  const order = ORDERS[index]
  if (!order) throw new Error(`缺少种子订单 ${index}`)
  return cloneOrder(order)
}

function updateOf(order: Order, patch: Partial<OrderUpdate> = {}): OrderUpdate {
  return {
    customerId: order.customerId,
    customerName: order.customerName,
    product: order.product,
    amount: order.amount,
    status: order.status,
    priority: order.priority,
    createdAt: order.createdAt,
    contact: order.contact,
    phone: order.phone,
    address: order.address,
    note: order.note,
    attachments: order.attachments,
    ...patch,
  }
}

describe('store：列表加载、失败重试与迟到响应丢弃', () => {
  it('加载成功更新列表/总数/加载态并记录日志', async () => {
    const api = createFakeApi()
    const order = sampleOrder(0)
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage({ items: [order], total: 1 }))
    const store = createAdminStore({ api, initialSimulation: { delayMs: 0 } })
    const pending = store.refresh()
    expect(store.loading).toBe(true)
    await pending
    expect(store.loading).toBe(false)
    expect(store.orders).toEqual([order])
    expect(store.total).toBe(1)
    expect(store.error).toBe('')
    expect(store.stats.listRequests).toBe(1)
    expect(store.activityLog[0]?.title).toBe('订单列表已更新')
  })

  it('加载失败设置错误态，重试成功后清除错误', async () => {
    const api = createFakeApi()
    const order = sampleOrder(0)
    vi.mocked(api.fetchOrders)
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(emptyPage({ items: [order], total: 1 }))
    const store = createAdminStore({ api })
    await store.refresh()
    expect(store.error).toBe('网络错误')
    expect(store.loading).toBe(false)
    expect(store.activityLog[0]?.kind).toBe('danger')
    await store.retry()
    expect(store.error).toBe('')
    expect(store.orders).toEqual([order])
    expect(store.total).toBe(1)
  })

  it('乱序响应：先返回的新请求生效，迟到旧响应被丢弃且不覆盖状态', async () => {
    const api = createFakeApi()
    const first = deferred<OrderPage>()
    const second = deferred<OrderPage>()
    vi.mocked(api.fetchOrders)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const store = createAdminStore({ api })
    const firstOrder = sampleOrder(0)
    const secondOrder = sampleOrder(1)
    const p1 = store.refresh()
    const p2 = store.refresh()
    second.resolve(emptyPage({ items: [secondOrder], total: 1 }))
    await p2
    expect(store.orders).toEqual([secondOrder])
    expect(store.loading).toBe(false)
    first.resolve(emptyPage({ items: [firstOrder], total: 99 }))
    await p1
    expect(store.orders).toEqual([secondOrder])
    expect(store.total).toBe(1)
    expect(store.stats.discarded).toBe(1)
    expect(store.discardedResponses).toBe(1)
    expect(store.activityLog.some((entry) => entry.title === '丢弃迟到响应')).toBe(true)
  })

  it('迟到的失败响应同样被丢弃，不设置错误态', async () => {
    const api = createFakeApi()
    const first = deferred<OrderPage>()
    const second = deferred<OrderPage>()
    vi.mocked(api.fetchOrders)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const store = createAdminStore({ api })
    const p1 = store.refresh()
    const p2 = store.refresh()
    second.resolve(emptyPage({ items: [sampleOrder(0)], total: 1 }))
    await p2
    first.reject(new Error('迟到失败'))
    await p1
    expect(store.error).toBe('')
    expect(store.stats.discarded).toBe(1)
    expect(store.activityLog.some((entry) => entry.title === '丢弃迟到失败响应')).toBe(true)
  })

  it('dispose 中止在途请求信号并忽略迟到结果', async () => {
    const api = createFakeApi()
    const pending = deferred<OrderPage>()
    let capturedSignal: AbortSignal | undefined
    vi.mocked(api.fetchOrders).mockImplementation((_query, signal) => {
      capturedSignal = signal
      return pending.promise
    })
    const store = createAdminStore({ api })
    const p = store.refresh()
    store.dispose()
    expect(capturedSignal?.aborted).toBe(true)
    expect(store.loading).toBe(false)
    pending.resolve(emptyPage({ items: [sampleOrder(0)], total: 1 }))
    await p
    expect(store.orders).toEqual([])
    expect(store.stats.discarded).toBe(0)
  })
})

describe('store：查询条件、排序与分页', () => {
  it('关键词/日期/客户/排序变化重置页码，分页与每页条数正确传递', async () => {
    const api = createFakeApi()
    vi.mocked(api.fetchOrders).mockImplementation(async (request) =>
      emptyPage({ page: request.page, pageSize: request.pageSize }),
    )
    const store = createAdminStore({ api })
    await store.setKeyword('星河')
    expect(store.query.keyword).toBe('星河')
    expect(store.query.page).toBe(1)
    expect(vi.mocked(api.fetchOrders).mock.calls.at(-1)?.[0]).toMatchObject({
      keyword: '星河',
      page: 1,
    })
    await store.setPage(2)
    expect(store.query.page).toBe(2)
    await store.setDateRange(['2026-12-01', '2026-12-10'])
    expect(store.query.dateRange).toEqual(['2026-12-01', '2026-12-10'])
    expect(store.query.page).toBe(1)
    await store.setCustomerId('c01')
    expect(store.query.customerId).toBe('c01')
    expect(store.query.page).toBe(1)
    await store.setSort({ prop: 'amount', order: 'ascending' })
    expect(store.query.sort).toEqual({ prop: 'amount', order: 'ascending' })
    expect(store.query.page).toBe(1)
    await store.setSort(null)
    expect(store.query.sort).toBeNull()
    await store.setPage(3)
    await store.setPageSize(10)
    expect(store.query.pageSize).toBe(10)
    expect(store.query.page).toBe(1)
    await store.resetFilters()
    expect(store.query.keyword).toBe('')
    expect(store.query.dateRange).toBeNull()
    expect(store.query.customerId).toBeNull()
    expect(store.query.sort).toBeNull()
    expect(store.query.page).toBe(1)
  })

  it('服务端钳制页码时同步回写当前页', async () => {
    const api = createFakeApi()
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage({ page: 5, total: 23 }))
    const store = createAdminStore({ api })
    await store.setPage(99)
    expect(store.query.page).toBe(5)
    expect(store.total).toBe(23)
  })
})

describe('store：跨页选择与批量操作', () => {
  it('批量操作携带全部选中键，成功后清空选择并刷新列表', async () => {
    const api = createFakeApi()
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage())
    const result: BatchResult = { updated: 1, skipped: 1 }
    vi.mocked(api.batchUpdate).mockResolvedValue(result)
    const store = createAdminStore({ api })
    store.setSelectedRowKeys(['ORD-2026-1001', 'ORD-2026-1002'])
    expect(store.selectedRowKeys).toEqual(['ORD-2026-1001', 'ORD-2026-1002'])
    const pending = store.runBatch('ship')
    expect(store.batchLoading).toBe(true)
    const resolved = await pending
    expect(resolved).toEqual(result)
    expect(api.batchUpdate).toHaveBeenCalledWith(
      ['ORD-2026-1001', 'ORD-2026-1002'],
      'ship',
      expect.anything(),
    )
    expect(store.batchLoading).toBe(false)
    expect(store.selectedRowKeys).toEqual([])
    expect(store.lastBatchResult).toEqual(result)
    expect(store.stats.batches).toBe(1)
    expect(api.fetchOrders).toHaveBeenCalledTimes(1)
  })

  it('批量操作失败保留选择并记录错误', async () => {
    const api = createFakeApi()
    vi.mocked(api.batchUpdate).mockRejectedValueOnce(new Error('批量失败'))
    const store = createAdminStore({ api })
    store.setSelectedRowKeys(['ORD-2026-1001'])
    const resolved = await store.runBatch('cancel')
    expect(resolved).toBeNull()
    expect(store.batchError).toBe('批量失败')
    expect(store.batchLoading).toBe(false)
    expect(store.selectedRowKeys).toEqual(['ORD-2026-1001'])
    expect(store.activityLog[0]?.kind).toBe('danger')
  })

  it('未选择任何订单时批量操作不发起请求', async () => {
    const api = createFakeApi()
    const store = createAdminStore({ api })
    const resolved = await store.runBatch('complete')
    expect(resolved).toBeNull()
    expect(api.batchUpdate).not.toHaveBeenCalled()
  })
})

describe('store：编辑抽屉、保存失败与刷新', () => {
  it('打开编辑克隆订单，保存成功后关闭抽屉并刷新列表', async () => {
    const api = createFakeApi()
    const order = sampleOrder(0)
    const updated: Order = { ...order, product: '智能温控器 Ultra', amount: 3999 }
    vi.mocked(api.saveOrder).mockResolvedValue(updated)
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage({ items: [updated], total: 1 }))
    const store = createAdminStore({ api })
    store.openEdit(order)
    expect(store.drawerOpen).toBe(true)
    expect(store.editingOrder).toEqual(order)
    expect(store.editingOrder).not.toBe(order)
    const editing = store.editingOrder
    if (!editing) throw new Error('editingOrder 应为订单')
    editing.product = '草稿修改'
    expect(order.product).not.toBe('草稿修改')
    const ok = await store.saveOrder(order.id, updateOf(order, { product: '智能温控器 Ultra' }))
    expect(ok).toBe(true)
    expect(api.saveOrder).toHaveBeenCalledWith(
      order.id,
      expect.objectContaining({ product: '智能温控器 Ultra' }),
      expect.anything(),
    )
    expect(store.drawerOpen).toBe(false)
    expect(store.editingOrder).toBeNull()
    expect(store.saving).toBe(false)
    expect(store.stats.saves).toBe(1)
    expect(api.fetchOrders).toHaveBeenCalledTimes(1)
    expect(store.orders).toEqual([updated])
  })

  it('保存失败保持抽屉打开并展示错误，再次保存成功', async () => {
    const api = createFakeApi()
    const order = sampleOrder(0)
    vi.mocked(api.saveOrder)
      .mockRejectedValueOnce(new Error('保存订单失败（模拟）'))
      .mockResolvedValueOnce(order)
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage())
    const store = createAdminStore({ api })
    store.openEdit(order)
    const failed = await store.saveOrder(order.id, updateOf(order))
    expect(failed).toBe(false)
    expect(store.drawerOpen).toBe(true)
    expect(store.saveError).toBe('保存订单失败（模拟）')
    expect(store.saving).toBe(false)
    expect(store.stats.saveFailures).toBe(1)
    const retried = await store.saveOrder(order.id, updateOf(order))
    expect(retried).toBe(true)
    expect(store.drawerOpen).toBe(false)
    expect(store.saveError).toBe('')
  })

  it('关闭抽屉清理编辑态与保存错误', () => {
    const api = createFakeApi()
    const store = createAdminStore({ api })
    store.openEdit(sampleOrder(0))
    store.saveError = '旧错误'
    store.closeDrawer()
    expect(store.drawerOpen).toBe(false)
    expect(store.editingOrder).toBeNull()
    expect(store.saveError).toBe('')
  })
})

describe('store：附件上传、日志与模拟重置', () => {
  it('上传成功/失败/取消分别记录统计与日志', async () => {
    const api = createFakeApi()
    vi.mocked(api.uploadAttachment).mockImplementation(async (_file, _signal, onProgress) => {
      onProgress(50)
      return { url: 'https://files.fitui.local/mock/a.pdf' }
    })
    const store = createAdminStore({ api })
    const file = { id: 'f1', name: 'a.pdf', size: 100, status: 'ready' as const, progress: 0 }
    const result = await store.uploadAttachment(file, new AbortController().signal, () => undefined)
    expect(result.url).toBe('https://files.fitui.local/mock/a.pdf')
    expect(store.stats.uploads).toBe(1)
    expect(store.activityLog[0]?.title).toBe('附件上传成功')

    vi.mocked(api.uploadAttachment).mockRejectedValueOnce(new Error('上传失败'))
    await expect(
      store.uploadAttachment(file, new AbortController().signal, () => undefined),
    ).rejects.toThrow('上传失败')
    expect(store.stats.uploadFailures).toBe(1)
    expect(store.activityLog[0]?.kind).toBe('danger')

    vi.mocked(api.uploadAttachment).mockRejectedValueOnce(
      new DOMException('Upload aborted', 'AbortError'),
    )
    await expect(
      store.uploadAttachment(file, new AbortController().signal, () => undefined),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(store.stats.uploadFailures).toBe(1)
    expect(store.activityLog[0]?.title).toBe('附件上传已取消')
  })

  it('记录迟到响应、清空日志与切换视图', () => {
    const api = createFakeApi()
    const store = createAdminStore({ api })
    store.recordDiscarded('customer', '客户搜索')
    expect(store.stats.discarded).toBe(1)
    expect(store.discardedResponses).toBe(1)
    expect(store.activityLog[0]?.title).toBe('丢弃迟到响应')
    expect(store.activityLog[0]?.detail).toContain('客户搜索')
    store.setView('debug')
    expect(store.view).toBe('debug')
    store.clearLog()
    expect(store.activityLog).toEqual([])
  })

  it('重置模拟数据：恢复开关、清空选择、重置页码并刷新', async () => {
    const api = createFakeApi()
    vi.mocked(api.fetchOrders).mockResolvedValue(emptyPage())
    const store = createAdminStore({ api })
    store.simulation.failNextList = true
    store.simulation.failNextSave = true
    store.simulation.failNextUpload = true
    store.simulation.failNextBatch = true
    store.simulation.failNextCustomer = true
    store.simulation.outOfOrder = true
    store.simulation.emptyResult = true
    store.setSelectedRowKeys(['ORD-2026-1001'])
    store.query.page = 3
    await store.resetMockData()
    expect(api.reset).toHaveBeenCalledTimes(1)
    expect(store.simulation.failNextList).toBe(false)
    expect(store.simulation.failNextSave).toBe(false)
    expect(store.simulation.failNextUpload).toBe(false)
    expect(store.simulation.failNextBatch).toBe(false)
    expect(store.simulation.failNextCustomer).toBe(false)
    expect(store.simulation.outOfOrder).toBe(false)
    expect(store.simulation.emptyResult).toBe(false)
    expect(store.selectedRowKeys).toEqual([])
    expect(store.query.page).toBe(1)
    expect(api.fetchOrders).toHaveBeenCalledTimes(1)
  })
})
