// C15 订单管理参考应用：本地模拟 API 单测（筛选/排序/分页/失败/乱序/保存/批量/上传/重置）。
import { describe, expect, it } from 'vitest'
import {
  createMockApi,
  DEFAULT_MOCK_CONFIG,
  type MockApiConfig,
} from '../../../apps/admin-example/src/api/mock-api'
import { CUSTOMERS, ORDERS } from '../../../apps/admin-example/src/data/seed'
import type { OrderQuery } from '../../../apps/admin-example/src/types'

function config(patch: Partial<MockApiConfig> = {}): MockApiConfig {
  return { ...DEFAULT_MOCK_CONFIG, delayMs: 0, ...patch }
}

function query(patch: Partial<OrderQuery> = {}): OrderQuery {
  return {
    keyword: '',
    dateRange: null,
    customerId: null,
    sort: null,
    page: 1,
    pageSize: 5,
    ...patch,
  }
}

describe('mock-api：筛选、排序与分页', () => {
  it('默认按 createdAt 降序、id 升序返回第一页 5 条', async () => {
    const api = createMockApi(config())
    const page = await api.fetchOrders(query())
    expect(page.total).toBe(ORDERS.length)
    expect(page.page).toBe(1)
    expect(page.pageSize).toBe(5)
    expect(page.items.map((item) => item.id)).toEqual([
      'ORD-2026-1001',
      'ORD-2026-1002',
      'ORD-2026-1003',
      'ORD-2026-1004',
      'ORD-2026-1005',
    ])
  })

  it('关键词匹配订单号、客户、商品与联系人（忽略大小写与首尾空白）', async () => {
    const api = createMockApi(config())
    const byCustomer = await api.fetchOrders(query({ keyword: ' 星河 ' }))
    expect(byCustomer.total).toBe(3)
    expect(byCustomer.items.map((item) => item.id)).toEqual([
      'ORD-2026-1001',
      'ORD-2026-1008',
      'ORD-2026-1015',
    ])
    const byProduct = await api.fetchOrders(query({ keyword: '温控器' }))
    expect(byProduct.total).toBe(3)
    const byContact = await api.fetchOrders(query({ keyword: '陈立' }))
    expect(byContact.total).toBe(3)
    const byId = await api.fetchOrders(query({ keyword: 'ord-2026-1010' }))
    expect(byId.items.map((item) => item.id)).toEqual(['ORD-2026-1010'])
  })

  it('日期范围筛选含起止边界，客户筛选与关键词可组合', async () => {
    const api = createMockApi(config())
    const range = await api.fetchOrders(query({ dateRange: ['2026-12-01', '2026-12-10'] }))
    expect(range.total).toBe(10)
    expect(range.items.map((item) => item.id)).toEqual([
      'ORD-2026-1010',
      'ORD-2026-1011',
      'ORD-2026-1012',
      'ORD-2026-1013',
      'ORD-2026-1014',
    ])
    const customer = await api.fetchOrders(query({ customerId: 'c01' }))
    expect(customer.total).toBe(3)
    const combined = await api.fetchOrders(
      query({ customerId: 'c01', dateRange: ['2026-12-01', '2026-12-10'] }),
    )
    expect(combined.items.map((item) => item.id)).toEqual(['ORD-2026-1015'])
    const emptyCustomer = await api.fetchOrders(query({ customerId: 'c12' }))
    expect(emptyCustomer.total).toBe(0)
    expect(emptyCustomer.items).toEqual([])
  })

  it('空数据模拟返回 0 条且 total 为 0', async () => {
    const api = createMockApi(config({ emptyResult: true }))
    const page = await api.fetchOrders(query())
    expect(page.total).toBe(0)
    expect(page.items).toEqual([])
    expect(page.page).toBe(1)
  })

  it('服务端排序：金额升/降序、日期升/降序、编号升/降序与取消排序', async () => {
    const api = createMockApi(config())
    const amountAsc = await api.fetchOrders(query({ sort: { prop: 'amount', order: 'ascending' } }))
    expect(amountAsc.items.map((item) => item.id)).toEqual([
      'ORD-2026-1009',
      'ORD-2026-1020',
      'ORD-2026-1004',
      'ORD-2026-1022',
      'ORD-2026-1016',
    ])
    const amountDesc = await api.fetchOrders(
      query({ sort: { prop: 'amount', order: 'descending' } }),
    )
    expect(amountDesc.items.map((item) => item.id)).toEqual([
      'ORD-2026-1010',
      'ORD-2026-1021',
      'ORD-2026-1003',
      'ORD-2026-1017',
      'ORD-2026-1014',
    ])
    // 同金额按 id 升序稳定排序
    const allAmountAsc = await api.fetchOrders(
      query({ sort: { prop: 'amount', order: 'ascending' }, pageSize: 30 }),
    )
    const tieIds = allAmountAsc.items.filter((item) => item.amount === 3200).map((item) => item.id)
    expect(tieIds).toEqual(['ORD-2026-1001', 'ORD-2026-1012'])

    const dateAsc = await api.fetchOrders(
      query({ sort: { prop: 'createdAt', order: 'ascending' } }),
    )
    expect(dateAsc.items.map((item) => item.id)).toEqual([
      'ORD-2026-1023',
      'ORD-2026-1022',
      'ORD-2026-1021',
      'ORD-2026-1020',
      'ORD-2026-1019',
    ])
    const idDesc = await api.fetchOrders(query({ sort: { prop: 'id', order: 'descending' } }))
    expect(idDesc.items.map((item) => item.id)).toEqual([
      'ORD-2026-1023',
      'ORD-2026-1022',
      'ORD-2026-1021',
      'ORD-2026-1020',
      'ORD-2026-1019',
    ])
    // 取消排序恢复默认顺序
    const cancelled = await api.fetchOrders(query({ sort: null }))
    expect(cancelled.items[0]?.id).toBe('ORD-2026-1001')
  })

  it('分页切片、越界页码钳制与每页条数', async () => {
    const api = createMockApi(config())
    const page2 = await api.fetchOrders(query({ page: 2 }))
    expect(page2.page).toBe(2)
    expect(page2.items.map((item) => item.id)).toEqual([
      'ORD-2026-1006',
      'ORD-2026-1007',
      'ORD-2026-1008',
      'ORD-2026-1009',
      'ORD-2026-1010',
    ])
    const page5 = await api.fetchOrders(query({ page: 5 }))
    expect(page5.items.map((item) => item.id)).toEqual([
      'ORD-2026-1021',
      'ORD-2026-1022',
      'ORD-2026-1023',
    ])
    const clamped = await api.fetchOrders(query({ page: 99 }))
    expect(clamped.page).toBe(5)
    expect(clamped.items).toHaveLength(3)
    const size10 = await api.fetchOrders(query({ pageSize: 10, page: 3 }))
    expect(size10.items).toHaveLength(3)
    expect(size10.page).toBe(3)
  })
})

