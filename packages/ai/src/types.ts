// AI 共享数据模型（计划 8.2 逐字落地，唯一权威定义，ADR-006 §2）。
// 组件内共享类型经相对路径 '../types' 消费；公开类型禁引用内部包。
export type FitAiRole = 'user' | 'assistant' | 'system'

export type FitAiMessageStatus = 'pending' | 'streaming' | 'completed' | 'cancelled' | 'error'

export interface FitAiMessage {
  id: string
  role: FitAiRole
  content: string
  status?: FitAiMessageStatus
  createdAt?: number
}

export interface FitAiPrompt {
  id: string
  label: string
  content: string
  description?: string
  disabled?: boolean
}
