// A09 AI 工作台参考应用：响应式工作台 store 单测（会话管理 / 流式状态机 / 停止 /
// 失败重试 / 乱序与迟到分片丢弃 / 会话切换隔离 / 历史加载 / 附件状态机 / 清理）。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LATE_ABORT_CHUNK, LATE_STREAM_CHUNK, type MockStreamService } from '../api/mock-stream'
import { buildAnswerPlan } from '../data/answers'
import { SEED_PROMPTS } from '../data/seed'
import { createWorkspaceStore, type WorkspaceStoreOptions } from '../store'

function createStore(patch: Partial<WorkspaceStoreOptions> = {}) {
  return createWorkspaceStore({
    now: () => 1000,
    historyDelayMs: 300,
    uploadPendingMs: 60,
    uploadStepMs: 240,
    ...patch,
  })
}

function streamDuration(prompt: string, delayMs: number): number {
  const chunks = buildAnswerPlan(prompt).chunks.length
  return (chunks + 1) * delayMs + 20
}

function logs(store: ReturnType<typeof createStore>): string[] {
  return store.activityLog.map((entry) => entry.text)
}

afterEach(() => {
  vi.useRealTimers()
})

describe('store：种子与派生状态', () => {
  it('默认激活规划会话：4 条消息、已完成助手回答带思考/工具/来源/后续问题', () => {
    const store = createStore()
    expect(store.conversations.map((item) => item.id)).toEqual([
      'conv-planning',
      'conv-release',
      'conv-notes',
    ])
    expect(store.activeConversationId).toBe('conv-planning')
    expect(store.activeConversation?.title).toBe('产品规划讨论')
    expect(store.activeMessages).toHaveLength(4)
    expect(store.activeAssistantMessage?.id).toBe('plan-a2')
    expect(store.activeMeta?.thinkingStatus).toBe('done')
    expect(store.activeMeta?.toolCall?.status).toBe('success')
    expect(store.activeMeta?.sources.length).toBeGreaterThanOrEqual(2)
    expect(store.activeMeta?.suggestions.length).toBeGreaterThanOrEqual(2)
    expect(store.activeHasMore).toBe(false)
    expect(store.activeFeedback).toBeNull()
    expect(store.generating).toBe(false)
    expect(store.senderDisabled).toBe(false)
    expect(store.composerHint).toContain('Enter 发送')
    expect(store.stats).toEqual({
      generations: 0,
      completed: 0,
      cancelled: 0,
      errors: 0,
      lateChunks: 0,
      historyLoads: 0,
      attachments: 0,
    })
    expect(store.copyStatusText).toBe('未复制')
    expect(store.lastSourceText).toBe('')
    store.dispose()
  })

  it('切换到长会话显示最新一页且 hasMore 为 true；切到空会话无助手消息与元信息', () => {
    const store = createStore()
    store.switchConversation('conv-release')
    expect(store.activeMessages).toHaveLength(8)
    expect(store.activeHasMore).toBe(true)
    expect(store.activeAssistantMessage?.id).toBe('hist-24')
    expect(store.activeMeta?.sources.length).toBeGreaterThan(0)

    store.switchConversation('conv-notes')
    expect(store.activeMessages).toEqual([])
    expect(store.activeAssistantMessage).toBeNull()
    expect(store.activeMeta).toBeNull()
    expect(store.activeHasMore).toBe(false)
    store.dispose()
  })
})

