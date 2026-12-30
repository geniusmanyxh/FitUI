import type { FitAiSource } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai/suggestion'
import type { FitAiThinkingStatus, FitAiThinkingStep } from '@geniusmanyxh/fit-ai/thinking'
import type { FitAiToolCallStatus } from '@geniusmanyxh/fit-ai/tool-call'

/** 乱序模式下正常流中插入的迟到分片文本（旧序号，应被丢弃）。 */
export const LATE_STREAM_CHUNK = '【迟到分片】'
/** 乱序模式下停止/切换会话后仍到达的迟到分片文本（应被丢弃）。 */
export const LATE_ABORT_CHUNK = '【切换后迟到分片】'
/** 模拟失败时的错误文案。 */
export const FAIL_MESSAGE = '模拟回答生成失败，请重试。'
/** 模拟失败时的工具调用错误文案。 */
export const FAIL_TOOL_ERROR = '本地知识库检索超时（模拟）'

/** 模拟工具调用信息。 */
export interface MockToolCallInfo {
  name: string
  title: string
  arguments: string
  result?: string
  status: FitAiToolCallStatus
  error?: string
}

/** 一次模拟回答的计划（由应用层按提示词与附件确定性构造）。 */
export interface MockAnswerPlan {
  chunks: string[]
  sources: FitAiSource[]
  suggestions: FitAiSuggestionItem[]
  toolCall: { name: string; title: string; arguments: string; result: string }
  thinking: { content: string; steps: Array<{ id: string; label: string }> }
}

/** 模拟流事件。 */
export type MockStreamEvent =
  | {
      type: 'thinking'
      status: FitAiThinkingStatus
      content: string
      steps: FitAiThinkingStep[]
      duration?: number
    }
  | { type: 'tool'; tool: MockToolCallInfo }
  | { type: 'chunk'; seq: number; text: string; late?: boolean }
  | { type: 'done'; sources: FitAiSource[]; suggestions: FitAiSuggestionItem[] }
  | { type: 'error'; message: string; toolError: string }
  | { type: 'aborted' }

/** 一次模拟流请求。 */
export interface MockStreamRequest {
  signal: AbortSignal
  plan: MockAnswerPlan
  delayMs: number
  fail: boolean
  outOfOrder: boolean
  onEvent: (event: MockStreamEvent) => void
}

/** 本地模拟流服务契约（不发起任何网络请求）。 */
export interface MockStreamService {
  run(request: MockStreamRequest): Promise<void>
  dispose(): void
}

/** 模拟流服务选项。 */
export interface MockStreamServiceOptions {
  /** 停止/切换会话后迟到分片的投递延迟（毫秒，默认 60）。 */
  lateChunkDelayMs?: number
}

/**
 * 创建本地模拟流服务：按确定性的时间线产出思考进度、工具调用与分片；
 * 支持失败、停止（AbortSignal）与乱序/迟到分片；全部计时器可随请求或 dispose 清理。
 */
export function createMockStreamService(options: MockStreamServiceOptions = {}): MockStreamService {
  const lateChunkDelayMs = Math.max(0, options.lateChunkDelayMs ?? 60)
  let disposed = false
  const active = new Set<{ cancel: () => void }>()

  function run(request: MockStreamRequest): Promise<void> {
    return new Promise((resolve) => {
      const { signal, plan, delayMs, fail, outOfOrder, onEvent } = request
      const stepDelay = Number.isFinite(delayMs) && delayMs >= 1 ? Math.floor(delayMs) : 1
      const timers = new Set<ReturnType<typeof setTimeout>>()
      let settled = false
      let aborted = false
      let lastSeq = -1

      const clearTimers = (): void => {
        for (const timer of timers) clearTimeout(timer)
        timers.clear()
      }
      const settle = (): void => {
        if (settled) return
        settled = true
        clearTimers()
        signal.removeEventListener('abort', onAbort)
        active.delete(entry)
        resolve()
      }
      const entry = { cancel: settle }

      const emit = (event: MockStreamEvent): void => {
        if (disposed || settled) return
        onEvent(event)
      }
      const schedule = (ms: number, fn: () => void, keepOnAbort = false): void => {
        if (disposed || settled) return
        if (aborted && !keepOnAbort) return
        const timer = setTimeout(
          () => {
            timers.delete(timer)
            if (disposed || settled) return
            if (aborted && !keepOnAbort) return
            fn()
          },
          Math.max(0, ms),
        )
        timers.add(timer)
      }
      function onAbort(): void {
        if (settled || aborted) return
        aborted = true
        clearTimers()
        emit({ type: 'aborted' })
        if (outOfOrder) {
          schedule(
            lateChunkDelayMs,
            () => {
              emit({ type: 'chunk', seq: lastSeq + 1, text: LATE_ABORT_CHUNK, late: true })
              settle()
            },
            true,
          )
        } else {
          settle()
        }
      }

      active.add(entry)
      if (disposed) {
        settle()
        return
      }
      if (signal.aborted) {
        onAbort()
        return
      }
      signal.addEventListener('abort', onAbort, { once: true })

      const steps = plan.thinking.steps
      const withStatuses = (statuses: FitAiThinkingStatus[]): FitAiThinkingStep[] =>
        steps.map((step, index) => ({
          id: step.id,
          label: step.label,
          status: statuses[index] ?? 'pending',
        }))

      schedule(0, () => {
        emit({
          type: 'thinking',
          status: 'running',
          content: plan.thinking.content,
          steps: withStatuses(['running']),
        })
      })

      const chunks = fail ? plan.chunks.slice(0, 2) : plan.chunks
      chunks.forEach((text, index) => {
        schedule((index + 1) * stepDelay, () => {
          if (index === 0) {
            emit({
              type: 'thinking',
              status: 'running',
              content: plan.thinking.content,
              steps: withStatuses(['done', 'running']),
            })
            emit({ type: 'tool', tool: { ...plan.toolCall, status: 'running' } })
          } else if (index === 1) {
            emit({ type: 'tool', tool: { ...plan.toolCall, status: 'success' } })
            emit({
              type: 'thinking',
              status: 'running',
              content: plan.thinking.content,
              steps: withStatuses(['done', 'done', 'running']),
            })
            if (outOfOrder) {
              schedule(Math.max(10, Math.floor(stepDelay / 2)), () => {
                emit({ type: 'chunk', seq: 0, text: LATE_STREAM_CHUNK, late: true })
              })
            }
          }
          lastSeq = index
          emit({ type: 'chunk', seq: index, text })
        })
      })

      if (fail) {
        schedule((chunks.length + 1) * stepDelay, () => {
          emit({
            type: 'tool',
            tool: { ...plan.toolCall, status: 'error', error: FAIL_TOOL_ERROR },
          })
          emit({
            type: 'thinking',
            status: 'error',
            content: FAIL_MESSAGE,
            steps: withStatuses(steps.map(() => 'error')),
          })
          emit({ type: 'error', message: FAIL_MESSAGE, toolError: FAIL_TOOL_ERROR })
          settle()
        })
      } else {
        schedule((chunks.length + 1) * stepDelay, () => {
          emit({
            type: 'thinking',
            status: 'done',
            content: plan.thinking.content,
            steps: withStatuses(steps.map(() => 'done')),
            duration: (chunks.length + 2) * stepDelay + 360,
          })
          emit({ type: 'done', sources: plan.sources, suggestions: plan.suggestions })
          settle()
        })
      }
    })
  }

  function dispose(): void {
    disposed = true
    for (const entry of active) entry.cancel()
    active.clear()
  }

  return { run, dispose }
}
