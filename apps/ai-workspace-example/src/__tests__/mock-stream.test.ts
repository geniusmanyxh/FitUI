// A09 AI 工作台参考应用：本地模拟流服务单测（思考进度 / 工具调用 / 顺序分片 / 失败 / 停止 /
// 乱序迟到分片 / 卸载清理）。使用假计时器验证确定性的时间线。
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createMockStreamService,
  LATE_ABORT_CHUNK,
  LATE_STREAM_CHUNK,
  type MockAnswerPlan,
  type MockStreamEvent,
  type MockStreamService,
} from '../api/mock-stream'

function samplePlan(patch: Partial<MockAnswerPlan> = {}): MockAnswerPlan {
  return {
    chunks: ['## 回答', '\n\n- 要点一', '\n- 要点二', '\n\n```ts\nconst a = 1\n```', '\n\n完成。'],
    sources: [{ id: 's1', title: '来源一', url: 'https://fitui.example.com/a' }],
    suggestions: [{ id: 'q1', label: '继续追问？' }],
    toolCall: {
      name: 'search_docs',
      title: '检索本地知识库',
      arguments: '{"scope":"local"}',
      result: '命中 3 条资料',
    },
    thinking: {
      content: '正在分析问题并检索本地知识库…',
      steps: [
        { id: 'analyze', label: '理解问题' },
        { id: 'retrieve', label: '检索本地知识库' },
        { id: 'compose', label: '组织回答' },
      ],
    },
    ...patch,
  }
}

interface CollectOptions {
  delayMs?: number
  fail?: boolean
  outOfOrder?: boolean
  plan?: MockAnswerPlan
}

function collect(service: MockStreamService, options: CollectOptions = {}) {
  const events: MockStreamEvent[] = []
  const controller = new AbortController()
  const promise = service.run({
    signal: controller.signal,
    plan: options.plan ?? samplePlan(),
    delayMs: options.delayMs ?? 50,
    fail: options.fail ?? false,
    outOfOrder: options.outOfOrder ?? false,
    onEvent: (event) => events.push(event),
  })
  return { events, promise, controller }
}

function chunksOf(events: MockStreamEvent[]) {
  return events.filter((event) => event.type === 'chunk')
}

afterEach(() => {
  vi.useRealTimers()
})

describe('mock-stream：正常流式时间线', () => {
  it('思考进度 → 工具调用 → 顺序分片 → 完成事件（含来源与后续问题）', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, { delayMs: 50 })
    expect(events).toEqual([])

    // t=0：初始思考进度（首个步骤运行中）
    await vi.advanceTimersByTimeAsync(0)
    expect(events.map((event) => event.type)).toEqual(['thinking'])
    const initial = events[0]
    expect(initial).toMatchObject({
      type: 'thinking',
      status: 'running',
      content: '正在分析问题并检索本地知识库…',
    })
    if (initial?.type !== 'thinking') throw new Error('缺少初始思考事件')
    expect(initial.steps.map((step) => step.status)).toEqual(['running', 'pending', 'pending'])

    // t=50：首个分片 + 工具调用开始 + 步骤推进
    await vi.advanceTimersByTimeAsync(50)
    expect(chunksOf(events).map((event) => event.type === 'chunk' && event.seq)).toEqual([0])
    const toolRunning = events.find((event) => event.type === 'tool')
    expect(toolRunning).toMatchObject({
      type: 'tool',
      tool: { status: 'running', name: 'search_docs' },
    })
    const afterFirst = events.filter((event) => event.type === 'thinking').at(-1)
    if (afterFirst?.type !== 'thinking') throw new Error('缺少思考进度事件')
    expect(afterFirst.steps.map((step) => step.status)).toEqual(['done', 'running', 'pending'])

    // t=100：工具调用成功 + 第二个分片
    await vi.advanceTimersByTimeAsync(50)
    const toolEvents = events.filter((event) => event.type === 'tool')
    expect(toolEvents.at(-1)).toMatchObject({
      type: 'tool',
      tool: { status: 'success', result: '命中 3 条资料' },
    })
    expect(chunksOf(events).map((event) => event.type === 'chunk' && event.seq)).toEqual([0, 1])

    // t=150..250：剩余分片依次到达
    await vi.advanceTimersByTimeAsync(150)
    expect(chunksOf(events).map((event) => event.type === 'chunk' && event.seq)).toEqual([
      0, 1, 2, 3, 4,
    ])
    const doneEarly = events.find((event) => event.type === 'done')
    expect(doneEarly).toBeUndefined()

    // t=300：思考完成（带确定性用时）+ done（来源与后续问题）
    await vi.advanceTimersByTimeAsync(50)
    await promise
    const done = events.find((event) => event.type === 'done')
    expect(done).toMatchObject({
      type: 'done',
      sources: [{ id: 's1', title: '来源一', url: 'https://fitui.example.com/a' }],
      suggestions: [{ id: 'q1', label: '继续追问？' }],
    })
    const finalThinking = events.filter((event) => event.type === 'thinking').at(-1)
    if (finalThinking?.type !== 'thinking') throw new Error('缺少最终思考事件')
    expect(finalThinking.status).toBe('done')
    expect(finalThinking.steps.every((step) => step.status === 'done')).toBe(true)
    expect(finalThinking.duration).toBe((5 + 2) * 50 + 360)
    const text = chunksOf(events)
      .map((event) => (event.type === 'chunk' ? event.text : ''))
      .join('')
    expect(text).toBe(samplePlan().chunks.join(''))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('delayMs 为 0 或负数时按最小 1ms 调度，不产生负延迟异常', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, {
      delayMs: 0,
      plan: samplePlan({ chunks: ['a', 'b'] }),
    })
    await vi.advanceTimersByTimeAsync(100)
    await promise
    expect(chunksOf(events).map((event) => event.type === 'chunk' && event.text)).toEqual([
      'a',
      'b',
    ])
    expect(events.at(-1)?.type).toBe('done')
  })
})