describe('store：会话管理（新建 / 切换 / 重命名 / 删除 / 清空）', () => {
  it('新建会话：生成唯一 id 与标题、置顶插入并激活，记录日志', () => {
    const store = createStore()
    const first = store.createConversation()
    expect(first).toBe('conv-new-1')
    expect(store.activeConversationId).toBe('conv-new-1')
    expect(store.activeConversation).toMatchObject({
      id: 'conv-new-1',
      title: '新会话 1',
      group: '今天',
      updatedAt: 1000,
    })
    expect(store.conversations).toHaveLength(4)
    expect(store.activeMessages).toEqual([])
    expect(store.activeHasMore).toBe(false)
    expect(store.activeMeta).toBeNull()
    expect(logs(store)[0]).toContain('新建会话：新会话 1')

    const second = store.createConversation('自定义标题')
    expect(second).toBe('conv-new-2')
    expect(store.activeConversation?.title).toBe('自定义标题')
    expect(store.conversations).toHaveLength(5)
    store.dispose()
  })

  it('切换会话：更新激活项并重置跟随/历史状态；同 id 与未知 id 不产生变更', () => {
    const store = createStore()
    store.setFollowing(false)
    const logCount = store.activityLog.length
    store.switchConversation('conv-planning')
    expect(store.activityLog.length).toBe(logCount)

    store.switchConversation('unknown')
    expect(store.activeConversationId).toBe('conv-planning')

    store.switchConversation('conv-release')
    expect(store.activeConversationId).toBe('conv-release')
    expect(store.following).toBe(true)
    expect(logs(store)[0]).toContain('切换会话：发布检查清单')
    store.dispose()
  })

  it('重命名会话：去除首尾空白，拒绝空标题与未知会话', () => {
    const store = createStore()
    expect(store.renameConversation('conv-notes', '  组件命名规范  ')).toBe(true)
    expect(store.conversations.find((item) => item.id === 'conv-notes')?.title).toBe('组件命名规范')
    expect(store.renameConversation('conv-notes', '   ')).toBe(false)
    expect(store.renameConversation('conv-notes', '')).toBe(false)
    expect(store.renameConversation('unknown', '新标题')).toBe(false)
    expect(store.conversations.find((item) => item.id === 'conv-notes')?.title).toBe('组件命名规范')
    expect(logs(store)[0]).toContain('重命名会话：组件命名规范')
    store.dispose()
  })

  it('删除会话：删除非当前项不影响激活；删除当前项自动选择相邻会话；删空后进入禁用态', () => {
    const store = createStore()
    expect(store.deleteConversation('conv-notes')).toBe(true)
    expect(store.conversations.map((item) => item.id)).toEqual(['conv-planning', 'conv-release'])
    expect(store.activeConversationId).toBe('conv-planning')
    expect(store.deleteConversation('unknown')).toBe(false)

    expect(store.deleteConversation('conv-planning')).toBe(true)
    expect(store.activeConversationId).toBe('conv-release')
    expect(store.activeMessages).toHaveLength(8)

    expect(store.deleteConversation('conv-release')).toBe(true)
    expect(store.conversations).toEqual([])
    expect(store.activeConversationId).toBeNull()
    expect(store.activeConversation).toBeNull()
    expect(store.activeMessages).toEqual([])
    expect(store.activeAssistantMessage).toBeNull()
    expect(store.senderDisabled).toBe(true)
    expect(store.senderPlaceholder).toBe('请先新建会话')
    expect(store.sendMessage('你好')).toBe(false)
    expect(store.addAttachment('image')).toBeNull()
    expect(logs(store).some((text) => text.includes('删除会话：产品规划讨论'))).toBe(true)
    store.dispose()
  })

  it('清空会话：清空消息与历史归档并重置 hasMore，记录日志', () => {
    const store = createStore()
    store.switchConversation('conv-release')
    store.clearConversation()
    expect(store.activeMessages).toEqual([])
    expect(store.activeHasMore).toBe(false)
    expect(store.activeAssistantMessage).toBeNull()
    expect(store.activeMeta).toBeNull()
    expect(logs(store)[0]).toBe('已清空会话')
    // 清空后加载历史为空操作
    store.loadHistory()
    expect(store.loadingHistory).toBe(false)
    store.dispose()
  })
})

