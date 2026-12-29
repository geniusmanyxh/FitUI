import type { FitUploadFile } from '@geniusmanyxh/fit-ui/upload'
import { cloneCustomer, cloneOrder, CUSTOMERS, ORDERS } from '../data/seed'
import type {
  BatchAction,
  BatchResult,
  Customer,
  Order,
  OrderPage,
  OrderQuery,
  OrderStatus,
  OrderUpdate,
} from '../types'

/** 模拟服务配置：延迟、一次性失败、乱序与空数据开关。 */
export interface MockApiConfig {
  delayMs: number
  failNextList: boolean
  failNextSave: boolean
  failNextUpload: boolean
  failNextBatch: boolean
  failNextCustomer: boolean
  outOfOrder: boolean
  emptyResult: boolean
}

/** 默认模拟配置。 */
export const DEFAULT_MOCK_CONFIG: MockApiConfig = {
  delayMs: 200,
  failNextList: false,
  failNextSave: false,
  failNextUpload: false,
  failNextBatch: false,
  failNextCustomer: false,
  outOfOrder: false,
  emptyResult: false,
}

/** 模拟 API 可选项（测试可注入种子与更短的乱序/上传步进延迟）。 */
export interface MockApiOptions {
  orders?: Order[]
  customers?: Customer[]
  slowDelayMs?: number
  fastDelayMs?: number
  uploadStepMs?: number
}

/** 本地模拟 API 契约（不发起真实网络请求）。 */
export interface MockApi {
  fetchOrders(query: OrderQuery, signal?: AbortSignal): Promise<OrderPage>
  searchCustomers(keyword: string, signal?: AbortSignal): Promise<Customer[]>
  saveOrder(id: string, update: OrderUpdate, signal?: AbortSignal): Promise<Order>
  batchUpdate(
    ids: (string | number)[],
    action: BatchAction,
    signal?: AbortSignal,
  ): Promise<BatchResult>
  uploadAttachment(
    file: FitUploadFile,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string }>
  reset(): void
}

