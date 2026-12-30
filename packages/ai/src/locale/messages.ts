import type { FitAiAttachmentStatus } from '../attachments/types'
import type { FitAiThinkingStatus } from '../thinking/types'
import type { FitAiToolCallStatus } from '../tool-call/types'
import type { FitAiMessageStatus, FitAiRole } from '../types'

/** AI 包内置语言标记（首批支持 zh-CN / en-US，未识别值回退 zh-CN）。 */
export type FitAiLocale = 'zh-CN' | 'en-US'

/** 消息气泡文案。 */
export interface FitAiBubbleLocaleMessages {
  /** 角色显示名。 */
  role: Record<FitAiRole, string>
  /** 默认头像无障碍名称。 */
  avatarLabel: Record<FitAiRole, string>
  /** 默认头像字符。 */
  avatarChar: Record<FitAiRole, string>
  /** 状态播报文案（completed 为空串）。 */
  status: Record<FitAiMessageStatus, string>
}

/** 消息列表文案。 */
export interface FitAiBubbleListLocaleMessages {
  /** 滚动容器无障碍名称。 */
  label: string
  /** 新消息回底按钮文案。 */
  newMessages: string
  /** 加载更早历史消息按钮文案。 */
  loadHistory: string
  /** 历史消息加载中状态文案。 */
  loadingHistory: string
  /** 历史消息加载失败提示文案。 */
  historyError: string
  /** 重试加载历史消息按钮文案。 */
  retryHistory: string
}

/** 会话布局文案。 */
export interface FitAiChatLocaleMessages {
  /** 根 section 无障碍名称。 */
  label: string
}

/** Markdown 文案。 */
export interface FitAiMarkdownLocaleMessages {
  /** 带语言代码块的无障碍名称。 */
  codeBlock: (lang: string) => string
  /** 无语言代码块的无障碍名称。 */
  codeBlockPlain: string
}

/** 提示词文案。 */
export interface FitAiPromptsLocaleMessages {
  /** 根节点无障碍名称。 */
  label: string
}

/** 输入发送器文案。 */
export interface FitAiSenderLocaleMessages {
  /** 隐藏 label 文案（关联 textarea）。 */
  label: string
  /** 生成中状态播报。 */
  generating: string
  /** 已停止状态播报。 */
  stopped: string
  /** 停止按钮无障碍名称。 */
  stop: string
  /** 发送按钮无障碍名称。 */
  send: string
}

/** 消息操作条文案。 */
export interface FitAiActionsLocaleMessages {
  /** 操作组无障碍名称。 */
  label: string
  /** 复制按钮无障碍名称。 */
  copy: string
  /** 复制成功状态播报。 */
  copied: string
  /** 复制失败状态播报。 */
  copyFailed: string
  /** 重试按钮无障碍名称。 */
  retry: string
  /** 赞按钮无障碍名称。 */
  like: string
  /** 踩按钮无障碍名称。 */
  dislike: string
}

/** 来源引用文案。 */
export interface FitAiSourcesLocaleMessages {
  /** 根节点无障碍名称。 */
  label: string
  /** 展开剩余来源按钮文案（插值剩余数量）。 */
  showMore: (count: number) => string
  /** 收起来源按钮文案。 */
  showLess: string
}

/** 附件列表文案。 */
export interface FitAiAttachmentsLocaleMessages {
  /** 根节点无障碍名称。 */
  label: string
  /** 移除按钮无障碍名称（插值文件名）。 */
  remove: (name: string) => string
  /** 附件状态文案（done 为空串）。 */
  status: Record<FitAiAttachmentStatus, string>
}

/** 历史会话列表文案。 */
export interface FitAiConversationsLocaleMessages {
  /** 根节点无障碍名称。 */
  label: string
  /** 重命名按钮与行内输入框无障碍名称（插值会话标题）。 */
  rename: (title: string) => string
  /** 空列表文案。 */
  empty: string
  /** 置顶标记读屏文本。 */
  pinned: string
}

/** 推荐操作文案。 */
export interface FitAiSuggestionLocaleMessages {
  /** 根节点无障碍名称。 */
  label: string
}

