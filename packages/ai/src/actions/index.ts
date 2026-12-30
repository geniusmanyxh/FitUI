/**
 * FitAiActions — AI 消息操作条（复制、重试、赞/踩反馈、自定义操作）。
 * 样式关联：语义 tokens 明暗自适应；反馈经 v-model:feedback 受控回流。
 */
import './style/index.css'

export { default as FitAiActions } from './actions.vue'
export type { FitAiActionItem, FitAiActionsProps, FitAiActionsSize, FitAiFeedback } from './types'