describe('store：发送消息与流式状态机', () => {
  it('发送消息：追加用户与助手占位气泡、清空输入区、进入生成态', () => {
    vi.useFakeTimers()
    const store = createStore()
    store.setComposerText('  你好，AI 工作台  ')
    expect(store.sendMessage()).toBe(true)
    expect(store.composerText).toBe('')
    expect(store.activeMessages).toHaveLength(6)
    const user = store.activeMessages[4]
    const assistant = store.activeMessages[5]
    expect(user).toMatchObject({ role: 'user', content: '你好，AI 工作台', status: 'completed' })
    expect(assistant).toMatchObject({ role: 'assistant', content: '', status: 'pending' })
    expect(store.activeAssistantMessage?.id).toBe(assistant?.id)
    expect(store.generating).toBe(true)
    expect(store.stats.generations).toBe(1)
    expect(logs(store).some((text) => text.startsWith('发送消息：'))).toBe(true)
    store.dispose()
  })

  it('拒绝空消息 / 生成中重复发送 / 无会话发送', () => {
    vi.useFakeTimers()
    const store = createStore()
    expect(store.sendMessage('')).toBe(false)
    expect(store.sendMessage('   ')).toBe(false)
    expect(store.sendMessage('第一条')).toBe(true)
    expect(store.sendMessage('生成中不应发送')).toBe(false)
    expect(store.activeMessages).toHaveLength(6)
    store.dispose()
  })

  it('流式生命周期：pending → streaming → completed，逐段追加并写入来源/后续问题/思考/工具结果', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const prompt = '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。'
    const plan = buildAnswerPlan(prompt)
    store.sendMessage(prompt)
    const assistantId = store.activeAssistantMessage?.id ?? ''
    const messageOf = () => store.activeMessages.find((item) => item.id === assistantId)
    expect(messageOf()?.status).toBe('pending')

    // t=0：思考进度进入运行中，助手状态转为 streaming
    await vi.advanceTimersByTimeAsync(0)
    expect(messageOf()?.status).toBe('streaming')
    expect(store.activeMeta?.thinkingStatus).toBe('running')
    expect(store.activeMeta?.thinkingSteps.map((step) => step.status)).toEqual([
      'running',
      'pending',
      'pending',
    ])

    // 首个分片：内容追加 + 工具调用运行中
    await vi.advanceTimersByTimeAsync(80)
    expect(messageOf()?.content).toBe(plan.chunks[0])
    expect(store.activeMeta?.toolCall?.status).toBe('running')

    // 第二个分片：工具调用成功
    await vi.advanceTimersByTimeAsync(80)
    expect(messageOf()?.content).toBe(plan.chunks.slice(0, 2).join(''))
    expect(store.activeMeta?.toolCall?.status).toBe('success')
    expect(store.activeMeta?.toolCall?.result).toContain('本地资料')

    // 完成
    await vi.advanceTimersByTimeAsync(streamDuration(prompt, 80))
    expect(messageOf()?.status).toBe('completed')
    expect(messageOf()?.content).toBe(plan.chunks.join(''))
    expect(messageOf()?.content).toContain('## ')
    expect(messageOf()?.content).toContain('```ts')
    expect(store.generating).toBe(false)
    expect(store.activeMeta?.thinkingStatus).toBe('done')
    expect(store.activeMeta?.thinkingDuration).toBeGreaterThan(0)
    expect(store.activeMeta?.thinkingSteps.every((step) => step.status === 'done')).toBe(true)
    expect(store.activeMeta?.sources.length).toBeGreaterThan(0)
    expect(store.activeMeta?.suggestions.length).toBeGreaterThan(0)
    expect(store.stats.completed).toBe(1)
    expect(logs(store).some((text) => text === '回答生成完成')).toBe(true)
    store.dispose()
  })

  it('携带附件发送：附件随用户消息进入助手元信息并清空输入区附件', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const image = store.addAttachment('image')
    const file = store.addAttachment('file')
    expect(image?.id).toBe('att-image-1')
    expect(file?.id).toBe('att-file-2')
    await vi.advanceTimersByTimeAsync(60 + 240)
    expect(store.composerAttachments.every((item) => item.status === 'done')).toBe(true)
    store.setComposerText('结合附件回答')
    expect(store.sendMessage()).toBe(true)
    expect(store.composerAttachments).toEqual([])
    expect(store.activeMeta?.userAttachments.map((item) => item.name)).toEqual([
      'architecture.svg',
      'release-checklist.md',
    ])
    await vi.advanceTimersByTimeAsync(streamDuration('结合附件回答', 80))
    const content = store.activeAssistantMessage?.content ?? ''
    expect(content).toContain('已结合附件')
    expect(content).toContain('architecture.svg')
    expect(content).toContain('release-checklist.md')
    store.dispose()
  })
})