/** 空会话欢迎区域文案。 */
export interface FitAiWelcomeLocaleMessages {
  /** 默认标题。 */
  title: string
  /** 默认描述。 */
  description: string
}

/** 思考过程文案。 */
export interface FitAiThinkingLocaleMessages {
  /** 默认标题。 */
  title: string
  /** 状态文案。 */
  status: Record<FitAiThinkingStatus, string>
  /** 用时文案（插值毫秒，按秒展示）。 */
  duration: (ms: number) => string
}

/** 工具调用文案。 */
export interface FitAiToolCallLocaleMessages {
  /** 根节点无障碍名称（插值工具名）。 */
  label: (name: string) => string
  /** 状态文案。 */
  status: Record<FitAiToolCallStatus, string>
  /** 参数区标签。 */
  arguments: string
  /** 结果区标签。 */
  result: string
  /** 错误区标签。 */
  error: string
  /** 重试按钮文案。 */
  retry: string
}

/** 将毫秒格式化为秒文本（整数去尾零，非法值回退 0）。 */
function formatAiDurationSeconds(ms: number): string {
  const safe = typeof ms === 'number' && Number.isFinite(ms) && ms >= 0 ? ms : 0
  const seconds = Math.round(safe / 100) / 10
  return Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1)
}

/** FitAI 组件文案字典（按组件分组，函数项用于插值）。 */
export interface FitAiLocaleMessages {
  actions: FitAiActionsLocaleMessages
  attachments: FitAiAttachmentsLocaleMessages
  bubble: FitAiBubbleLocaleMessages
  bubbleList: FitAiBubbleListLocaleMessages
  chat: FitAiChatLocaleMessages
  conversations: FitAiConversationsLocaleMessages
  markdown: FitAiMarkdownLocaleMessages
  prompts: FitAiPromptsLocaleMessages
  sender: FitAiSenderLocaleMessages
  sources: FitAiSourcesLocaleMessages
  suggestion: FitAiSuggestionLocaleMessages
  thinking: FitAiThinkingLocaleMessages
  toolCall: FitAiToolCallLocaleMessages
  welcome: FitAiWelcomeLocaleMessages
}

/** 简体中文文案（默认语言）。 */
export const zhCNAiLocaleMessages: FitAiLocaleMessages = {
  actions: {
    label: '消息操作',
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    retry: '重试',
    like: '赞',
    dislike: '踩',
  },
  attachments: {
    label: '附件',
    remove: (name) => `移除 ${name}`,
    status: {
      pending: '等待上传',
      uploading: '上传中…',
      done: '',
      error: '上传失败',
    },
  },
  bubble: {
    role: { user: '我', assistant: '助手', system: '系统' },
    avatarLabel: { user: '用户头像', assistant: '助手头像', system: '系统头像' },
    avatarChar: { user: '我', assistant: 'AI', system: '系' },
    status: {
      pending: '等待响应…',
      streaming: '正在生成…',
      completed: '',
      cancelled: '已取消生成',
      error: '生成失败',
    },
  },
  bubbleList: {
    label: '消息列表',
    newMessages: '新消息',
    loadHistory: '加载更早消息',
    loadingHistory: '正在加载历史消息…',
    historyError: '历史消息加载失败',
    retryHistory: '重试加载历史消息',
  },
  chat: { label: 'AI 会话' },
  conversations: {
    label: '历史会话',
    rename: (title) => `重命名 ${title}`,
    empty: '暂无历史会话',
    pinned: '已置顶',
  },
  markdown: { codeBlock: (lang) => `${lang} 代码块`, codeBlockPlain: '代码块' },
  prompts: { label: '提示词' },
  sender: {
    label: '消息输入',
    generating: '正在生成回复',
    stopped: '已停止生成',
    stop: '停止生成',
    send: '发送',
  },
  sources: {
    label: '来源',
    showMore: (count) => `展开其余 ${count} 条来源`,
    showLess: '收起来源',
  },
  suggestion: { label: '推荐操作' },
  thinking: {
    title: '思考过程',
    status: {
      pending: '等待中',
      running: '思考中…',
      done: '已完成',
      error: '思考失败',
    },
    duration: (ms) => `用时 ${formatAiDurationSeconds(ms)} 秒`,
  },
  toolCall: {
    label: (name) => `工具调用 ${name}`,
    status: {
      pending: '等待执行',
      running: '执行中…',
      success: '执行成功',
      error: '执行失败',
    },
    arguments: '参数',
    result: '结果',
    error: '错误',
    retry: '重试',
  },
  welcome: {
    title: '有什么可以帮你？',
    description: '开始新的对话，或从下方建议快速开始。',
  },
}

