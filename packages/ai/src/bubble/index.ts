/**
 * FitAiBubble — AI 消息气泡（role 方位 × status 状态呈现）。
 * 样式关联：语义 tokens 明暗自适应；内容默认经 FitAiMarkdown 渲染。
 */
import './style/index.css'

export { default as FitAiBubble } from './bubble.vue'
export type { FitAiBubbleProps } from './types'
