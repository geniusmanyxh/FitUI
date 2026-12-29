import type { FitUploadFile } from '@geniusmanyxh/fit-ui/upload'

/** 订单状态。 */
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'

/** 订单优先级。 */
export type OrderPriority = 'low' | 'normal' | 'high'

/** 服务端可排序字段。 */
export type OrderSortProp = 'id' | 'amount' | 'createdAt'

/** 排序方向。 */
export type OrderSortOrder = 'ascending' | 'descending'

/** 当前排序状态（null 表示默认排序）。 */
export type OrderSortState = { prop: OrderSortProp; order: OrderSortOrder } | null

/** 批量操作类型。 */
export type BatchAction = 'ship' | 'complete' | 'cancel'

/** 应用视图。 */
export type AdminView = 'orders' | 'debug'

/** 客户档案。 */
export interface Customer {
  id: string
  name: string
  region: string
  contact: string
}

/** 订单实体（type alias 以兼容 FitTable 行数据的 Record 索引约束）。 */
export type Order = {
  id: string
  customerId: string
  customerName: string
  product: string
  amount: number
  status: OrderStatus
  priority: OrderPriority
  createdAt: string
  contact: string
  phone: string
  address: string
  note: string
  attachments: FitUploadFile[]
}

/** 表格行类型：在订单字段之外允许 selection/actions 功能列 key。 */
export type OrderTableRow = Order & { selection?: unknown; actions?: unknown }

/** 订单列表查询条件。 */
export interface OrderQuery {
  keyword: string
  dateRange: [string, string] | null
  customerId: string | null
  sort: OrderSortState
  page: number
  pageSize: number
}

/** 订单分页结果。 */
export interface OrderPage {
  items: Order[]
  total: number
  page: number
  pageSize: number
}

/** 保存订单提交载荷。 */
export interface OrderUpdate {
  customerId: string
  customerName: string
  product: string
  amount: number
  status: OrderStatus
  priority: OrderPriority
  createdAt: string
  contact: string
  phone: string
  address: string
  note: string
  attachments: FitUploadFile[]
}

/** 批量操作结果。 */
export interface BatchResult {
  updated: number
  skipped: number
}

/** 编辑抽屉表单模型（type alias 以兼容 FitForm model 的 Record 约束）。 */
export type OrderDraft = {
  customerId: string
  product: string
  amount: number | null
  status: OrderStatus
  priority: OrderPriority
  createdAt: string | null
  contact: string
  phone: string
  address: string
  note: string
  attachments: FitUploadFile[]
}

/** 操作日志条目。 */
export interface ActivityEntry {
  id: number
  time: string
  kind: 'info' | 'success' | 'warning' | 'danger'
  title: string
  detail: string
}
