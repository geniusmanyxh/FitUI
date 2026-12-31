/**
 * FitAiThinking — AI 思考过程摘要（展示业务提供的公开进度与步骤）。
 * 样式关联：语义 tokens 明暗自适应；不请求模型、不暴露隐藏推理内容。
 */
import './style/index.css'

export { default as FitAiThinking } from './thinking.vue'
export type { FitAiThinkingProps, FitAiThinkingStatus, FitAiThinkingStep } from './types'
