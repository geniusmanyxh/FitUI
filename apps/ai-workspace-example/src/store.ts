import { computed, reactive, ref } from 'vue'
import type { FitAiMessage, FitAiPrompt } from '@geniusmanyxh/fit-ai'
import type { FitAiActionItem, FitAiFeedback } from '@geniusmanyxh/fit-ai/actions'
import type { FitAiAttachment } from '@geniusmanyxh/fit-ai/attachments'
import type { FitAiSource } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai/suggestion'
import {
  createMockStreamService,
  type MockAnswerPlan,
  type MockStreamEvent,
  type MockStreamService,
} from './api/mock-stream'
import { buildAnswerPlan } from './data/answers'
import { createSampleAttachment, type SampleAttachmentKind } from './data/attachments'
import { createSeedData, HISTORY_PAGE_SIZE } from './data/seed'
import type { ActivityEntry, AnswerMeta, SimulationConfig, WorkspaceConversation } from './types'
import { truncateText } from './utils/format'

/** 默认分片间隔（毫秒）。 */
export const DEFAULT_CHUNK_DELAY_MS = 80
const DEFAULT_HISTORY_DELAY_MS = 400
const DEFAULT_UPLOAD_PENDING_MS = 120
const DEFAULT_UPLOAD_STEP_MS = 480
const MAX_LOG_ENTRIES = 40

type SimulationFlag = 'failNext' | 'outOfOrder' | 'failNextAttachment' | 'failNextHistory'

const SIMULATION_LABELS: Record<SimulationFlag, string> = {
  failNext: '下一次回答失败',
  outOfOrder: '乱序 / 迟到分片',
  failNextAttachment: '附件上传失败',
  failNextHistory: '历史加载失败',
}

/** 工作台 store 创建选项（测试可注入模拟流服务、时钟与更短延迟）。 */
export interface WorkspaceStoreOptions {
  service?: MockStreamService
  now?: () => number
  historyDelayMs?: number
  uploadPendingMs?: number
  uploadStepMs?: number
  initialSimulation?: Partial<SimulationConfig>
}

function createEmptyMeta(): AnswerMeta {
  return {
    thinkingStatus: 'pending',
    thinkingContent: '',
    thinkingSteps: [],
    thinkingDuration: undefined,
    toolCall: null,
    sources: [],
    suggestions: [],
    userAttachments: [],
  }
}

/**
 * 创建 AI 工作台响应式 store：会话管理、本地模拟流式状态机、停止/失败重试、
 * 乱序与迟到分片丢弃、会话切换隔离、历史消息分页、附件上传状态机与清理。
 */
