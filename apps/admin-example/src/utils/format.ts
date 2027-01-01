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

/** 优先级展示模式：highlight 突出（danger 标签）、plain 次级文本、anomaly 异常值突出（warning 标签）。 */
export interface PriorityDisplay {
  mode: 'highlight' | 'plain' | 'anomaly'
  label: string
}

/**
 * 优先级展示规则：仅高优先级与异常值突出。
 * 高优先级 → 突出标签；普通/低 → 次级文本；无法识别的值视为异常值 → 突出并保留原始文本。
 */
export function priorityDisplay(value: unknown): PriorityDisplay {
  if (isOrderPriority(value)) {
    return value === 'high'
      ? { mode: 'highlight', label: PRIORITY_LABELS[value] }
      : { mode: 'plain', label: PRIORITY_LABELS[value] }
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { mode: 'anomaly', label: String(value) }
  }
  const label = typeof value === 'string' && value.trim() !== '' ? value.trim() : '未知'
  return { mode: 'anomaly', label }
}
