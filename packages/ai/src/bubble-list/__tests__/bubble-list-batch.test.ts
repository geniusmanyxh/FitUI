import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiMessage } from '../../types'
import FitAiBubbleList from '../bubble-list.vue'

function msg(id: string, overrides: Partial<FitAiMessage> = {}): FitAiMessage {
  return { id, role: 'assistant', content: `消息 ${id}`, status: 'completed', ...overrides }
}

function scroller(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-bubble-list__scroll')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLLIElement[] {
  return Array.from(container.querySelectorAll('.fit-ai-bubble-list__list > li'))
}

function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    left: 0,
    right: 300,
    width: 300,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }
}

function mockItemLayout(el: HTMLElement, itemHeight = 100, initialScrollTop = 0) {
  const state = { scrollTop: initialScrollTop, clientHeight: 200 }
  const count = () => el.querySelectorAll('.fit-ai-bubble-list__item').length
  Object.defineProperty(el, 'scrollHeight', {
    configurable: true,
    get: () => count() * itemHeight,
  })
  Object.defineProperty(el, 'clientHeight', {
    configurable: true,
    get: () => state.clientHeight,
  })
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => state.scrollTop,
    set: (value: number) => {
      const max = Math.max(0, count() * itemHeight - state.clientHeight)
      state.scrollTop = Math.max(0, Math.min(value, max))
    },
  })
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect(0, state.clientHeight),
  })
  const patch = () => {
    Array.from(el.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item')).forEach((li) => {
      Object.defineProperty(li, 'getBoundingClientRect', {
        configurable: true,
        value: () => {
          const index = Array.from(el.querySelectorAll('.fit-ai-bubble-list__item')).indexOf(li)
          return rect(index * itemHeight - state.scrollTop, itemHeight)
        },
      })
    })
  }
  patch()
  return { state, patch }
}