describe('mock-api：失败、乱序与重试', () => {
  it('下一次列表请求失败为一次性开关，重试成功', async () => {
    const cfg = config({ failNextList: true })
    const api = createMockApi(cfg)
    await expect(api.fetchOrders(query())).rejects.toThrow('订单列表加载失败（模拟）')
    expect(cfg.failNextList).toBe(false)
    const page = await api.fetchOrders(query())
    expect(page.total).toBe(ORDERS.length)
  })

  it('乱序模拟：第 1 次请求慢、第 2 次请求快，迟到响应仍携带原查询结果', async () => {
    const api = createMockApi(config({ outOfOrder: true }), {
      slowDelayMs: 30,
      fastDelayMs: 5,
    })
    const order: string[] = []
    const first = api
      .fetchOrders(query({ keyword: '星河' }))
      .then((page) => ({ page, ids: page.items.map((item) => item.id) }))
    const second = api
      .fetchOrders(query({ keyword: '云杉' }))
      .then((page) => ({ page, ids: page.items.map((item) => item.id) }))
    first.then(() => order.push('first'))
    second.then(() => order.push('second'))
    const [firstResult, secondResult] = await Promise.all([first, second])
    expect(order).toEqual(['second', 'first'])
    expect(firstResult.ids).toEqual(['ORD-2026-1001', 'ORD-2026-1008', 'ORD-2026-1015'])
    expect(secondResult.ids).toEqual(['ORD-2026-1002', 'ORD-2026-1013'])
  })

  it('关闭乱序模拟后恢复普通延迟顺序', async () => {
    const cfg = config({ outOfOrder: true })
    const api = createMockApi(cfg, { slowDelayMs: 20, fastDelayMs: 5 })
    cfg.outOfOrder = false
    const order: string[] = []
    const first = api.fetchOrders(query()).then(() => order.push('first'))
    const second = api.fetchOrders(query()).then(() => order.push('second'))
    await Promise.all([first, second])
    expect(order).toEqual(['first', 'second'])
  })

  it('客户远程搜索：关键词过滤、空关键词返回全部、一次性失败', async () => {
    const cfg = config()
    const api = createMockApi(cfg)
    const all = await api.searchCustomers('')
    expect(all).toHaveLength(CUSTOMERS.length)
    const star = await api.searchCustomers('星')
    expect(star.map((item) => item.name)).toEqual(['星河科技'])
    const region = await api.searchCustomers('华东')
    expect(region.map((item) => item.id)).toEqual(['c01', 'c04', 'c07', 'c11'])
    const contact = await api.searchCustomers('林晚')
    expect(contact.map((item) => item.id)).toEqual(['c02'])
    cfg.failNextCustomer = true
    await expect(api.searchCustomers('星')).rejects.toThrow('客户列表加载失败（模拟）')
    expect(cfg.failNextCustomer).toBe(false)
    await expect(api.searchCustomers('星')).resolves.toHaveLength(1)
  })

  it('AbortSignal 取消列表请求并清理计时器', async () => {
    const api = createMockApi(config({ delayMs: 50 }))
    const controller = new AbortController()
    const pending = api.fetchOrders(query(), controller.signal)
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('mock-api：保存、批量操作、上传与重置', () => {
  it('保存订单更新字段并返回克隆，失败一次性且不修改数据', async () => {
    const cfg = config()
    const api = createMockApi(cfg)
    const before = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    const original = before.items[0]!
    const updated = await api.saveOrder(original.id, {
      customerId: 'c01',
      customerName: '星河科技',
      product: '智能温控器 Ultra',
      amount: 3999,
      status: 'paid',
      priority: 'high',
      createdAt: '2026-12-21',
      contact: '陈立',
      phone: '13800000001',
      address: '杭州市滨江区星河路 88 号',
      note: '已确认',
      attachments: [],
    })
    expect(updated.product).toBe('智能温控器 Ultra')
    expect(updated.amount).toBe(3999)
    expect(updated.status).toBe('paid')
    const after = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    expect(after.items[0]?.product).toBe('智能温控器 Ultra')

    cfg.failNextSave = true
    await expect(
      api.saveOrder(original.id, {
        customerId: 'c01',
        customerName: '星河科技',
        product: '不应写入',
        amount: 1,
        status: 'pending',
        priority: 'low',
        createdAt: '2026-12-21',
        contact: '陈立',
        phone: '13800000001',
        address: '杭州市滨江区星河路 88 号',
        note: '',
        attachments: [],
      }),
    ).rejects.toThrow('保存订单失败（模拟）')
    expect(cfg.failNextSave).toBe(false)
    const unchanged = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    expect(unchanged.items[0]?.product).toBe('智能温控器 Ultra')
    await expect(
      api.saveOrder('ORD-NOT-EXIST', {
        customerId: 'c01',
        customerName: '星河科技',
        product: 'x',
        amount: 1,
        status: 'pending',
        priority: 'low',
        createdAt: '2026-12-21',
        contact: '陈立',
        phone: '13800000001',
        address: '杭州市滨江区星河路 88 号',
        note: '',
        attachments: [],
      }),
    ).rejects.toThrow('订单不存在')
  })

  it('批量操作按状态流转：发货仅 paid、完成仅 shipped、取消仅 pending/paid，未知 id 跳过', async () => {
    const cfg = config()
    const api = createMockApi(cfg)
    const ship = await api.batchUpdate(['ORD-2026-1002', 'ORD-2026-1001', 'ORD-2026-9999'], 'ship')
    expect(ship).toEqual({ updated: 1, skipped: 2 })
    const complete = await api.batchUpdate(['ORD-2026-1003', 'ORD-2026-1001'], 'complete')
    expect(complete).toEqual({ updated: 1, skipped: 1 })
    const cancel = await api.batchUpdate(
      ['ORD-2026-1001', 'ORD-2026-1004', 'ORD-2026-1005'],
      'cancel',
    )
    expect(cancel).toEqual({ updated: 2, skipped: 1 })
    const page = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    expect(page.items[0]?.status).toBe('cancelled')
    const page1002 = await api.fetchOrders(query({ keyword: 'ORD-2026-1002' }))
    expect(page1002.items[0]?.status).toBe('shipped')
    const page1003 = await api.fetchOrders(query({ keyword: 'ORD-2026-1003' }))
    expect(page1003.items[0]?.status).toBe('completed')

    cfg.failNextBatch = true
    await expect(api.batchUpdate(['ORD-2026-1006'], 'ship')).rejects.toThrow('批量操作失败（模拟）')
    expect(cfg.failNextBatch).toBe(false)
  })

  it('上传附件回报进度并返回模拟地址；失败一次性；取消中止并停止进度', async () => {
    const cfg = config()
    const api = createMockApi(cfg, { uploadStepMs: 5 })
    const progress: number[] = []
    const file = {
      id: 'f1',
      name: '合同 扫描件.pdf',
      size: 1024,
      status: 'ready' as const,
      progress: 0,
    }
    const result = await api.uploadAttachment(file, new AbortController().signal, (percent) =>
      progress.push(percent),
    )
    expect(result.url).toContain('https://files.fitui.local/mock/')
    expect(result.url).toContain(encodeURIComponent('合同 扫描件.pdf'))
    expect(progress.at(-1)).toBe(100)
    expect(progress.length).toBeGreaterThanOrEqual(5)

    cfg.failNextUpload = true
    await expect(
      api.uploadAttachment(file, new AbortController().signal, () => undefined),
    ).rejects.toThrow('附件上传失败（模拟）')
    expect(cfg.failNextUpload).toBe(false)

    const controller = new AbortController()
    const cancelledProgress: number[] = []
    const pending = api.uploadAttachment(file, controller.signal, (percent) =>
      cancelledProgress.push(percent),
    )
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    await new Promise((resolve) => setTimeout(resolve, 25))
    expect(cancelledProgress).toEqual([])
  })

  it('reset 恢复初始订单并重置乱序计数', async () => {
    const api = createMockApi(config())
    await api.batchUpdate(['ORD-2026-1001'], 'cancel')
    const changed = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    expect(changed.items[0]?.status).toBe('cancelled')
    api.reset()
    const restored = await api.fetchOrders(query({ keyword: 'ORD-2026-1001' }))
    expect(restored.items[0]?.status).toBe('pending')
  })
})
