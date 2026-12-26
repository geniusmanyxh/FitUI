/** FitNotification 语义类型（旧版 error→danger，ADR-005 破坏性变更表）。 */
export type FitNotificationType = 'success' | 'warning' | 'danger' | 'info'

/** 通知堆叠象限（各象限独立堆叠）。 */
export type FitNotificationPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'

/** 通知入队选项（旧版 message 字段已更名为 content；'notime' 由 duration:0 替代）。 */
export interface FitNotificationOptions {
  /** 通知正文（可被 FitNotification 默认插槽覆盖）。 */
  content: string
  /** 标题（可选，无标题不渲染标题区）。 */
  title?: string
  /** 语义类型，默认 info。 */
  type?: FitNotificationType
  /** 自动关闭毫秒数，默认 4500；0 = 不自动关闭。 */
  duration?: number
  /** 是否显示关闭按钮，默认 true。 */
  showClose?: boolean
  /** 同 type+content+title+position 合并计数递增（替代旧版 DOM class 判重）。 */
  grouping?: boolean
  /** 堆叠象限，默认 top-right。 */
  position?: FitNotificationPosition
  /** 点击条目回调（点击关闭按钮不触发）。 */
  onClick?: () => void
  /** 关闭回调（自动关闭/手动关闭/closeAll 均触发，每条恰好一次）。 */
  onClose?: () => void
}

/** 入队参数：字符串简写等价 { content }。 */
export type FitNotificationParams = string | FitNotificationOptions

/** 入队返回句柄：close 幂等，重复调用无副作用。 */
export interface FitNotificationHandle {
  close(): void
}

/** 队列纯数据项（ADR-005 第 3 节：不含 DOM 引用与计时器）。 */
export interface FitNotificationItem {
  id: number
  type: FitNotificationType
  content: string
  title?: string
  duration: number
  showClose: boolean
  position: FitNotificationPosition
  /** grouping 合并计数，初始 1。 */
  count: number
  onClick?: () => void
  onClose?: () => void
}

/** FitNotification 单条展示属性。 */
export interface FitNotificationProps {
  /** 语义类型，默认 info。 */
  type?: FitNotificationType
  /** 标题（可选）。 */
  title?: string
  /** 通知正文（可被默认插槽覆盖）。 */
  content?: string
  /** 是否显示关闭按钮，默认 true。 */
  showClose?: boolean
  /** grouping 计数徽标，默认 1；>1 时渲染。 */
  count?: number
}

/** useNotification() 返回的通知 API。 */
export interface UseNotificationReturn {
  notification(params: FitNotificationParams): FitNotificationHandle
  success(params: FitNotificationParams): FitNotificationHandle
  warning(params: FitNotificationParams): FitNotificationHandle
  info(params: FitNotificationParams): FitNotificationHandle
  danger(params: FitNotificationParams): FitNotificationHandle
  closeAll(): void
}
