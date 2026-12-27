import type { FitAiMessage } from '../types'

/** FitAiBubbleList 属性（受控 items；模型请求与流式更新由业务负责）。 */
export interface FitAiBubbleListProps {
  /** 消息列表（受控）：以消息 id 为稳定 key，流式增量不重建既有节点。 */
  items: FitAiMessage[]
  /** 可访问名称（滚动容器 aria-label），默认语言字典（zh-CN：「消息列表」/ en-US：Message list）。 */
  label?: string
  /**
   * 回底判定阈值（px）：滚动位置距底 ≤ 该值视为"在底部"（保持/恢复自动跟随），
   * 超出则视为用户主动上滚、暂停跟随；暂停期间有新内容时显示「新消息」按钮。
   * 默认 24。
   */
  followThreshold?: number
}
