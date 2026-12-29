import type { FitColor } from '@geniusmanyxh/fit-ui'
import type { OrderPriority, OrderStatus } from '../types'

/** 订单状态文案。 */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: '待付款',
  paid: '已付款',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
}

/** 订单状态标签语义色。 */
export const STATUS_COLORS: Record<OrderStatus, FitColor> = {
  pending: 'warning',
  paid: 'info',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'neutral',
}

/** 优先级文案。 */
export const PRIORITY_LABELS: Record<OrderPriority, string> = {
  low: '低',
  normal: '普通',
  high: '高',
}

/** 优先级标签语义色。 */
export const PRIORITY_COLORS: Record<OrderPriority, FitColor> = {
  low: 'neutral',
  normal: 'info',
  high: 'danger',
}

/** 状态下拉选项。 */
export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as OrderStatus[]).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}))

/** 优先级下拉选项。 */
export const PRIORITY_OPTIONS = (Object.keys(PRIORITY_LABELS) as OrderPriority[]).map((value) => ({
  value,
  label: PRIORITY_LABELS[value],
}))

/** 金额格式化（人民币两位小数）。 */
export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/** 状态值类型守卫。 */
export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && value in STATUS_LABELS
}

/** 优先级值类型守卫。 */
export function isOrderPriority(value: unknown): value is OrderPriority {
  return typeof value === 'string' && value in PRIORITY_LABELS
}
