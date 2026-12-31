import type { FitAiMessage, FitAiPrompt } from '@geniusmanyxh/fit-ai'
import type { FitAiSource } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai/suggestion'
import type { AnswerMeta, WorkspaceConversation } from '../types'
import { ANSWER_SOURCES, ANSWER_SUGGESTIONS, ANSWER_TEMPLATES } from './answers'

/** 历史消息每页条数。 */
export const HISTORY_PAGE_SIZE = 8
/** 长会话历史消息总数（初始一页 + 两页归档）。 */
export const HISTORY_TOTAL = 24
/** FitAiBubbleList 分批渲染批量（长会话加载到 24 条后触发分批补全）。 */
export const RENDER_BATCH_SIZE = 16

/** 空会话欢迎区的快捷提示词。 */
export const SEED_PROMPTS: FitAiPrompt[] = [
  {
    id: 'prompt-architecture',
    label: '组件架构与 Vite 配置',
    content: '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。',
    description: 'Markdown 回答含代码块与来源引用',
  },
  {
    id: 'prompt-ai-style',
    label: 'AI 组件按需样式',
    content: 'AI 组件如何做到按需加载样式？',
    description: '子路径入口与样式隔离',
  },
  {
    id: 'prompt-vapor',
    label: 'Vapor 与虚拟 DOM 对比',
    content: '对比 Vue Vapor 与虚拟 DOM 的差异。',
    description: '流式场景下的更新粒度',
  },
  {
    id: 'prompt-release',
    label: '发布检查清单',
    content: '生成一份发布前检查清单。',
    description: '列表、命令代码块与后续问题',
  },
]

/** 空会话欢迎区的系统提示气泡（直接使用 FitAiBubble 渲染）。 */
export const SYSTEM_NOTICE_MESSAGE: FitAiMessage = {
  id: 'system-notice',
  role: 'system',
  content: '**本地模拟**：回答由本地模拟服务生成，不请求任何外部网络或模型 API。',
  status: 'completed',
}

/** 模拟控制面板的说明文本（直接使用 FitAiMarkdown 渲染）。 */
export const SIMULATION_HELP = `**本地模拟流**：分片间隔、失败、乱序 / 迟到分片与历史加载失败均可配置；所有数据在浏览器内存中生成。`

function createHistoryMessage(n: number): FitAiMessage {
  const id = `hist-${String(n).padStart(2, '0')}`
  const extra =
    n % 3 === 0 ? '\n\n补充说明：长会话向上加载历史时保持原有阅读位置，不误显示新消息按钮。' : ''
  return {
    id,
    role: n % 2 === 1 ? 'user' : 'assistant',
    content: `第 ${n} 条历史消息：发布前需要确认版本号、变更日志与门禁结果。\n\n补充说明：向上加载历史后原阅读位置保持不变。${extra}`,
    status: 'completed',
    createdAt: 100 + n,
  }
}

function cloneSources(kind: keyof typeof ANSWER_SOURCES): FitAiSource[] {
  return ANSWER_SOURCES[kind].map((source) => ({ ...source }))
}

function cloneSuggestions(kind: keyof typeof ANSWER_SUGGESTIONS): FitAiSuggestionItem[] {
  return ANSWER_SUGGESTIONS[kind].map((item) => ({ ...item }))
}

function doneMeta(
  thinkingContent: string,
  duration: number,
  toolArguments: string,
  toolResult: string,
  sources: FitAiSource[],
  suggestions: FitAiSuggestionItem[],
): AnswerMeta {
  return {
    thinkingStatus: 'done',
    thinkingContent,
    thinkingSteps: [
      { id: 'analyze', label: '理解问题', status: 'done' },
      { id: 'retrieve', label: '检索本地知识库', status: 'done' },
      { id: 'compose', label: '组织回答', status: 'done' },
    ],
    thinkingDuration: duration,
    toolCall: {
      name: 'search_docs',
      title: '检索本地知识库',
      arguments: toolArguments,
      result: toolResult,
      status: 'success',
    },
    sources,
    suggestions,
    userAttachments: [],
  }
}

/** 工作台种子数据（每次调用返回独立克隆）。 */
export interface SeedData {
  conversations: WorkspaceConversation[]
  messages: Record<string, FitAiMessage[]>
  archive: Record<string, FitAiMessage[]>
  meta: Record<string, AnswerMeta>
  hasMore: Record<string, boolean>
}

/** 创建一份独立的种子数据副本。 */
export function createSeedData(): SeedData {
  const history = Array.from({ length: HISTORY_TOTAL }, (_, index) =>
    createHistoryMessage(index + 1),
  )
  const visibleHistory = history.slice(HISTORY_TOTAL - HISTORY_PAGE_SIZE)
  const archivedHistory = history.slice(0, HISTORY_TOTAL - HISTORY_PAGE_SIZE)

  const planningMessages: FitAiMessage[] = [
    {
      id: 'plan-u1',
      role: 'user',
      content: '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。',
      status: 'completed',
      createdAt: 10,
    },
    {
      id: 'plan-a1',
      role: 'assistant',
      content: ANSWER_TEMPLATES.architecture,
      status: 'completed',
      createdAt: 11,
    },
    {
      id: 'plan-u2',
      role: 'user',
      content: 'AI 组件如何做到按需加载样式？',
      status: 'completed',
      createdAt: 12,
    },
    {
      id: 'plan-a2',
      role: 'assistant',
      content: ANSWER_TEMPLATES.aiStyle,
      status: 'completed',
      createdAt: 13,
    },
  ]

  const conversations: WorkspaceConversation[] = [
    { id: 'conv-planning', title: '产品规划讨论', group: '今天', updatedAt: 1000, pinned: true },
    { id: 'conv-release', title: '发布检查清单', group: '今天', updatedAt: 900 },
    { id: 'conv-notes', title: '组件命名约定', group: '更早', updatedAt: 800 },
  ]

  return {
    conversations,
    messages: {
      'conv-planning': planningMessages,
      'conv-release': visibleHistory,
      'conv-notes': [],
    },
    archive: {
      'conv-planning': [],
      'conv-release': archivedHistory,
      'conv-notes': [],
    },
    meta: {
      'plan-a1': doneMeta(
        '已完成问题分析、本地资料检索与回答组织。',
        1280,
        '{"query":"FitUI 2.0 组件架构","scope":"local","kind":"architecture"}',
        '命中 3 条本地资料（architecture）',
        cloneSources('architecture'),
        cloneSuggestions('architecture'),
      ),
      'plan-a2': doneMeta(
        '已检索 AI 组件按需样式相关资料。',
        960,
        '{"query":"AI 组件按需样式","scope":"local","kind":"aiStyle"}',
        '命中 3 条本地资料（aiStyle）',
        cloneSources('aiStyle'),
        cloneSuggestions('aiStyle'),
      ),
      'hist-24': doneMeta(
        '已从本地归档检索发布检查相关历史消息。',
        980,
        '{"query":"发布检查清单","scope":"archive"}',
        '命中 8 条归档消息',
        cloneSources('release'),
        cloneSuggestions('release'),
      ),
    },
    hasMore: {
      'conv-planning': false,
      'conv-release': true,
      'conv-notes': false,
    },
  }
}
