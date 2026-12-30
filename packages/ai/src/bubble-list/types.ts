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
  /**
   * 是否还有更早的历史消息可加载：为 true 时列表顶部显示历史加载区，
   * 滚动接近顶部（距顶 ≤ historyThreshold）或点击加载按钮时触发 load-history。
   * 默认 false（不渲染历史加载区，保持既有行为）。
   */
  hasMore?: boolean
  /**
   * 是否正在加载更早的历史消息（受控）：为 true 时历史加载区显示加载状态并阻止重复触发 load-history。
   * 默认 false。
   */
  loadingHistory?: boolean
  /**
   * 历史消息加载是否失败（受控）：为 true 时显示失败提示与重试按钮，并暂停自动触发（需手动点击重试）。
   * 默认 false。
   */
  historyError?: boolean
  /**
   * 距顶部触发历史加载的阈值（px）：滚动位置 ≤ 该值且满足加载条件时触发 load-history。
   * 默认 48。
   */
  historyThreshold?: number
  /**
   * 分批渲染批量大小（条）：> 0 时初始仅渲染末尾该数量消息，更早消息按帧分批补全并保持阅读位置；
   * 0 表示一次性渲染全部。默认 0（保持既有行为）。
   */
  renderBatchSize?: number
}
