/**
 * FitAiChat — AI 会话布局（消息区 + 提示词区 + 输入区，可插槽替换）。
 * 样式关联：语义 tokens 明暗自适应；受控组合组件，模型请求由业务负责。
 */
import './style/index.css'

export { default as FitAiChat } from './chat.vue'
export { FitAiConfigProvider, useFitAiLocale } from '../locale'
export type { FitAiChatProps } from './types'
export type { FitAiConfigProviderProps } from '../locale/types'
export type { FitAiLocale, FitAiLocaleMessages } from '../locale/messages'