describe('store：停止生成保留已生成内容', () => {
  it('生成中停止：状态 cancelled，保留已生成内容且后续不再追加', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100 } })
    const prompt = '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。'
    const plan = buildAnswerPlan(prompt)
    store.sendMessage(prompt)
    const assistantId = store.activeAssistantMessage?.id ?? ''
    const messageOf = () => store.activeMessages.find((item) => item.id === assistantId)
    await vi.advanceTimersByTimeAsync(100)
    expect(messageOf()?.content).toBe(plan.chunks[0])
    expect(messageOf()?.status).toBe('streaming')

    store.stopGeneration()
    expect(messageOf()?.status).toBe('cancelled')
    expect(messageOf()?.content).toBe(plan.chunks[0])
    expect(store.generating).toBe(false)
    expect(store.stats.cancelled).toBe(1)
    expect(store.activeMeta?.toolCall?.status).toBe('error')
    expect(store.activeMeta?.toolCall?.error).toContain('已停止')
    expect(logs(store).some((text) => text.startsWith('已停止生成'))).toBe(true)

    await vi.advanceTimersByTimeAsync(5000)
    expect(messageOf()?.content).toBe(plan.chunks[0])
    expect(messageOf()?.status).toBe('cancelled')

    // 非生成态停止为空操作
    store.stopGeneration()
    expect(store.stats.cancelled).toBe(1)
    store.dispose()
  })

  it('首个分片到达前停止：cancelled 且内容为空', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 200 } })
    store.sendMessage('提前停止')
    store.stopGeneration()
    expect(store.activeAssistantMessage?.status).toBe('cancelled')
    expect(store.activeAssistantMessage?.content).toBe('')
    expect(store.generating).toBe(false)
    await vi.advanceTimersByTimeAsync(2000)
    expect(store.activeAssistantMessage?.content).toBe('')
    store.dispose()
  })
})

describe('store：失败、重试与重新生成', () => {
  it('模拟失败：error 态保留部分内容与失败元信息，重试后成功', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const prompt = '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。'
    const plan = buildAnswerPlan(prompt)
    store.setSimulationFlag('failNext', true)
    expect(store.simulation.failNext).toBe(true)
    store.sendMessage(prompt)
    const assistantId = store.activeAssistantMessage?.id ?? ''
    const messageOf = () => store.activeMessages.find((item) => item.id === assistantId)
    await vi.advanceTimersByTimeAsync(300)
    expect(messageOf()?.status).toBe('error')
    expect(messageOf()?.content).toBe(plan.chunks.slice(0, 2).join(''))
    expect(store.generating).toBe(false)
    expect(store.simulation.failNext).toBe(false)
    expect(store.stats.errors).toBe(1)
    expect(store.activeMeta?.thinkingStatus).toBe('error')
    expect(store.activeMeta?.thinkingContent).toContain('模拟回答生成失败')
    expect(store.activeMeta?.toolCall?.status).toBe('error')
    expect(store.activeMeta?.toolCall?.error).toContain('检索超时')
    expect(logs(store).some((text) => text.startsWith('回答生成失败：'))).toBe(true)

    // 重试：清空内容并重新生成成功
    expect(store.regenerateMessage()).toBe(true)
    expect(messageOf()?.status).toBe('pending')
    expect(messageOf()?.content).toBe('')
    expect(store.generating).toBe(true)
    expect(store.stats.generations).toBe(2)
    await vi.advanceTimersByTimeAsync(streamDuration(prompt, 80))
    expect(messageOf()?.status).toBe('completed')
    expect(messageOf()?.content).toBe(plan.chunks.join(''))
    expect(store.stats.completed).toBe(1)
    expect(store.stats.errors).toBe(1)
    store.dispose()
  })

  it('重新生成指定历史助手消息，并通过自定义操作触发重新生成', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const prompt = 'AI 组件如何做到按需加载样式？'
    store.sendMessage(prompt)
    await vi.advanceTimersByTimeAsync(streamDuration(prompt, 80))
    const assistantId = store.activeAssistantMessage?.id ?? ''
    expect(store.activeFeedback).toBeNull()
    store.setFeedback(assistantId, 'up')
    expect(store.activeFeedback).toBe('up')

    store.setSimulationFlag('failNext', true)
    expect(store.regenerateMessage(assistantId)).toBe(true)
    expect(store.activeFeedback).toBeNull()
    await vi.advanceTimersByTimeAsync(300)
    expect(store.activeAssistantMessage?.status).toBe('error')

    expect(store.handleAction({ id: 'regenerate', label: '重新生成' })).toBe(true)
    expect(logs(store).some((text) => text === '执行操作：重新生成')).toBe(true)
    await vi.advanceTimersByTimeAsync(streamDuration(prompt, 80))
    expect(store.activeAssistantMessage?.status).toBe('completed')
    store.dispose()
  })

  it('重新生成拒绝：生成中 / 未知消息 / 用户消息 / 无助手消息', async () => {
    vi.useFakeTimers()
    const store = createStore()
    expect(store.regenerateMessage('plan-a1')).toBe(true)
    // 生成中不可重复触发
    expect(store.regenerateMessage()).toBe(false)
    expect(store.regenerateMessage('unknown')).toBe(false)
    expect(store.regenerateMessage('plan-u1')).toBe(false)
    await vi.advanceTimersByTimeAsync(
      streamDuration('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。', 80),
    )
    store.switchConversation('conv-notes')
    expect(store.regenerateMessage()).toBe(false)
    store.dispose()
  })
})

