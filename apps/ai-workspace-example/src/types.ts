import type { FitAiAttachment } from '@geniusmanyxh/fit-ai/attachments'
import type { FitAiSource } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai/suggestion'
import type { FitAiThinkingStatus, FitAiThinkingStep } from '@geniusmanyxh/fit-ai/thinking'
import type { MockToolCallInfo } from './api/mock-stream'

/** 工作台会话条目（与 FitAiConversations 的 FitAiConversation 字段兼容）。 */
export interface WorkspaceConversation {
  id: string
  title: string
  group?: string
  updatedAt?: number
  pinned?: boolean
}

/** 单条助手回答的公开元信息（思考进度 / 工具调用 / 来源 / 后续问题 / 用户附件）。 */
export interface AnswerMeta {
  thinkingStatus: FitAiThinkingStatus
  thinkingContent: string
  thinkingSteps: FitAiThinkingStep[]
  thinkingDuration?: number
  toolCall: MockToolCallInfo | null
  sources: FitAiSource[]
  suggestions: FitAiSuggestionItem[]
  userAttachments: FitAiAttachment[]
}

/** 操作日志条目（无时间戳，保持视觉基准确定性）。 */
export interface ActivityEntry {
  id: number
  kind: 'info' | 'success' | 'warning' | 'danger'
  text: string
}

/** 本地模拟服务配置。 */
export interface SimulationConfig {
  chunkDelayMs: number
  failNext: boolean
  outOfOrder: boolean
  failNextAttachment: boolean
  failNextHistory: boolean
}