/** 美式英文文案。 */
export const enUSAiLocaleMessages: FitAiLocaleMessages = {
  actions: {
    label: 'Message actions',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    retry: 'Retry',
    like: 'Like',
    dislike: 'Dislike',
  },
  attachments: {
    label: 'Attachments',
    remove: (name) => `Remove ${name}`,
    status: {
      pending: 'Pending',
      uploading: 'Uploading…',
      done: '',
      error: 'Upload failed',
    },
  },
  bubble: {
    role: { user: 'You', assistant: 'Assistant', system: 'System' },
    avatarLabel: { user: 'User avatar', assistant: 'Assistant avatar', system: 'System avatar' },
    avatarChar: { user: 'U', assistant: 'AI', system: 'S' },
    status: {
      pending: 'Waiting for response…',
      streaming: 'Generating…',
      completed: '',
      cancelled: 'Generation cancelled',
      error: 'Generation failed',
    },
  },
  bubbleList: {
    label: 'Message list',
    newMessages: 'New messages',
    loadHistory: 'Load earlier messages',
    loadingHistory: 'Loading earlier messages…',
    historyError: 'Failed to load earlier messages',
    retryHistory: 'Retry loading earlier messages',
  },
  chat: { label: 'AI conversation' },
  conversations: {
    label: 'Conversation history',
    rename: (title) => `Rename ${title}`,
    empty: 'No conversations yet',
    pinned: 'Pinned',
  },
  markdown: { codeBlock: (lang) => `${lang} code block`, codeBlockPlain: 'Code block' },
  prompts: { label: 'Prompts' },
  sender: {
    label: 'Message input',
    generating: 'Generating response',
    stopped: 'Generation stopped',
    stop: 'Stop generating',
    send: 'Send',
  },
  sources: {
    label: 'Sources',
    showMore: (count) => `Show ${count} more sources`,
    showLess: 'Show fewer sources',
  },
  suggestion: { label: 'Suggestions' },
  thinking: {
    title: 'Thinking',
    status: {
      pending: 'Pending',
      running: 'Thinking…',
      done: 'Completed',
      error: 'Failed',
    },
    duration: (ms) => `Took ${formatAiDurationSeconds(ms)}s`,
  },
  toolCall: {
    label: (name) => `Tool call ${name}`,
    status: {
      pending: 'Pending',
      running: 'Running…',
      success: 'Succeeded',
      error: 'Failed',
    },
    arguments: 'Arguments',
    result: 'Result',
    error: 'Error',
    retry: 'Retry',
  },
  welcome: {
    title: 'How can I help you?',
    description: 'Start a new conversation or pick a suggestion below.',
  },
}

/** 内置语言文案字典映射。 */
export const fitAiLocaleMessages: Record<FitAiLocale, FitAiLocaleMessages> = {
  'zh-CN': zhCNAiLocaleMessages,
  'en-US': enUSAiLocaleMessages,
}

/** 解析语言标记：仅识别内置语言，其余（含空串/非法值）回退 zh-CN。 */
export function resolveFitAiLocale(locale?: string): FitAiLocale {
  return locale === 'en-US' ? 'en-US' : 'zh-CN'
}

/** 按语言标记取文案字典，未识别语言回退 zh-CN。 */
export function getFitAiLocaleMessages(locale?: string): FitAiLocaleMessages {
  return fitAiLocaleMessages[resolveFitAiLocale(locale)]
}