describe('store：乱序/迟到分片与会话切换隔离', () => {
  it('乱序分片：旧序号迟到分片被丢弃并计数，不污染回答内容', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100, outOfOrder: true } })
    const prompt = '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。'
    const plan = buildAnswerPlan(prompt)
    store.sendMessage(prompt)
    await vi.advanceTimersByTimeAsync(streamDuration(prompt, 100) + 100)
    expect(store.activeAssistantMessage?.status).toBe('completed')
    expect(store.activeAssistantMessage?.content).toBe(plan.chunks.join(''))
    expect(store.activeAssistantMessage?.content).not.toContain(LATE_STREAM_CHUNK)
    expect(store.stats.lateChunks).toBe(1)
    expect(logs(store).some((text) => text.startsWith('丢弃迟到分片：'))).toBe(true)
    store.dispose()
  })

  it('生成中切换会话：旧请求取消并保留已生成内容，迟到分片不写入当前会话', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100, outOfOrder: true } })
    const prompt = '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。'
    const plan = buildAnswerPlan(prompt)
    store.sendMessage(prompt)
    const oldAssistantId = store.activeAssistantMessage?.id ?? ''
    await vi.advanceTimersByTimeAsync(100)
    expect(store.activeAssistantMessage?.content).toBe(plan.chunks[0])

    store.switchConversation('conv-release')
    expect(store.generating).toBe(false)
    expect(store.stats.cancelled).toBe(1)
    expect(store.activeConversationId).toBe('conv-release')
    expect(store.activeMessages).toHaveLength(8)

    // 等待迟到分片与所有旧计时器：当前会话不受影响
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.activeMessages).toHaveLength(8)
    expect(store.activeMessages.every((item) => !item.content.includes(LATE_ABORT_CHUNK))).toBe(
      true,
    )
    expect(store.stats.lateChunks).toBe(1)
    expect(logs(store).some((text) => text.startsWith('丢弃迟到分片：'))).toBe(true)

    // 切回旧会话：助手消息保持 cancelled 与已生成内容，未收到迟到分片
    store.switchConversation('conv-planning')
    const oldAssistant = store.activeMessages.find((item) => item.id === oldAssistantId)
    expect(oldAssistant?.status).toBe('cancelled')
    expect(oldAssistant?.content).toBe(plan.chunks[0])
    expect(oldAssistant?.content).not.toContain(LATE_ABORT_CHUNK)
    store.dispose()
  })

  it('生成中新建会话：旧请求取消且新会话保持为空', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100, outOfOrder: true } })
    store.sendMessage('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。')
    const oldAssistantId = store.activeAssistantMessage?.id ?? ''
    await vi.advanceTimersByTimeAsync(100)
    const newId = store.createConversation()
    expect(store.activeConversationId).toBe(newId)
    expect(store.activeMessages).toEqual([])
    expect(store.generating).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.activeMessages).toEqual([])
    expect(store.stats.lateChunks).toBe(1)
    store.switchConversation('conv-planning')
    const oldAssistant = store.activeMessages.find((item) => item.id === oldAssistantId)
    expect(oldAssistant?.status).toBe('cancelled')
    expect(oldAssistant?.content).not.toContain(LATE_ABORT_CHUNK)
    store.dispose()
  })

  it('生成中删除当前会话：取消请求并忽略后续分片', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100, outOfOrder: true } })
    store.sendMessage('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。')
    await vi.advanceTimersByTimeAsync(100)
    expect(store.deleteConversation('conv-planning')).toBe(true)
    expect(store.activeConversationId).toBe('conv-release')
    expect(store.generating).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.activeMessages).toHaveLength(8)
    expect(store.stats.cancelled).toBe(1)
    expect(store.stats.lateChunks).toBe(1)
    store.dispose()
  })
})

