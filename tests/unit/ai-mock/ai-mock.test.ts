import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockStream } from '../../../apps/playground/src/ai-mock'

// D04 模拟流工具单测：完整产出 / 中途取消 / 预先取消 / 错误注入 / 计时器清理（fake timers）。

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

async function collect(stream: AsyncGenerator<string, void, void>): Promise<string[]> {
  const out: string[] = []
  for await (const chunk of stream) out.push(chunk)
  return out
}

describe('createMockStream：完整产出', () => {
  it('按 interval 逐段产出全部 chunks', async () => {
    const out: string[] = []
    const stream = createMockStream({ chunks: ['你', '好', '！'], interval: 50 })
    const done = (async () => {
      for await (const chunk of stream) out.push(chunk)
    })()
    await vi.advanceTimersByTimeAsync(49)
    expect(out).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(out).toEqual(['你'])
    await vi.advanceTimersByTimeAsync(100)
    await done
    expect(out).toEqual(['你', '好', '！'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('默认 interval=80', async () => {
    const out: string[] = []
    const done = (async () => {
      for await (const chunk of createMockStream({ chunks: ['a'] })) out.push(chunk)
    })()
    await vi.advanceTimersByTimeAsync(79)
    expect(out).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    await done
    expect(out).toEqual(['a'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('空 chunks 立即结束且不创建计时器', async () => {
    await expect(collect(createMockStream({ chunks: [] }))).resolves.toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('createMockStream：取消', () => {
  it('中途 abort：等待被提前打断，干净结束不抛错', async () => {
    const controller = new AbortController()
    const out: string[] = []
    const done = (async () => {
      const stream = createMockStream({
        chunks: ['a', 'b', 'c'],
        interval: 100,
        signal: controller.signal,
      })
      for await (const chunk of stream) out.push(chunk)
    })()
    await vi.advanceTimersByTimeAsync(100)
    expect(out).toEqual(['a'])
    await vi.advanceTimersByTimeAsync(50)
    controller.abort()
    await done
    expect(out).toEqual(['a'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('预先 abort：不产出任何段，立即结束', async () => {
    const controller = new AbortController()
    controller.abort()
    const stream = createMockStream({ chunks: ['a', 'b'], signal: controller.signal })
    await expect(collect(stream)).resolves.toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('abort 优先于 failAt：取消不升级为错误', async () => {
    const controller = new AbortController()
    controller.abort()
    const stream = createMockStream({ chunks: ['a'], failAt: 0, signal: controller.signal })
    await expect(collect(stream)).resolves.toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('createMockStream：错误注入', () => {
  it('failAt=0：首段产出前抛默认错误', async () => {
    const assertion = expect(
      collect(createMockStream({ chunks: ['a'], failAt: 0 })),
    ).rejects.toThrow('模拟流失败')
    await vi.advanceTimersByTimeAsync(80)
    await assertion
    expect(vi.getTimerCount()).toBe(0)
  })

  it('failAt 中途：已产出段保留，抛出注入的自定义 error 实例', async () => {
    const error = new Error('网络中断（测试注入）')
    const out: string[] = []
    let caught: unknown = null
    const done = (async () => {
      try {
        const stream = createMockStream({
          chunks: ['a', 'b', 'c'],
          interval: 10,
          failAt: 1,
          error,
        })
        for await (const chunk of stream) out.push(chunk)
      } catch (e) {
        caught = e
      }
    })()
    await vi.advanceTimersByTimeAsync(100)
    await done
    expect(out).toEqual(['a'])
    expect(caught).toBe(error)
    expect(vi.getTimerCount()).toBe(0)
  })
})