describe('mock-stream：失败路径', () => {
  it('产出 2 个分片后失败：工具错误 + 思考失败 + error 事件，不再产出 done', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, { delayMs: 50, fail: true })

    await vi.advanceTimersByTimeAsync(100)
    expect(chunksOf(events)).toHaveLength(2)
    expect(events.some((event) => event.type === 'error')).toBe(false)

    await vi.advanceTimersByTimeAsync(50)
    await promise
    expect(chunksOf(events)).toHaveLength(2)
    expect(events.find((event) => event.type === 'done')).toBeUndefined()
    const errorEvent = events.find((event) => event.type === 'error')
    expect(errorEvent).toMatchObject({
      type: 'error',
      message: '模拟回答生成失败，请重试。',
      toolError: '本地知识库检索超时（模拟）',
    })
    const toolError = events.filter((event) => event.type === 'tool').at(-1)
    expect(toolError).toMatchObject({
      type: 'tool',
      tool: { status: 'error', error: '本地知识库检索超时（模拟）' },
    })
    const thinkingError = events.filter((event) => event.type === 'thinking').at(-1)
    if (thinkingError?.type !== 'thinking') throw new Error('缺少思考失败事件')
    expect(thinkingError.status).toBe('error')
    expect(thinkingError.content).toBe('模拟回答生成失败，请重试。')
    expect(thinkingError.steps.every((step) => step.status === 'error')).toBe(true)
    // 失败后不再调度任何计时器
    await vi.advanceTimersByTimeAsync(500)
    expect(events.filter((event) => event.type === 'chunk')).toHaveLength(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('分片少于 2 个时失败：仅产出已有分片后报错', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, {
      delayMs: 20,
      fail: true,
      plan: samplePlan({ chunks: ['唯一分片'] }),
    })
    await vi.advanceTimersByTimeAsync(100)
    await promise
    expect(chunksOf(events).map((event) => event.type === 'chunk' && event.text)).toEqual([
      '唯一分片',
    ])
    expect(events.at(-1)?.type).toBe('error')
  })
})

describe('mock-stream：停止与清理', () => {
  it('abort 立即停止后续分片并 resolve；清理全部计时器', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise, controller } = collect(service, { delayMs: 100 })
    await vi.advanceTimersByTimeAsync(100)
    expect(chunksOf(events)).toHaveLength(1)

    controller.abort()
    await promise
    expect(events.at(-1)?.type).toBe('aborted')
    await vi.advanceTimersByTimeAsync(1000)
    expect(chunksOf(events)).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('signal 已 aborted 时启动即结束，不调度任何计时器', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const controller = new AbortController()
    controller.abort()
    const events: MockStreamEvent[] = []
    await service.run({
      signal: controller.signal,
      plan: samplePlan(),
      delayMs: 50,
      fail: false,
      outOfOrder: false,
      onEvent: (event) => events.push(event),
    })
    expect(events.map((event) => event.type)).toEqual(['aborted'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('乱序模式下 abort 后仍投递一个迟到分片（带 late 标记与独立文案）', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService({ lateChunkDelayMs: 60 })
    const { events, promise, controller } = collect(service, { delayMs: 100, outOfOrder: true })
    await vi.advanceTimersByTimeAsync(100)
    controller.abort()
    expect(events.at(-1)?.type).toBe('aborted')
    // 迟到分片尚未到达
    expect(chunksOf(events)).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(60)
    await promise
    const late = chunksOf(events).at(-1)
    expect(late).toMatchObject({
      type: 'chunk',
      text: LATE_ABORT_CHUNK,
      late: true,
      seq: 1,
    })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('乱序模式下正常流在分片 1 与 2 之间插入旧序号迟到分片', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, { delayMs: 100, outOfOrder: true })
    await vi.advanceTimersByTimeAsync(250)
    // t=100 产出分片 0；t=200 产出分片 1 并调度迟到分片；t=250 到达旧序号迟到分片；t=300 才产出分片 2
    const lateEvents = chunksOf(events).filter(
      (event) => event.type === 'chunk' && event.late === true,
    )
    expect(lateEvents).toHaveLength(1)
    expect(lateEvents[0]).toMatchObject({
      type: 'chunk',
      text: LATE_STREAM_CHUNK,
      seq: 0,
      late: true,
    })
    expect(chunksOf(events).filter((event) => event.type === 'chunk' && !event.late)).toHaveLength(
      2,
    )

    await vi.advanceTimersByTimeAsync(1000)
    await promise
    expect(chunksOf(events).filter((event) => event.type === 'chunk' && !event.late)).toHaveLength(
      5,
    )
    expect(events.at(-1)?.type).toBe('done')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('dispose 取消进行中的请求与待投递迟到分片，之后不再产生事件', async () => {
    vi.useFakeTimers()
    const service = createMockStreamService()
    const { events, promise } = collect(service, { delayMs: 100, outOfOrder: true })
    await vi.advanceTimersByTimeAsync(100)
    const countBefore = events.length
    service.dispose()
    await promise
    await vi.advanceTimersByTimeAsync(1000)
    expect(events.length).toBe(countBefore)
    expect(vi.getTimerCount()).toBe(0)
  })
})
