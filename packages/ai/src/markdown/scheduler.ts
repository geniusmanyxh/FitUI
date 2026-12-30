// 帧批处理调度（纯逻辑，可注入调度器与时钟，便于确定性测试与清理）。
// 语义：
// - 帧窗口外的首个更新立即提交（低延迟 + 保持同步消费语义）；
// - 同一任务内（任务标记宏任务未触发，如 await nextTick 循环 / 同步批量更新）后续更新立即提交，
//   由 Vue 当前 flush 同步完成渲染，不破坏既有基准与同步断言；
// - 同一帧窗口内（距上次提交 < 16ms）跨任务到达的连续流式更新合并为帧末
//   （requestAnimationFrame）一次提交；仅在存在待合并更新时才调度帧回调，避免悬挂计时器；
// - dispose 取消挂起的帧与任务回调，卸载后不再写入。

export interface FrameScheduler {
  /** 请求下一帧回调，返回取消函数。 */
  requestFrame(callback: () => void): () => void
  /** 请求一个任务边界宏任务，返回取消函数。 */
  scheduleTask(callback: () => void): () => void
}

export interface FrameBatcherOptions {
  scheduler?: FrameScheduler
  /** 单调时钟（默认 Date.now；测试可注入）。 */
  now?: () => number
  /** 帧窗口时长（毫秒，默认 16）。 */
  frameMs?: number
}

export interface FrameBatcher {
  push(value: string): void
  dispose(): void
}

const FALLBACK_FRAME_MS = 16
const DEFAULT_FRAME_WINDOW_MS = 16

/** 默认调度器：优先 requestAnimationFrame（不可用时回退 setTimeout(16)）；任务边界用 setTimeout(0)。 */
export function createDefaultScheduler(): FrameScheduler {
  return {
    requestFrame(callback) {
      if (typeof requestAnimationFrame === 'function') {
        const id = requestAnimationFrame(() => callback())
        return () => cancelAnimationFrame(id)
      }
      const id = setTimeout(callback, FALLBACK_FRAME_MS)
      return () => clearTimeout(id)
    },
    scheduleTask(callback) {
      const id = setTimeout(callback, 0)
      return () => clearTimeout(id)
    },
  }
}

export function createFrameBatcher(
  apply: (value: string) => void,
  options: FrameBatcherOptions = {},
): FrameBatcher {
  const scheduler = options.scheduler ?? createDefaultScheduler()
  const now = options.now ?? (() => Date.now())
  const frameMs = options.frameMs ?? DEFAULT_FRAME_WINDOW_MS
  let disposed = false
  let lastApplyAt: number | null = null
  let cancelFrame: (() => void) | null = null
  let taskActive = false
  let cancelTask: (() => void) | null = null
  let pending: string | null = null

  function touchTask(): void {
    if (taskActive) return
    taskActive = true
    cancelTask = scheduler.scheduleTask(() => {
      cancelTask = null
      taskActive = false
    })
  }

  function flushFrame(): void {
    cancelFrame = null
    if (disposed || pending === null) return
    const value = pending
    pending = null
    lastApplyAt = now()
    apply(value)
  }

  function push(value: string): void {
    if (disposed) return
    const sameTask = taskActive
    touchTask()
    const time = now()
    const inFrame = lastApplyAt !== null && time - lastApplyAt < frameMs
    if (sameTask || !inFrame) {
      pending = null
      if (cancelFrame !== null) {
        cancelFrame()
        cancelFrame = null
      }
      lastApplyAt = time
      apply(value)
      return
    }
    pending = value
    if (cancelFrame === null) cancelFrame = scheduler.requestFrame(flushFrame)
  }

  function dispose(): void {
    disposed = true
    pending = null
    lastApplyAt = null
    taskActive = false
    cancelFrame?.()
    cancelFrame = null
    cancelTask?.()
    cancelTask = null
  }

  return { push, dispose }
}