describe('store：历史消息加载', () => {
  it('向上加载历史：loading 态 → 按页前插 → 直至 hasMore=false，重复触发被忽略', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.switchConversation('conv-release')
    expect(store.activeMessages).toHaveLength(8)

    store.loadHistory()
    expect(store.loadingHistory).toBe(true)
    expect(store.historyError).toBe(false)
    // loading 期间重复调用不重复加载
    store.loadHistory()
    await vi.advanceTimersByTimeAsync(100)
    expect(store.activeMessages).toHaveLength(8)
    await vi.advanceTimersByTimeAsync(200)
    expect(store.loadingHistory).toBe(false)
    expect(store.stats.historyLoads).toBe(1)
    expect(store.activeMessages).toHaveLength(16)
    expect(store.activeMessages[0]?.id).toBe('hist-09')
    expect(store.activeMessages.at(-1)?.id).toBe('hist-24')
    expect(store.activeHasMore).toBe(true)
    expect(logs(store).some((text) => text === '已加载 8 条历史消息')).toBe(true)

    store.loadHistory()
    expect(store.loadingHistory).toBe(true)
    await vi.advanceTimersByTimeAsync(300)
    expect(store.activeMessages).toHaveLength(24)
    expect(store.activeMessages[0]?.id).toBe('hist-01')
    expect(store.activeHasMore).toBe(false)
    expect(store.stats.historyLoads).toBe(2)

    store.loadHistory()
    expect(store.loadingHistory).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(store.activeMessages).toHaveLength(24)
    expect(store.stats.historyLoads).toBe(2)
    store.dispose()
  })

  it('历史加载失败：historyError 置位且消息不变，重试成功后恢复', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.switchConversation('conv-release')
    store.setSimulationFlag('failNextHistory', true)
    store.loadHistory()
    await vi.advanceTimersByTimeAsync(300)
    expect(store.loadingHistory).toBe(false)
    expect(store.historyError).toBe(true)
    expect(store.activeMessages).toHaveLength(8)
    expect(store.stats.historyLoads).toBe(0)
    expect(store.simulation.failNextHistory).toBe(false)
    expect(logs(store).some((text) => text === '历史消息加载失败（模拟）')).toBe(true)

    // 重试：先复位失败态并进入加载
    store.loadHistory()
    expect(store.historyError).toBe(false)
    expect(store.loadingHistory).toBe(true)
    await vi.advanceTimersByTimeAsync(300)
    expect(store.historyError).toBe(false)
    expect(store.activeMessages).toHaveLength(16)
    expect(store.stats.historyLoads).toBe(1)
    store.dispose()
  })

  it('切换 / 清空 / 无会话时取消挂起的历史加载，不污染目标会话', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.switchConversation('conv-release')
    store.loadHistory()
    await vi.advanceTimersByTimeAsync(100)
    store.switchConversation('conv-planning')
    expect(store.loadingHistory).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    store.switchConversation('conv-release')
    expect(store.activeMessages).toHaveLength(8)
    expect(store.activeHasMore).toBe(true)
    expect(store.stats.historyLoads).toBe(0)

    store.loadHistory()
    await vi.advanceTimersByTimeAsync(100)
    store.clearConversation()
    expect(store.loadingHistory).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(store.activeMessages).toEqual([])
    expect(store.stats.historyLoads).toBe(0)

    store.deleteConversation('conv-release')
    store.loadHistory()
    expect(store.loadingHistory).toBe(false)
    store.dispose()
  })
})

