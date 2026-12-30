import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDefaultScheduler, createFrameBatcher } from '../scheduler'
import type { FrameScheduler } from '../scheduler'

interface ManualScheduler {
  scheduler: FrameScheduler
  frames: Array<{ cb: () => void; cancelled: boolean }>
  tasks: Array<{ cb: () => void; cancelled: boolean }>
  runTask: () => void
  runFrame: () => void
}

function createManualScheduler(options: { ignoreCancel?: boolean } = {}): ManualScheduler {
  const frames: Array<{ cb: () => void; cancelled: boolean }> = []
  const tasks: Array<{ cb: () => void; cancelled: boolean }> = []
  const scheduler: FrameScheduler = {
    requestFrame(cb) {
      const item = { cb, cancelled: false }
      frames.push(item)
      return () => {
        if (!options.ignoreCancel) item.cancelled = true
      }
    },
    scheduleTask(cb) {
      const item = { cb, cancelled: false }
      tasks.push(item)
      return () => {
        if (!options.ignoreCancel) item.cancelled = true
      }
    },
  }
  return {
    scheduler,
    frames,
    tasks,
    runTask() {
      const item = tasks.shift()
      if (item && !item.cancelled) item.cb()
    },
    runFrame() {
      const item = frames.shift()
      if (item && !item.cancelled) item.cb()
    },
  }
}

function createHarness(options: { ignoreCancel?: boolean } = {}) {
  const manual = createManualScheduler(options)
  let time = 0
  return {
    ...manual,
    now: () => time,
    setTime(value: number) {
      time = value
    },
    advance(ms: number) {
      time += ms
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('createFrameBatcher', () => {
  it('帧窗口外首个更新立即应用；同帧跨任务更新合并为帧末一次应用', () => {
    const h = createHarness()
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    expect(applied).toEqual(['a'])
    // 无待合并更新时不调度帧回调（避免悬挂计时器）
    expect(h.frames).toHaveLength(0)
    h.runTask()
    h.advance(5)
    batcher.push('ab')
    h.runTask()
    h.advance(5)
    batcher.push('abc')
    expect(applied).toEqual(['a'])
    expect(h.frames).toHaveLength(1)
    h.advance(6)
    h.runFrame()
    expect(applied).toEqual(['a', 'abc'])
    // 帧末提交后 16ms 内仍属同一帧窗口；超过窗口后新更新立即应用
    h.runTask()
    h.advance(20)
    batcher.push('b')
    expect(applied).toEqual(['a', 'abc', 'b'])
    expect(h.frames).toHaveLength(0)
  })

  it('同一任务内（任务标记未触发）连续更新立即应用，保持同步观测语义', () => {
    const h = createHarness()
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    batcher.push('ab')
    batcher.push('abc')
    expect(applied).toEqual(['a', 'ab', 'abc'])
    expect(h.tasks).toHaveLength(1)
    expect(h.frames).toHaveLength(0)
  })

  it('同一任务内 pending 之后的更新立即应用并取消挂起帧回调', () => {
    const h = createHarness()
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    h.runTask()
    h.advance(5)
    batcher.push('pending')
    expect(applied).toEqual(['a'])
    expect(h.frames).toHaveLength(1)
    const frame = h.frames[0]
    // 任务标记未触发（同一任务）再次更新：立即应用并取消帧回调
    batcher.push('same-task')
    expect(applied).toEqual(['a', 'same-task'])
    expect(frame?.cancelled).toBe(true)
    h.runFrame()
    expect(applied).toEqual(['a', 'same-task'])
  })

  it('帧回调重复触发不重复应用（pending 已清空）', () => {
    const h = createHarness()
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    h.runTask()
    h.advance(5)
    batcher.push('ab')
    const frame = h.frames[0]
    expect(frame).toBeDefined()
    h.runFrame()
    expect(applied).toEqual(['a', 'ab'])
    frame?.cb()
    expect(applied).toEqual(['a', 'ab'])
  })

  it('dispose 取消挂起的帧与任务回调，之后 push 被忽略', () => {
    const h = createHarness()
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    h.runTask()
    h.advance(5)
    batcher.push('ab')
    const frame = h.frames[0]
    const task = h.tasks[0]
    expect(frame).toBeDefined()
    expect(task).toBeDefined()
    batcher.dispose()
    expect(frame?.cancelled).toBe(true)
    expect(task?.cancelled).toBe(true)
    batcher.push('abc')
    h.runFrame()
    h.runTask()
    expect(applied).toEqual(['a'])
  })

  it('未调度任何回调时 dispose 不报错', () => {
    const h = createHarness()
    const batcher = createFrameBatcher(() => undefined, { scheduler: h.scheduler, now: h.now })
    expect(() => batcher.dispose()).not.toThrow()
  })

  it('dispose 后即使调度器仍调用帧回调也不应用 pending', () => {
    const h = createHarness({ ignoreCancel: true })
    const applied: string[] = []
    const batcher = createFrameBatcher((value) => applied.push(value), {
      scheduler: h.scheduler,
      now: h.now,
    })
    batcher.push('a')
    h.runTask()
    h.advance(5)
    batcher.push('pending')
    batcher.dispose()
    h.runFrame()
    expect(applied).toEqual(['a'])
  })
})

describe('createDefaultScheduler', () => {
  it('rAF 调度/取消与任务宏任务调度/取消', async () => {
    vi.useFakeTimers()
    const scheduler = createDefaultScheduler()
    let frameFired = false
    scheduler.requestFrame(() => {
      frameFired = true
    })
    await vi.advanceTimersByTimeAsync(20)
    expect(frameFired).toBe(true)

    let cancelledFrame = false
    const cancelFrame = scheduler.requestFrame(() => {
      cancelledFrame = true
    })
    cancelFrame()
    await vi.advanceTimersByTimeAsync(20)
    expect(cancelledFrame).toBe(false)

    let taskFired = false
    scheduler.scheduleTask(() => {
      taskFired = true
    })
    await vi.advanceTimersByTimeAsync(1)
    expect(taskFired).toBe(true)

    let cancelledTask = false
    const cancelTask = scheduler.scheduleTask(() => {
      cancelledTask = true
    })
    cancelTask()
    await vi.advanceTimersByTimeAsync(1)
    expect(cancelledTask).toBe(false)
  })

  it('无 requestAnimationFrame 时回退 setTimeout(16) 且可取消', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', undefined)
    const scheduler = createDefaultScheduler()
    let fired = false
    scheduler.requestFrame(() => {
      fired = true
    })
    await vi.advanceTimersByTimeAsync(15)
    expect(fired).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(fired).toBe(true)

    let cancelled = false
    const cancel = scheduler.requestFrame(() => {
      cancelled = true
    })
    cancel()
    await vi.advanceTimersByTimeAsync(20)
    expect(cancelled).toBe(false)
  })
})
