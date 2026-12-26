/** FitMessage 语义类型（旧版 default→info、warn→warning、error→danger，ADR-005 破坏性变更表）。 */
export type FitMessageType = 'success' | 'warning' | 'danger' | 'info'

/** 消息入队选项（旧版 msg 已更名为 content；'notime' 由 duration:0 替代）。 */
export interface FitMessageOptions {
  /** 消息文本（可被 FitMessage 默认插槽覆盖）。 */
  content: string
  /** 语义类型，默认 info。 */
  type?: FitMessageType
  /** 自动关闭毫秒数，默认 3000；0 = 不自动关闭（默认显示关闭按钮）。 */
  duration?: number
  /** 是否显示关闭按钮，默认跟随 duration===0。 */
  showClose?: boolean
  /** 同 type+content 合并计数递增（替代旧版 DOM class 判重）。 */
  grouping?: boolean
  /** 关闭回调（自动关闭/手动关闭/closeAll 均触发，每条恰好一次）。 */
  onClose?: () => void
}

/** 入队参数：字符串简写等价 { content }。 */
export type FitMessageParams = string | FitMessageOptions

/** 入队返回句柄：close 幂等，重复调用无副作用。 */
export interface FitMessageHandle {
  close(): void
}

/** 队列纯数据项（ADR-005 第 3 节：不含 DOM 引用与计时器）。 */
export interface FitMessageItem {
  id: number
  type: FitMessageType
  content: string
  duration: number
  showClose: boolean
  /** grouping 合并计数，初始 1。 */
  count: number
  onClose?: () => void
}

/** FitMessage 单条展示属性。 */
export interface FitMessageProps {
  /** 语义类型，默认 info。 */
  type?: FitMessageType
  /** 消息文本（可被默认插槽覆盖）。 */
  content?: string
  /** 是否显示关闭按钮，默认 false。 */
  showClose?: boolean
  /** grouping 计数徽标，默认 1；>1 时渲染。 */
  count?: number
}

/** useMessage() 返回的消息 API。 */
export interface UseMessageReturn {
  message(params: FitMessageParams): FitMessageHandle
  success(params: FitMessageParams): FitMessageHandle
  warning(params: FitMessageParams): FitMessageHandle
  info(params: FitMessageParams): FitMessageHandle
  danger(params: FitMessageParams): FitMessageHandle
  closeAll(): void
}
