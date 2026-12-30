/**
 * FitAiConversations — AI 历史会话列表（分组、切换、行内重命名）。
 * 样式关联：语义 tokens 明暗自适应；受控 modelValue/items，不内置持久化与后端。
 */
import './style/index.css'

export { default as FitAiConversations } from './conversations.vue'
export type { FitAiConversation, FitAiConversationsProps } from './types'