describe('store：附件上传状态机', () => {
  it('添加图片/文件：pending → uploading → done，记录统计与日志', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const image = store.addAttachment('image')
    expect(image).toMatchObject({
      id: 'att-image-1',
      name: 'architecture.svg',
      url: '/mock-files/architecture.svg',
      status: 'pending',
    })
    expect(store.composerAttachments).toHaveLength(1)
    expect(store.stats.attachments).toBe(1)
    expect(logs(store).some((text) => text === '添加附件：architecture.svg')).toBe(true)
    await vi.advanceTimersByTimeAsync(60)
    expect(store.composerAttachments[0]?.status).toBe('uploading')
    await vi.advanceTimersByTimeAsync(240)
    expect(store.composerAttachments[0]?.status).toBe('done')
    expect(logs(store).some((text) => text === '附件上传完成：architecture.svg')).toBe(true)

    store.addAttachment('file')
    expect(store.composerAttachments).toHaveLength(2)
    expect(store.composerAttachments[1]).toMatchObject({
      id: 'att-file-2',
      name: 'release-checklist.md',
      status: 'pending',
    })
    await vi.advanceTimersByTimeAsync(300)
    expect(store.composerAttachments[1]?.status).toBe('done')
    store.dispose()
  })

  it('附件上传失败态：failNextAttachment 生效一次并复位，可移除失败附件', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.setSimulationFlag('failNextAttachment', true)
    store.addAttachment('file')
    await vi.advanceTimersByTimeAsync(60)
    expect(store.composerAttachments[0]?.status).toBe('uploading')
    await vi.advanceTimersByTimeAsync(240)
    expect(store.composerAttachments[0]?.status).toBe('error')
    expect(store.simulation.failNextAttachment).toBe(false)
    expect(logs(store).some((text) => text === '附件上传失败：release-checklist.md')).toBe(true)
    expect(store.senderDisabled).toBe(true)
    expect(store.composerHint).toContain('上传失败')
    store.setComposerText('失败附件不应发送')
    expect(store.sendMessage()).toBe(false)

    store.addAttachment('file')
    await vi.advanceTimersByTimeAsync(300)
    expect(store.composerAttachments[1]?.status).toBe('done')

    store.removeAttachment('att-file-1')
    expect(store.composerAttachments.map((item) => item.id)).toEqual(['att-file-2'])
    expect(store.senderDisabled).toBe(false)
    expect(store.composerHint).toContain('Enter 发送')
    expect(logs(store).some((text) => text === '移除附件：release-checklist.md')).toBe(true)
    store.dispose()
  })

  it('上传中移除附件：取消后续状态迁移；上传中禁用发送且不可新增附件', async () => {
    vi.useFakeTimers()
    const store = createStore()
    const image = store.addAttachment('image')
    await vi.advanceTimersByTimeAsync(60)
    expect(store.composerAttachments[0]?.status).toBe('uploading')
    expect(store.senderDisabled).toBe(true)
    expect(store.composerHint).toContain('附件上传中')
    store.setComposerText('附件还没传完')
    expect(store.sendMessage()).toBe(false)

    store.removeAttachment(image?.id ?? '')
    expect(store.composerAttachments).toEqual([])
    expect(store.senderDisabled).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(store.composerAttachments).toEqual([])
    expect(store.stats.attachments).toBe(1)

    // 未知附件移除为空操作
    store.removeAttachment('att-unknown')
    store.dispose()
  })

  it('生成中不可添加附件；无会话不可添加附件', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.sendMessage('生成中')
    expect(store.addAttachment('image')).toBeNull()
    store.stopGeneration()
    store.deleteConversation('conv-planning')
    store.deleteConversation('conv-release')
    store.deleteConversation('conv-notes')
    expect(store.addAttachment('file')).toBeNull()
    store.dispose()
  })
})