function createAbortError(): Error {
  const error = new Error('请求已取消')
  error.name = 'AbortError'
  return error
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError())
      return
    }
    let settled = false
    const timer = setTimeout(
      () => {
        settled = true
        signal?.removeEventListener('abort', onAbort)
        resolve()
      },
      Math.max(0, ms),
    )
    function onAbort() {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(createAbortError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function nextStatusFor(action: BatchAction, status: OrderStatus): OrderStatus | null {
  if (action === 'ship') return status === 'paid' ? 'shipped' : null
  if (action === 'complete') return status === 'shipped' ? 'completed' : null
  return status === 'pending' || status === 'paid' ? 'cancelled' : null
}

function computeOrderPage(orders: Order[], query: OrderQuery, emptyResult: boolean): OrderPage {
  const pageSize =
    Number.isFinite(query.pageSize) && query.pageSize > 0 ? Math.floor(query.pageSize) : 10
  if (emptyResult) return { items: [], total: 0, page: 1, pageSize }
  const keyword = query.keyword.trim().toLowerCase()
  const filtered = orders.filter((order) => {
    if (query.customerId && order.customerId !== query.customerId) return false
    if (query.dateRange) {
      const [start, end] = query.dateRange
      if (start && order.createdAt < start) return false
      if (end && order.createdAt > end) return false
    }
    if (!keyword) return true
    return [order.id, order.customerName, order.product, order.contact, order.address, order.note]
      .map((field) => field.toLowerCase())
      .some((field) => field.includes(keyword))
  })
  const sorted = [...filtered]
  const sort = query.sort
  if (!sort) {
    sorted.sort((a, b) => {
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    })
  } else {
    const factor = sort.order === 'ascending' ? 1 : -1
    sorted.sort((a, b) => {
      let diff = 0
      if (sort.prop === 'amount') diff = a.amount - b.amount
      else if (sort.prop === 'createdAt') {
        diff = a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
      } else {
        diff = a.id < b.id ? -1 : a.id > b.id ? 1 : 0
      }
      if (diff !== 0) return diff * factor
      if (sort.prop === 'id') return 0
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    })
  }
  const total = sorted.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const requestedPage = Number.isFinite(query.page) ? Math.floor(query.page) : 1
  const page = Math.min(Math.max(1, requestedPage), totalPages)
  const start = (page - 1) * pageSize
  const items = sorted.slice(start, start + pageSize).map(cloneOrder)
  return { items, total, page, pageSize }
}

/** 创建本地模拟 API：支持延迟、一次性失败、乱序响应、空数据与 AbortSignal 取消。 */
export function createMockApi(config: MockApiConfig, options: MockApiOptions = {}): MockApi {
  const seedOrders = (options.orders ?? ORDERS).map(cloneOrder)
  const customers = (options.customers ?? CUSTOMERS).map(cloneCustomer)
  let orders = seedOrders.map(cloneOrder)
  const slowDelayMs = options.slowDelayMs ?? 900
  const fastDelayMs = options.fastDelayMs ?? 60
  const uploadStepMs = options.uploadStepMs ?? 60
  let wasOutOfOrder = false
  let listOutOfOrderIndex = 0
  let customerOutOfOrderIndex = 0

  function resolveDelay(kind: 'list' | 'customer' | 'mutation'): number {
    if (kind === 'mutation') return Math.max(0, config.delayMs)
    if (config.outOfOrder !== wasOutOfOrder) {
      wasOutOfOrder = config.outOfOrder
      listOutOfOrderIndex = 0
      customerOutOfOrderIndex = 0
    }
    if (!config.outOfOrder) return Math.max(0, config.delayMs)
    const index = kind === 'list' ? listOutOfOrderIndex++ : customerOutOfOrderIndex++
    return index % 2 === 0 ? slowDelayMs : fastDelayMs
  }

  async function fetchOrders(query: OrderQuery, signal?: AbortSignal): Promise<OrderPage> {
    const delay = resolveDelay('list')
    const shouldFail = config.failNextList
    if (shouldFail) config.failNextList = false
    const snapshot = computeOrderPage(orders, query, config.emptyResult)
    await wait(delay, signal)
    if (shouldFail) throw new Error('订单列表加载失败（模拟）')
    return snapshot
  }

  async function searchCustomers(keyword: string, signal?: AbortSignal): Promise<Customer[]> {
    const delay = resolveDelay('customer')
    const shouldFail = config.failNextCustomer
    if (shouldFail) config.failNextCustomer = false
    const normalized = keyword.trim().toLowerCase()
    const result = customers
      .filter((customer) => {
        if (!normalized) return true
        return [customer.id, customer.name, customer.region, customer.contact].some((field) =>
          field.toLowerCase().includes(normalized),
        )
      })
      .map(cloneCustomer)
    await wait(delay, signal)
    if (shouldFail) throw new Error('客户列表加载失败（模拟）')
    return result
  }

  async function saveOrder(id: string, update: OrderUpdate, signal?: AbortSignal): Promise<Order> {
    const delay = resolveDelay('mutation')
    const shouldFail = config.failNextSave
    if (shouldFail) config.failNextSave = false
    await wait(delay, signal)
    if (shouldFail) throw new Error('保存订单失败（模拟）')
    const index = orders.findIndex((order) => order.id === id)
    const current = index >= 0 ? orders[index] : undefined
    if (!current) throw new Error(`订单不存在：${id}`)
    const next: Order = {
      ...current,
      ...update,
      id: current.id,
      attachments: update.attachments.map((file) => ({ ...file })),
    }
    orders[index] = next
    return cloneOrder(next)
  }

  async function batchUpdate(
    ids: (string | number)[],
    action: BatchAction,
    signal?: AbortSignal,
  ): Promise<BatchResult> {
    const delay = resolveDelay('mutation')
    const shouldFail = config.failNextBatch
    if (shouldFail) config.failNextBatch = false
    await wait(delay, signal)
    if (shouldFail) throw new Error('批量操作失败（模拟）')
    const idSet = new Set(ids.map(String))
    let updated = 0
    let skipped = 0
    const found = new Set<string>()
    for (let index = 0; index < orders.length; index++) {
      const order = orders[index]
      if (!order || !idSet.has(order.id)) continue
      found.add(order.id)
      const nextStatus = nextStatusFor(action, order.status)
      if (!nextStatus) {
        skipped += 1
        continue
      }
      orders[index] = { ...order, status: nextStatus }
      updated += 1
    }
    skipped += idSet.size - found.size
    return { updated, skipped }
  }

  function uploadAttachment(
    file: FitUploadFile,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string }> {
    const shouldFail = config.failNextUpload
    if (shouldFail) config.failNextUpload = false
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(createAbortError())
        return
      }
      let percent = 0
      let timer: ReturnType<typeof setInterval> | undefined
      function cleanup() {
        if (timer !== undefined) {
          clearInterval(timer)
          timer = undefined
        }
        signal.removeEventListener('abort', onAbort)
      }
      function onAbort() {
        cleanup()
        reject(createAbortError())
      }
      signal.addEventListener('abort', onAbort, { once: true })
      timer = setInterval(() => {
        percent += 20
        if (percent >= 100) {
          cleanup()
          if (shouldFail) {
            reject(new Error('附件上传失败（模拟）'))
            return
          }
          onProgress(100)
          resolve({ url: `https://files.fitui.local/mock/${encodeURIComponent(file.name)}` })
          return
        }
        onProgress(percent)
      }, uploadStepMs)
    })
  }

  function reset(): void {
    orders = seedOrders.map(cloneOrder)
    wasOutOfOrder = false
    listOutOfOrderIndex = 0
    customerOutOfOrderIndex = 0
  }

  return {
    fetchOrders,
    searchCustomers,
    saveOrder,
    batchUpdate,
    uploadAttachment,
    reset,
  }
}
