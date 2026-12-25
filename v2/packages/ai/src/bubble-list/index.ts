/**
 * FitAiBubbleList — AI 消息列表（自动跟随 × 上滚暂停 × 新消息回底）。
 * 样式关联：语义 tokens 明暗自适应；列表项经 FitAiBubble 渲染，id 稳定 key。
 */
import './style/index.css'

export { default as FitAiBubbleList } from './bubble-list.vue'
export type { FitAiBubbleListProps } from './types'