describe('store：提示词 / 后续问题 / 反馈 / 复制 / 来源 / 模拟开关', () => {
  it('选择快捷提示词与后续问题填入输入区；禁用提示词被忽略', () => {
    const store = createStore()
    const prompt = SEED_PROMPTS[0]
    if (!prompt) throw new Error('缺少种子提示词')
    store.applyPrompt(prompt)
    expect(store.composerText).toBe(prompt.content)
    expect(logs(store).some((text) => text === `已填入提示词：${prompt.label}`)).toBe(true)

    store.applyPrompt({ id: 'disabled', label: '禁用提示', content: '不会填入', disabled: true })
    expect(store.composerText).toBe(prompt.content)

    store.applySuggestion({ id: 'q1', label: '能否给出完整的最小示例？' })
    expect(store.composerText).toBe('能否给出完整的最小示例？')
    expect(logs(store).some((text) => text === '已填入后续问题：能否给出完整的最小示例？')).toBe(
      true,
    )
    store.dispose()
  })

  it('反馈切换与取消、复制成功/失败、来源点击、模拟开关与清空日志', () => {
    const store = createStore()
    const messageId = 'plan-a2'
    store.setFeedback(messageId, 'up')
    expect(store.activeFeedback).toBe('up')
    expect(logs(store)[0]).toBe('反馈：赞')
    store.setFeedback(messageId, 'down')
    expect(store.activeFeedback).toBe('down')
    expect(logs(store)[0]).toBe('反馈：踩')
    store.setFeedback(messageId, null)
    expect(store.activeFeedback).toBeNull()
    expect(logs(store)[0]).toBe('已取消反馈')

    store.recordCopy({ text: '回答', ok: true })
    expect(store.lastCopy).toBe('success')
    expect(store.copyStatusText).toBe('复制成功')
    expect(logs(store)[0]).toBe('复制回答内容成功')
    store.recordCopy({ text: '回答', ok: false })
    expect(store.lastCopy).toBe('failed')
    expect(store.copyStatusText).toBe('复制失败')
    expect(logs(store)[0]).toBe('复制回答内容失败')

    store.recordSource({ id: 's1', title: '来源标题' })
    expect(store.lastSourceTitle).toBe('来源标题')
    expect(store.lastSourceText).toBe('最近来源：来源标题')
    expect(logs(store)[0]).toBe('点击来源：来源标题')

    store.setChunkDelay(400)
    expect(store.simulation.chunkDelayMs).toBe(400)
    expect(logs(store)[0]).toBe('分片间隔：400 ms')
    store.setChunkDelay(-1)
    store.setChunkDelay(Number.NaN)
    expect(store.simulation.chunkDelayMs).toBe(400)

    store.setSimulationFlag('outOfOrder', true)
    expect(store.simulation.outOfOrder).toBe(true)
    expect(logs(store)[0]).toBe('模拟开关 乱序 / 迟到分片：开启')
    store.setSimulationFlag('outOfOrder', false)
    expect(logs(store)[0]).toBe('模拟开关 乱序 / 迟到分片：关闭')

    expect(store.handleAction({ id: 'noop', label: '未知操作' })).toBe(false)
    expect(logs(store)[0]).toBe('执行操作：未知操作')

    expect(store.activityLog.length).toBeGreaterThan(5)
    store.clearLog()
    expect(store.activityLog).toEqual([])
    store.dispose()
  })
})

describe('store：卸载清理', () => {
  it('dispose 取消进行中的生成、历史加载与附件上传，之后计时器不再修改状态', async () => {
    vi.useFakeTimers()
    const store = createStore({ initialSimulation: { chunkDelayMs: 100, outOfOrder: true } })
    store.sendMessage('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。')
    await vi.advanceTimersByTimeAsync(100)
    const contentBefore = store.activeAssistantMessage?.content
    const logCountBefore = store.activityLog.length
    const statsBefore = { ...store.stats }

    store.dispose()
    expect(store.generating).toBe(false)
    expect(store.activeAssistantMessage?.status).toBe('cancelled')
    expect(vi.getTimerCount()).toBe(0)

    const logAfterDispose = store.activityLog.length
    const statsAfterDispose = { ...store.stats }
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.activeAssistantMessage?.content).toBe(contentBefore)
    expect(store.activityLog.length).toBe(logAfterDispose)
    expect(store.stats).toEqual(statsAfterDispose)
    expect(statsAfterDispose.cancelled).toBe(statsBefore.cancelled + 1)
    expect(logAfterDispose).toBeGreaterThanOrEqual(logCountBefore)
    // 重复 dispose 安全
    store.dispose()
  })

  it('dispose 清理附件上传与历史加载计时器', async () => {
    vi.useFakeTimers()
    const store = createStore()
    store.switchConversation('conv-release')
    store.loadHistory()
    store.addAttachment('image')
    await vi.advanceTimersByTimeAsync(60)
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    store.dispose()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(2000)
    expect(store.activeMessages).toHaveLength(8)
    expect(store.composerAttachments[0]?.status).toBe('uploading')
  })

  it('注入自定义模拟流服务：dispose 调用服务 dispose', async () => {
    vi.useFakeTimers()
    const calls = { run: 0, dispose: 0 }
    const service: MockStreamService = {
      run(request) {
        calls.run += 1
        return new Promise((resolve) => {
          request.signal.addEventListener('abort', () => resolve(), { once: true })
        })
      },
      dispose() {
        calls.dispose += 1
      },
    }
    const store = createStore({ service })
    store.sendMessage('自定义服务')
    expect(calls.run).toBe(1)
    expect(store.generating).toBe(true)
    store.dispose()
    expect(calls.dispose).toBe(1)
    expect(store.generating).toBe(false)
    expect(store.activeAssistantMessage?.status).toBe('cancelled')
  })
})