describe('FitAiBubbleList 分批渲染', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('renderBatchSize 默认 0：一次性渲染全部，不调度任何计时器', () => {
    const list = Array.from({ length: 30 }, (_, index) => msg(`m${index}`))
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    expect(items(h.container)).toHaveLength(30)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('renderBatchSize > 0：初始仅渲染末尾批量，按帧分批补全且稳定 key 复用既有节点', async () => {
    const list = reactive(Array.from({ length: 12 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 5 } })
    let lis = items(h.container)
    expect(lis).toHaveLength(5)
    expect(lis[0]?.textContent).toContain('消息 m7')
    expect(lis[4]?.textContent).toContain('消息 m11')
    const lastBefore = lis[4]!
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    lis = items(h.container)
    expect(lis).toHaveLength(10)
    expect(lis[0]?.textContent).toContain('消息 m2')
    expect(lis[4]?.textContent).toContain('消息 m6')
    expect(lis[9]).toBe(lastBefore)
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    lis = items(h.container)
    expect(lis).toHaveLength(12)
    expect(lis[0]?.textContent).toContain('消息 m0')
    expect(lis[11]).toBe(lastBefore)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('renderBatchSize >= 消息数：全部同步渲染且不调度计时器', () => {
    const list = Array.from({ length: 3 }, (_, index) => msg(`m${index}`))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 5 } })
    expect(items(h.container)).toHaveLength(3)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('分批补全保持阅读位置：上滚暂停后锚定首条可见消息，不显示「新消息」按钮', async () => {
    const list = reactive(Array.from({ length: 15 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 5 } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 150)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(h.emitted()['follow-change']).toEqual([[false]])
    const anchor = items(h.container)[1]!
    expect(anchor.textContent).toContain('消息 m11')
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    expect(beforeTop).toBe(-50)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    layout.patch()
    expect(items(h.container)).toHaveLength(10)
    expect(layout.state.scrollTop).toBe(650)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toEqual([[false]])

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    layout.patch()
    expect(items(h.container)).toHaveLength(15)
    expect(layout.state.scrollTop).toBe(1150)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    h.unmount()
  })

  it('跟随态分批补全：持续保持底部，不出现「新消息」按钮', async () => {
    const list = reactive(Array.from({ length: 10 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 4 } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 0)
    await nextTick()
    expect(items(h.container)).toHaveLength(4)
    expect(layout.state.scrollTop).toBe(200)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(8)
    expect(layout.state.scrollTop).toBe(600)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(10)
    expect(layout.state.scrollTop).toBe(800)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toBeUndefined()
    h.unmount()
  })

  it('requestAnimationFrame 可用时按帧补全，卸载取消挂起帧', async () => {
    const frames = new Map<number, FrameRequestCallback>()
    let nextId = 1
    const raf = vi.fn((callback: FrameRequestCallback) => {
      const id = nextId++
      frames.set(id, callback)
      return id
    })
    const caf = vi.fn((id: number) => {
      frames.delete(id)
    })
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)

    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 2 } })
    expect(raf).toHaveBeenCalledTimes(1)
    const firstId = raf.mock.results[0]?.value as number
    const first = frames.get(firstId)
    frames.delete(firstId)
    first?.(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(4)
    expect(raf).toHaveBeenCalledTimes(2)
    const pendingId = raf.mock.results[1]?.value as number
    h.unmount()
    expect(caf).toHaveBeenCalledWith(pendingId)
    expect(frames.size).toBe(0)
  })

  it('卸载清理回退定时器', () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 2 } })
    expect(vi.getTimerCount()).toBe(1)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('无 requestAnimationFrame 时回退 setTimeout(16) 补全并在卸载时清理', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    vi.stubGlobal('cancelAnimationFrame', undefined)
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 2 } })
    expect(items(h.container)).toHaveLength(2)
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(4)
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(6)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('卸载后挂起的帧回调不生效（disposed 守卫）', async () => {
    const frames = new Map<number, FrameRequestCallback>()
    let nextId = 1
    const raf = vi.fn((callback: FrameRequestCallback) => {
      const id = nextId++
      frames.set(id, callback)
      return id
    })
    const caf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 2 } })
    const id = raf.mock.results[0]?.value as number
    const callback = frames.get(id)
    h.unmount()
    expect(() => callback?.(16)).not.toThrow()
    expect(caf).toHaveBeenCalledWith(id)
  })

  it('上滚暂停后关闭分批渲染：锚定补偿保持阅读位置并取消挂起帧', async () => {
    const list = reactive(Array.from({ length: 12 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 4 } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 150)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(h.emitted()['follow-change']).toEqual([[false]])
    const anchor = items(h.container)[1]!
    expect(anchor.textContent).toContain('消息 m9')
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    expect(beforeTop).toBe(-50)

    await h.setProps({ renderBatchSize: 0 })
    layout.patch()
    expect(items(h.container)).toHaveLength(12)
    expect(layout.state.scrollTop).toBe(950)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    expect(vi.getTimerCount()).toBe(0)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    h.unmount()
  })

  it('上滚暂停后开启分批渲染：按末尾批量裁剪并继续补全，不误报新消息', async () => {
    const list = reactive(Array.from({ length: 12 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    mockItemLayout(log, 100, 150)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(items(h.container)).toHaveLength(12)

    await h.setProps({ renderBatchSize: 4 })
    expect(items(h.container)).toHaveLength(4)
    expect(items(h.container)[0]?.textContent).toContain('消息 m8')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(8)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(12)
    expect(vi.getTimerCount()).toBe(0)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toEqual([[false]])
    h.unmount()
  })

  it('分批窗口内暂停后 prepend：保持已渲染窗口，不显示「新消息」按钮', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 0)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(h.emitted()['follow-change']).toEqual([[false]])
    const before = items(h.container)
    expect(before).toHaveLength(3)
    expect(before[0]?.textContent).toContain('消息 m3')

    list.unshift(msg('old1'), msg('old2'))
    await nextTick()
    const afterPrepend = items(h.container)
    expect(afterPrepend).toHaveLength(3)
    expect(afterPrepend[0]).toBe(before[0])
    expect(layout.state.scrollTop).toBe(0)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toEqual([[false]])
    h.unmount()
  })

  it('分批窗口内流式增量：末条节点身份保持且内容更新', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    const last = items(h.container)[2]!
    expect(last.textContent).toContain('消息 m5')
    list[5]!.content += ' 增量'
    await nextTick()
    expect(items(h.container)[2]).toBe(last)
    expect(last.textContent).toContain('消息 m5 增量')
    h.unmount()
  })

  it('renderBatchSize 动态变化：0 → 正数开启分批补全，正数 → 0 立即全部渲染并取消挂起帧', async () => {
    const list = reactive(Array.from({ length: 12 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    expect(items(h.container)).toHaveLength(12)
    expect(vi.getTimerCount()).toBe(0)

    await h.setProps({ renderBatchSize: 4 })
    expect(items(h.container)).toHaveLength(4)
    expect(items(h.container)[0]?.textContent).toContain('消息 m8')
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(8)
    expect(vi.getTimerCount()).toBe(1)

    await h.setProps({ renderBatchSize: 0 })
    expect(items(h.container)).toHaveLength(12)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('renderBatchSize 正数调整：保留当前已渲染窗口并按新批量继续补全', async () => {
    const list = reactive(Array.from({ length: 10 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, {
      props: { items: list, renderBatchSize: 4 },
    })
    expect(items(h.container)).toHaveLength(4)
    await h.setProps({ renderBatchSize: 3 })
    expect(items(h.container)).toHaveLength(4)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(7)
    h.unmount()
  })

  it('items 替换为不同会话：重置窗口为末尾批量并继续补全', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`a${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    expect(items(h.container)).toHaveLength(3)
    expect(items(h.container)[0]?.textContent).toContain('消息 a3')

    const next = Array.from({ length: 9 }, (_, index) => msg(`b${index}`))
    await h.setProps({ items: next })
    expect(items(h.container)).toHaveLength(3)
    expect(items(h.container)[0]?.textContent).toContain('消息 b6')
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(6)
    expect(items(h.container)[0]?.textContent).toContain('消息 b3')
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(9)
    expect(items(h.container)[0]?.textContent).toContain('消息 b0')
    h.unmount()
  })

  it('items 缩短到窗口起点之前：按末尾批量重新计算窗口', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    expect(items(h.container)).toHaveLength(3)
    list.splice(2)
    await nextTick()
    expect(items(h.container)).toHaveLength(2)
    expect(items(h.container)[0]?.textContent).toContain('消息 m0')
    h.unmount()
  })

  it('分批窗口内追加新消息：新消息立即可见且既有节点保持', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    const before = items(h.container)
    expect(before).toHaveLength(3)
    list.push(msg('m6'))
    await nextTick()
    const after = items(h.container)
    expect(after).toHaveLength(4)
    expect(after[0]).toBe(before[0])
    expect(after[2]).toBe(before[2])
    expect(after[3]?.textContent).toContain('消息 m6')
    h.unmount()
  })

  it('分批窗口内 prepend：保持已渲染窗口对应旧消息不变，前插消息随补全呈现', async () => {
    const list = reactive(Array.from({ length: 6 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 3 } })
    const before = items(h.container)
    expect(before).toHaveLength(3)
    expect(before[0]?.textContent).toContain('消息 m3')

    list.unshift(msg('old1'), msg('old2'))
    await nextTick()
    const afterPrepend = items(h.container)
    expect(afterPrepend).toHaveLength(3)
    expect(afterPrepend[0]).toBe(before[0])
    expect(afterPrepend[0]?.textContent).toContain('消息 m3')

    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(6)
    expect(items(h.container)[0]?.textContent).toContain('消息 m0')
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(8)
    expect(items(h.container)[0]?.textContent).toContain('消息 old1')
    h.unmount()
  })

  it('空列表追加一批消息：按末尾批量渲染并补全', async () => {
    const list = reactive<FitAiMessage[]>([])
    const h = mountVapor(FitAiBubbleList, { props: { items: list, renderBatchSize: 5 } })
    expect(items(h.container)).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
    list.push(...Array.from({ length: 10 }, (_, index) => msg(`m${index}`)))
    await nextTick()
    expect(items(h.container)).toHaveLength(5)
    expect(items(h.container)[0]?.textContent).toContain('消息 m5')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(16)
    await nextTick()
    expect(items(h.container)).toHaveLength(10)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })
})
