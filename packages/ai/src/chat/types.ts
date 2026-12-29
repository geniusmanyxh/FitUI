import type { FitAiMessage, FitAiPrompt } from '../types'

export type { FitAiConfigProviderProps } from '../locale/types'
export type { FitAiLocale, FitAiLocaleMessages } from '../locale/messages'

/** FitAiChat 属性（会话布局组合；受控组件，模型请求由业务负责）。 */
export interface FitAiChatProps {
  /** 消息列表（透传 FitAiBubbleList；messages 插槽替换时忽略）。 */
  items?: FitAiMessage[]
  /** 提示词列表（提供且非空时渲染提示词区，透传 FitAiPrompts）。 */
  prompts?: FitAiPrompt[]
  /** 输入文本（受控 v-model，透传 FitAiSender；需配合 v-model 使用）。 */
  modelValue?: string
  /** 生成中（受控，透传 FitAiSender）：true 显示停止按钮。 */
  loading?: boolean
  /** 可访问名称（根 section aria-label），默认语言字典（zh-CN：「AI 会话」/ en-US：AI conversation）。 */
  label?: string
}