export function createWorkspaceStore(options: WorkspaceStoreOptions = {}) {
  const seed = createSeedData()
  const service = options.service ?? createMockStreamService()
  const now = options.now ?? (() => Date.now())
  const historyDelayMs = options.historyDelayMs ?? DEFAULT_HISTORY_DELAY_MS
  const uploadPendingMs = options.uploadPendingMs ?? DEFAULT_UPLOAD_PENDING_MS
  const uploadStepMs = options.uploadStepMs ?? DEFAULT_UPLOAD_STEP_MS

  const conversations = ref<WorkspaceConversation[]>(seed.conversations)
  const activeConversationId = ref<string | null>(seed.conversations[0]?.id ?? null)
  const messagesByConversation = reactive<Record<string, FitAiMessage[]>>(seed.messages)
  const metaByMessage = reactive<Record<string, AnswerMeta>>(seed.meta)
  const feedbackByMessage = reactive<Record<string, FitAiFeedback | null>>({})
  const archiveByConversation = reactive<Record<string, FitAiMessage[]>>(seed.archive)
  const hasMoreByConversation = reactive<Record<string, boolean>>(seed.hasMore)
  const loadingHistory = ref(false)
  const historyError = ref(false)
  const following = ref(true)
  const generating = ref(false)
  const composerText = ref('')
  const composerAttachments = ref<FitAiAttachment[]>([])
  const simulation = reactive<SimulationConfig>({
    chunkDelayMs: DEFAULT_CHUNK_DELAY_MS,
    failNext: false,
    outOfOrder: false,
    failNextAttachment: false,
    failNextHistory: false,
    ...options.initialSimulation,
  })
  const activityLog = ref<ActivityEntry[]>([])
  const stats = reactive({
    generations: 0,
    completed: 0,
    cancelled: 0,
    errors: 0,
    lateChunks: 0,
    historyLoads: 0,
    attachments: 0,
  })
  const lastSourceTitle = ref('')
  const lastCopy = ref<'idle' | 'success' | 'failed'>('idle')

  let disposed = false
  let logSeq = 0
  let conversationSeq = 0
  let attachmentSeq = 0
  let messageSeq = 0
  let requestSeq = 0
  let historyToken = 0
  let historyTimer: ReturnType<typeof setTimeout> | undefined
  let activeRequest: {
    token: number
    conversationId: string
    messageId: string
    controller: AbortController
  } | null = null
  const lastSeqByMessage = new Map<string, number>()
  const uploadTimers = new Map<string, ReturnType<typeof setTimeout>[]>()

  const activeConversation = computed<WorkspaceConversation | null>(() => {
    const id = activeConversationId.value
    if (!id) return null
    return conversations.value.find((item) => item.id === id) ?? null
  })
  const activeMessages = computed<FitAiMessage[]>(() => {
    const id = activeConversationId.value
    if (!id) return []
    return messagesByConversation[id] ?? []
  })
  const activeAssistantMessage = computed<FitAiMessage | null>(() => {
    const list = activeMessages.value
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const message = list[index]
      if (message && message.role === 'assistant') return message
    }
    return null
  })
  const activeMeta = computed<AnswerMeta | null>(() => {
    const assistant = activeAssistantMessage.value
    if (!assistant) return null
    return metaByMessage[assistant.id] ?? null
  })
  const activeFeedback = computed<FitAiFeedback | null>(() => {
    const assistant = activeAssistantMessage.value
    if (!assistant) return null
    return feedbackByMessage[assistant.id] ?? null
  })
  const activeHasMore = computed<boolean>(() => {
    const id = activeConversationId.value
    if (!id) return false
    return hasMoreByConversation[id] === true
  })
  const hasPendingAttachments = computed<boolean>(() =>
    composerAttachments.value.some(
      (item) => item.status === 'pending' || item.status === 'uploading',
    ),
  )
  const hasFailedAttachments = computed<boolean>(() =>
    composerAttachments.value.some((item) => item.status === 'error'),
  )
  const senderDisabled = computed<boolean>(
    () =>
      activeConversationId.value === null ||
      hasPendingAttachments.value ||
      hasFailedAttachments.value,
  )
  const senderPlaceholder = computed<string>(() =>
    activeConversationId.value === null ? '请先新建会话' : '输入消息，Enter 发送，Shift+Enter 换行',
  )
  const composerHint = computed<string>(() => {
    if (generating.value) return '正在生成，可点击停止并保留已生成内容'
    if (activeConversationId.value === null) return '请先新建会话'
    if (hasPendingAttachments.value) return '附件上传中，完成后可发送'
    if (hasFailedAttachments.value) return '存在上传失败的附件，请移除后发送'
    return 'Enter 发送 / Shift+Enter 换行'
  })
  const copyStatusText = computed<string>(() => {
    if (lastCopy.value === 'success') return '复制成功'
    if (lastCopy.value === 'failed') return '复制失败'
    return '未复制'
  })
  const lastSourceText = computed<string>(() =>
    lastSourceTitle.value ? `最近来源：${lastSourceTitle.value}` : '',
  )

  function log(kind: ActivityEntry['kind'], text: string): void {
    if (disposed) return
    logSeq += 1
    const entry: ActivityEntry = { id: logSeq, kind, text }
    activityLog.value = [entry, ...activityLog.value].slice(0, MAX_LOG_ENTRIES)
  }

  function conversationTitle(id: string): string {
    return conversations.value.find((item) => item.id === id)?.title ?? id
  }

  function touchConversation(id: string): void {
    const target = conversations.value.find((item) => item.id === id)
    if (target) target.updatedAt = now()
  }

  function findMessage(conversationId: string, messageId: string): FitAiMessage | undefined {
    return (messagesByConversation[conversationId] ?? []).find((item) => item.id === messageId)
  }

  function nextMessageId(prefix: 'u' | 'a'): string {
    messageSeq += 1
    return `${prefix}-${messageSeq}`
  }

  function recordLateChunk(text: string): void {
    stats.lateChunks += 1
    log('warning', `丢弃迟到分片：${truncateText(text, 12)}`)
  }

  function cancelHistoryLoad(): void {
    historyToken += 1
    if (historyTimer !== undefined) {
      clearTimeout(historyTimer)
      historyTimer = undefined
    }
    loadingHistory.value = false
    historyError.value = false
  }

  function cancelActiveGeneration(reason: string): void {
    const active = activeRequest
    if (!active) return
    activeRequest = null
    active.controller.abort()
    const message = findMessage(active.conversationId, active.messageId)
    if (message && (message.status === 'pending' || message.status === 'streaming')) {
      message.status = 'cancelled'
      const meta = metaByMessage[active.messageId]
      if (meta) {
        if (meta.thinkingStatus === 'running' || meta.thinkingStatus === 'pending') {
          meta.thinkingStatus = 'done'
        }
        if (
          meta.toolCall &&
          (meta.toolCall.status === 'running' || meta.toolCall.status === 'pending')
        ) {
          meta.toolCall = { ...meta.toolCall, status: 'error', error: '生成已停止（模拟）' }
        }
      }
    }
    generating.value = false
    stats.cancelled += 1
    log('warning', `已停止生成：${reason}`)
  }

  function clearUploadTimersFor(id: string): void {
    const timers = uploadTimers.get(id)
    if (!timers) return
    for (const timer of timers) clearTimeout(timer)
    uploadTimers.delete(id)
  }

  function clearAllUploadTimers(): void {
    for (const id of uploadTimers.keys()) clearUploadTimersFor(id)
  }

  function updateAttachment(id: string, patch: Partial<FitAiAttachment>): void {
    const target = composerAttachments.value.find((item) => item.id === id)
    if (!target) return
    Object.assign(target, patch)
  }

  function scheduleAttachmentUpload(id: string): void {
    const pendingTimer = setTimeout(() => {
      if (disposed) return
      updateAttachment(id, { status: 'uploading' })
      const stepTimer = setTimeout(() => {
        if (disposed) return
        uploadTimers.delete(id)
        const target = composerAttachments.value.find((item) => item.id === id)
        if (!target) return
        if (simulation.failNextAttachment) {
          simulation.failNextAttachment = false
          updateAttachment(id, { status: 'error' })
          log('danger', `附件上传失败：${target.name}`)
          return
        }
        updateAttachment(id, { status: 'done' })
        log('success', `附件上传完成：${target.name}`)
      }, uploadStepMs)
      const timers = uploadTimers.get(id)
      if (timers) timers.push(stepTimer)
      else uploadTimers.set(id, [stepTimer])
    }, uploadPendingMs)
    uploadTimers.set(id, [pendingTimer])
  }

  function handleStreamEvent(
    token: number,
    conversationId: string,
    messageId: string,
    event: MockStreamEvent,
  ): void {
    if (disposed) return
    if (
      !activeRequest ||
      activeRequest.token !== token ||
      activeRequest.conversationId !== conversationId ||
      activeConversationId.value !== conversationId
    ) {
      if (event.type === 'chunk') recordLateChunk(event.text)
      return
    }
    const message = findMessage(conversationId, messageId)
    const meta = metaByMessage[messageId]
    if (!message || !meta) return
    if (event.type === 'thinking') {
      meta.thinkingStatus = event.status
      meta.thinkingContent = event.content
      meta.thinkingSteps = event.steps.map((step) => ({ ...step }))
      if (event.duration !== undefined) meta.thinkingDuration = event.duration
      if (event.status === 'running' && message.status === 'pending') {
        message.status = 'streaming'
      }
      return
    }
    if (event.type === 'tool') {
      meta.toolCall = { ...event.tool }
      return
    }
    if (event.type === 'chunk') {
      if (event.late) {
        recordLateChunk(event.text)
        return
      }
      const lastSeq = lastSeqByMessage.get(messageId) ?? -1
      if (event.seq <= lastSeq) {
        recordLateChunk(event.text)
        return
      }
      lastSeqByMessage.set(messageId, event.seq)
      if (message.status === 'pending') message.status = 'streaming'
      message.content += event.text
      return
    }
    if (event.type === 'done') {
      message.status = 'completed'
      meta.thinkingStatus = 'done'
      meta.thinkingSteps = meta.thinkingSteps.map((step) => ({ ...step, status: 'done' }))
      meta.sources = event.sources.map((source) => ({ ...source }))
      meta.suggestions = event.suggestions.map((item) => ({ ...item }))
      activeRequest = null
      generating.value = false
      stats.completed += 1
      log('success', '回答生成完成')
      return
    }
    if (event.type === 'error') {
      message.status = 'error'
      meta.thinkingStatus = 'error'
      meta.thinkingContent = event.message
      meta.thinkingSteps = meta.thinkingSteps.map((step) => ({ ...step, status: 'error' }))
      if (meta.toolCall) {
        meta.toolCall = { ...meta.toolCall, status: 'error', error: event.toolError }
      }
      activeRequest = null
      generating.value = false
      stats.errors += 1
      log('danger', `回答生成失败：${event.message}`)
    }
  }

  function startGeneration(
    conversationId: string,
    assistantMessageId: string,
    promptText: string,
  ): void {
    const token = ++requestSeq
    const controller = new AbortController()
    activeRequest = { token, conversationId, messageId: assistantMessageId, controller }
    generating.value = true
    stats.generations += 1
    lastSeqByMessage.delete(assistantMessageId)
    if (!metaByMessage[assistantMessageId]) metaByMessage[assistantMessageId] = createEmptyMeta()
    const meta = metaByMessage[assistantMessageId]
    if (!meta) return
    const plan: MockAnswerPlan = buildAnswerPlan(promptText, meta.userAttachments)
    meta.thinkingStatus = 'pending'
    meta.thinkingContent = ''
    meta.thinkingSteps = plan.thinking.steps.map((step) => ({
      id: step.id,
      label: step.label,
      status: 'pending' as const,
    }))
    meta.thinkingDuration = undefined
    meta.toolCall = null
    meta.sources = []
    meta.suggestions = []
    const fail = simulation.failNext
    if (fail) simulation.failNext = false
    const outOfOrder = simulation.outOfOrder
    const delayMs = simulation.chunkDelayMs
    void service.run({
      signal: controller.signal,
      plan,
      delayMs,
      fail,
      outOfOrder,
      onEvent: (event) => handleStreamEvent(token, conversationId, assistantMessageId, event),
    })
  }

  function createConversation(title?: string): string {
    cancelActiveGeneration('切换会话')
    cancelHistoryLoad()
    conversationSeq += 1
    const id = `conv-new-${conversationSeq}`
    const next: WorkspaceConversation = {
      id,
      title: title?.trim() || `新会话 ${conversationSeq}`,
      group: '今天',
      updatedAt: now(),
    }
    conversations.value = [next, ...conversations.value]
    messagesByConversation[id] = []
    archiveByConversation[id] = []
    hasMoreByConversation[id] = false
    activeConversationId.value = id
    following.value = true
    log('info', `新建会话：${next.title}`)
    return id
  }

  function switchConversation(id: string): void {
    if (id === activeConversationId.value) return
    if (!conversations.value.some((item) => item.id === id)) return
    cancelActiveGeneration('切换会话')
    cancelHistoryLoad()
    activeConversationId.value = id
    following.value = true
    log('info', `切换会话：${conversationTitle(id)}`)
  }

  function renameConversation(id: string, title: string): boolean {
    const next = title.trim()
    if (!next) return false
    const target = conversations.value.find((item) => item.id === id)
    if (!target) return false
    target.title = next
    target.updatedAt = now()
    log('success', `重命名会话：${next}`)
    return true
  }

  function deleteConversation(id: string): boolean {
    const index = conversations.value.findIndex((item) => item.id === id)
    if (index < 0) return false
    const wasActive = activeConversationId.value === id
    if (wasActive) {
      cancelActiveGeneration('删除会话')
      cancelHistoryLoad()
    }
    const [removed] = conversations.value.splice(index, 1)
    for (const message of messagesByConversation[id] ?? []) {
      delete metaByMessage[message.id]
      delete feedbackByMessage[message.id]
    }
    delete messagesByConversation[id]
    delete archiveByConversation[id]
    delete hasMoreByConversation[id]
    if (wasActive) {
      const next = conversations.value[Math.min(index, conversations.value.length - 1)]
      activeConversationId.value = next ? next.id : null
      following.value = true
    }
    log('warning', `删除会话：${removed?.title ?? id}`)
    return true
  }

  function clearConversation(id?: string): void {
    const conversationId = id ?? activeConversationId.value
    if (!conversationId) return
    if (conversationId === activeConversationId.value) {
      cancelActiveGeneration('清空会话')
      cancelHistoryLoad()
    }
    for (const message of messagesByConversation[conversationId] ?? []) {
      delete metaByMessage[message.id]
      delete feedbackByMessage[message.id]
    }
    messagesByConversation[conversationId] = []
    archiveByConversation[conversationId] = []
    hasMoreByConversation[conversationId] = false
    log('info', '已清空会话')
  }

  function setComposerText(text: string): void {
    composerText.value = text
  }

  function addAttachment(kind: SampleAttachmentKind): FitAiAttachment | null {
    if (disposed || generating.value || activeConversationId.value === null) return null
    attachmentSeq += 1
    const attachment = createSampleAttachment(kind, attachmentSeq)
    composerAttachments.value = [...composerAttachments.value, attachment]
    stats.attachments += 1
    log('info', `添加附件：${attachment.name}`)
    scheduleAttachmentUpload(attachment.id)
    return attachment
  }

  function removeAttachment(id: string): void {
    if (generating.value) return
    clearUploadTimersFor(id)
    const target = composerAttachments.value.find((item) => item.id === id)
    if (!target) return
    composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id)
    log('info', `移除附件：${target.name}`)
  }

  function sendMessage(text?: string): boolean {
    const conversationId = activeConversationId.value
    if (disposed || !conversationId || generating.value) return false
    const content = (text ?? composerText.value).trim()
    if (!content || hasPendingAttachments.value || hasFailedAttachments.value) return false
    let list = messagesByConversation[conversationId]
    if (!list) {
      list = []
      messagesByConversation[conversationId] = list
    }
    const userMessage: FitAiMessage = {
      id: nextMessageId('u'),
      role: 'user',
      content,
      status: 'completed',
      createdAt: now(),
    }
    const assistantMessage: FitAiMessage = {
      id: nextMessageId('a'),
      role: 'assistant',
      content: '',
      status: 'pending',
      createdAt: now(),
    }
    const attachments = composerAttachments.value.map((item) => ({ ...item }))
    composerText.value = ''
    composerAttachments.value = []
    clearAllUploadTimers()
    list.push(userMessage, assistantMessage)
    metaByMessage[assistantMessage.id] = { ...createEmptyMeta(), userAttachments: attachments }
    feedbackByMessage[assistantMessage.id] = null
    touchConversation(conversationId)
    log('info', `发送消息：${truncateText(content, 18)}`)
    startGeneration(conversationId, assistantMessage.id, content)
    return true
  }

  function stopGeneration(): void {
    cancelActiveGeneration('用户停止')
  }

  function regenerateMessage(messageId?: string): boolean {
    const conversationId = activeConversationId.value
    if (disposed || !conversationId || generating.value) return false
    const list = messagesByConversation[conversationId] ?? []
    let index = -1
    if (messageId !== undefined) {
      index = list.findIndex((item) => item.id === messageId)
    } else {
      for (let cursor = list.length - 1; cursor >= 0; cursor -= 1) {
        if (list[cursor]?.role === 'assistant') {
          index = cursor
          break
        }
      }
    }
    const target = index >= 0 ? list[index] : undefined
    if (!target || target.role !== 'assistant') return false
    let promptText = ''
    for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
      const item = list[cursor]
      if (item && item.role === 'user') {
        promptText = item.content
        break
      }
    }
    if (!promptText) return false
    target.content = ''
    target.status = 'pending'
    if (!metaByMessage[target.id]) metaByMessage[target.id] = createEmptyMeta()
    feedbackByMessage[target.id] = null
    touchConversation(conversationId)
    log('info', '重新生成回答')
    startGeneration(conversationId, target.id, promptText)
    return true
  }

  function loadHistory(): void {
    const conversationId = activeConversationId.value
    if (disposed || !conversationId || loadingHistory.value) return
    if (!hasMoreByConversation[conversationId]) return
    historyError.value = false
    loadingHistory.value = true
    const token = ++historyToken
    if (historyTimer !== undefined) clearTimeout(historyTimer)
    historyTimer = setTimeout(() => {
      historyTimer = undefined
      if (disposed || token !== historyToken) return
      if (conversationId !== activeConversationId.value) {
        loadingHistory.value = false
        return
      }
      if (simulation.failNextHistory) {
        simulation.failNextHistory = false
        loadingHistory.value = false
        historyError.value = true
        log('danger', '历史消息加载失败（模拟）')
        return
      }
      const archive = archiveByConversation[conversationId] ?? []
      const page = archive.slice(Math.max(0, archive.length - HISTORY_PAGE_SIZE))
      const rest = archive.slice(0, Math.max(0, archive.length - page.length))
      archiveByConversation[conversationId] = rest
      const current = messagesByConversation[conversationId] ?? []
      messagesByConversation[conversationId] = [...page, ...current]
      hasMoreByConversation[conversationId] = rest.length > 0
      loadingHistory.value = false
      stats.historyLoads += 1
      log('success', `已加载 ${page.length} 条历史消息`)
    }, historyDelayMs)
  }

  function setFeedback(messageId: string, value: FitAiFeedback | null): void {
    feedbackByMessage[messageId] = value
    if (value === 'up') log('info', '反馈：赞')
    else if (value === 'down') log('info', '反馈：踩')
    else log('info', '已取消反馈')
  }

  function recordCopy(payload: { text: string; ok: boolean }): void {
    lastCopy.value = payload.ok ? 'success' : 'failed'
    log(payload.ok ? 'success' : 'danger', payload.ok ? '复制回答内容成功' : '复制回答内容失败')
  }

  function recordSource(source: FitAiSource): void {
    lastSourceTitle.value = source.title
    log('info', `点击来源：${source.title}`)
  }

  function handleAction(item: FitAiActionItem): boolean {
    log('info', `执行操作：${item.label}`)
    if (item.id === 'regenerate') return regenerateMessage()
    return false
  }

  function applyPrompt(prompt: FitAiPrompt): void {
    if (prompt.disabled) return
    composerText.value = prompt.content
    log('info', `已填入提示词：${prompt.label}`)
  }

  function applySuggestion(item: FitAiSuggestionItem): void {
    if (item.disabled) return
    composerText.value = item.label
    log('info', `已填入后续问题：${item.label}`)
  }

  function setFollowing(value: boolean): void {
    following.value = value
  }

  function setChunkDelay(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return
    simulation.chunkDelayMs = ms
    log('info', `分片间隔：${ms} ms`)
  }

  function setSimulationFlag(key: SimulationFlag, value: boolean): void {
    simulation[key] = value
    log('info', `模拟开关 ${SIMULATION_LABELS[key]}：${value ? '开启' : '关闭'}`)
  }

  function clearLog(): void {
    activityLog.value = []
  }

  function dispose(): void {
    if (disposed) return
    disposed = true
    cancelActiveGeneration('应用卸载')
    cancelHistoryLoad()
    clearAllUploadTimers()
    service.dispose()
  }

  return reactive({
    conversations,
    activeConversationId,
    activeConversation,
    activeMessages,
    activeAssistantMessage,
    activeMeta,
    activeFeedback,
    activeHasMore,
    loadingHistory,
    historyError,
    following,
    generating,
    composerText,
    composerAttachments,
    simulation,
    activityLog,
    stats,
    lastSourceTitle,
    lastCopy,
    copyStatusText,
    lastSourceText,
    senderDisabled,
    senderPlaceholder,
    composerHint,
    createConversation,
    switchConversation,
    renameConversation,
    deleteConversation,
    clearConversation,
    setComposerText,
    addAttachment,
    removeAttachment,
    sendMessage,
    stopGeneration,
    regenerateMessage,
    loadHistory,
    setFeedback,
    recordCopy,
    recordSource,
    handleAction,
    applyPrompt,
    applySuggestion,
    setFollowing,
    setChunkDelay,
    setSimulationFlag,
    clearLog,
    dispose,
  })
}

/** 应用单例 store。 */
export const workspaceStore = createWorkspaceStore()
