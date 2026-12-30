import { describe, expect, it } from 'vitest'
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

/** jsdom 无布局：以可写几何 mock 模拟滚动容器（scrollTop 写入按可滚动范围钳制）。 */
function mockGeometry(el: HTMLElement, scrollHeight = 600, clientHeight = 200) {
  const state = { scrollTop: 0, scrollHeight, clientHeight }
  Object.defineProperty(el, 'scrollHeight', {
    configurable: true,
    get: () => state.scrollHeight,
  })
  Object.defineProperty(el, 'clientHeight', {
    configurable: true,
    get: () => state.clientHeight,
  })
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => state.scrollTop,
    set: (value: number) => {
      state.scrollTop = Math.max(0, Math.min(value, state.scrollHeight - state.clientHeight))
    },
  })
  return state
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

/**
 * 可变高度列表布局 mock：每项固定 itemHeight，按当前 DOM 顺序计算相对视口的 rect，
 * 用于验证前插锚定补偿（scrollTop 写入按可滚动范围钳制）。
 */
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

describe('FitAiBubbleList 历史消息加载', () => {
  it('默认不渲染历史加载区（hasMore 默认 false，既有 DOM 不变）', () => {
    const h = mountVapor(FitAiBubbleList, { props: { items: [msg('a')] } })
    expect(h.container.querySelector('.fit-ai-bubble-list__history')).toBeNull()
    h.unmount()
  })

  it('hasMore 显示加载按钮：原生 button 可点击触发 load-history，loading 态替换为状态文案', async () => {
    const h = mountVapor(FitAiBubbleList, { props: { items: [msg('a')], hasMore: true } })
    const history = h.container.querySelector('.fit-ai-bubble-list__history')
    expect(history).not.toBeNull()
    expect(history?.getAttribute('aria-busy')).toBe('false')
    const button = history?.querySelector<HTMLButtonElement>('.fit-ai-bubble-list__history-button')
    expect(button?.tagName).toBe('BUTTON')
    expect(button?.getAttribute('type')).toBe('button')
    expect(button?.textContent?.trim()).toBe('加载更早消息')
    button?.click()
    expect(h.emitted()['load-history']).toEqual([[]])

    await h.setProps({ loadingHistory: true })
    const loading = h.container.querySelector('.fit-ai-bubble-list__history-loading')
    expect(loading?.getAttribute('role')).toBe('status')
    expect(loading?.textContent?.trim()).toBe('正在加载历史消息…')
    expect(
      h.container.querySelector('.fit-ai-bubble-list__history')?.getAttribute('aria-busy'),
    ).toBe('true')
    expect(h.container.querySelector('.fit-ai-bubble-list__history-button')).toBeNull()
    h.unmount()
  })

  it('hasMore=false 时忽略 loadingHistory/historyError（不渲染历史区）', () => {
    const h = mountVapor(FitAiBubbleList, {
      props: { items: [msg('a')], hasMore: false, loadingHistory: true, historyError: true },
    })
    expect(h.container.querySelector('.fit-ai-bubble-list__history')).toBeNull()
    h.unmount()
  })

  it('滚动接近顶部触发 load-history：防重复触发，滚动离开阈值后可再次触发，loading 期间不触发', async () => {
    const list = reactive([msg('a'), msg('b'), msg('c')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list, hasMore: true } })
    const log = scroller(h.container)
    const geo = mockGeometry(log, 1000, 200)
    await nextTick()

    // 距顶 0：触发一次；重复滚动事件不重复触发
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toEqual([[]])

    // 离开顶部阈值（> 48）重置；滚回顶部再次触发
    geo.scrollTop = 200
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toHaveLength(1)
    geo.scrollTop = 20
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toEqual([[], []])

    // loadingHistory=true 时不再触发
    await h.setProps({ loadingHistory: true })
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toHaveLength(2)
    h.unmount()
  })

  it('historyThreshold 默认 48、可定制：距顶 ≤ 阈值触发，超出不触发', async () => {
    const defaultList = reactive([msg('a'), msg('b'), msg('c')])
    const h = mountVapor(FitAiBubbleList, { props: { items: defaultList, hasMore: true } })
    const log = scroller(h.container)
    const geo = mockGeometry(log, 1000, 200)
    await nextTick()
    geo.scrollTop = 49
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toBeUndefined()
    geo.scrollTop = 48
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toEqual([[]])
    h.unmount()

    const customList = reactive([msg('a'), msg('b'), msg('c')])
    const custom = mountVapor(FitAiBubbleList, {
      props: { items: customList, hasMore: true, historyThreshold: 100 },
    })
    const customLog = scroller(custom.container)
    const customGeo = mockGeometry(customLog, 1000, 200)
    await nextTick()
    customGeo.scrollTop = 101
    customLog.dispatchEvent(new Event('scroll'))
    expect(custom.emitted()['load-history']).toBeUndefined()
    customGeo.scrollTop = 100
    customLog.dispatchEvent(new Event('scroll'))
    expect(custom.emitted()['load-history']).toEqual([[]])
    custom.unmount()
  })

  it('historyError 显示失败提示与重试按钮：失败时不自动触发，点击重试触发，loading 优先于 error', async () => {
    const list = reactive([msg('a'), msg('b'), msg('c')])
    const h = mountVapor(FitAiBubbleList, {
      props: { items: list, hasMore: true, historyError: true },
    })
    const log = scroller(h.container)
    const geo = mockGeometry(log, 1000, 200)
    await nextTick()
    const error = h.container.querySelector('.fit-ai-bubble-list__history-error')
    expect(error?.getAttribute('role')).toBe('alert')
    expect(error?.textContent?.trim()).toBe('历史消息加载失败')
    const retry = h.container.querySelector<HTMLButtonElement>(
      '.fit-ai-bubble-list__history-button',
    )
    expect(retry?.textContent?.trim()).toBe('重试加载历史消息')

    // 失败态滚动到顶部不自动重试
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toBeUndefined()
    // 手动点击重试
    retry?.click()
    expect(h.emitted()['load-history']).toEqual([[]])

    // loadingHistory 优先于 historyError
    await h.setProps({ loadingHistory: true })
    expect(h.container.querySelector('.fit-ai-bubble-list__history-loading')).not.toBeNull()
    expect(h.container.querySelector('.fit-ai-bubble-list__history-error')).toBeNull()
    expect(h.container.querySelector('.fit-ai-bubble-list__history-button')).toBeNull()

    // 失败恢复后：离开顶部再滚回可再次自动触发
    await h.setProps({ loadingHistory: false, historyError: false })
    geo.scrollTop = 200
    log.dispatchEvent(new Event('scroll'))
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toHaveLength(2)
    h.unmount()
  })

  it('历史 prepend 锚定原首条可见消息：滚动补偿、稳定 key 复用、不显示「新消息」按钮、不改变跟随态', async () => {
    const list = reactive<FitAiMessage[]>(
      Array.from({ length: 10 }, (_, index) => msg(`m${index}`)),
    )
    const h = mountVapor(FitAiBubbleList, { props: { items: list, hasMore: true } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 350)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(h.emitted()['follow-change']).toEqual([[false]])

    const beforeLis = items(h.container)
    const anchor = beforeLis[3]!
    expect(anchor.textContent).toContain('消息 m3')
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    expect(beforeTop).toBe(-50)
    const beforeScroll = layout.state.scrollTop
    expect(beforeScroll).toBe(350)

    list.unshift(msg('old1', { role: 'user' }), msg('old2', { role: 'user' }))
    await nextTick()
    layout.patch()

    expect(layout.state.scrollTop).toBe(beforeScroll + 200)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    const afterLis = items(h.container)
    expect(afterLis).toHaveLength(12)
    expect(afterLis[5]).toBe(anchor)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toEqual([[false]])

    // 暂停期间随后追加新消息：才显示「新消息」按钮
    list.push(msg('new'))
    await nextTick()
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).not.toBeNull()
    h.unmount()
  })

  it('不可变数组替换式 prepend（items 引用变化）：同样锚定原首条可见消息', async () => {
    const initial: FitAiMessage[] = Array.from({ length: 8 }, (_, index) => msg(`m${index}`))
    const h = mountVapor(FitAiBubbleList, { props: { items: initial, hasMore: true } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 150)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    const anchor = items(h.container)[1]!
    expect(anchor.textContent).toContain('消息 m1')
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    await h.setProps({ items: [msg('old1'), msg('old2'), ...initial] })
    layout.patch()
    expect(items(h.container)).toHaveLength(10)
    expect(items(h.container)[3]).toBe(anchor)
    expect(layout.state.scrollTop).toBe(350)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    h.unmount()
  })

  it('暂停后无布局几何（rect 全 0）prepend：不抛错且 scrollTop 不变', async () => {
    const list = reactive<FitAiMessage[]>([msg('a'), msg('b'), msg('c')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log, 600, 200)
    geo.scrollTop = 100
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false]])
    list.unshift(msg('old', { role: 'user' }))
    await nextTick()
    expect(geo.scrollTop).toBe(100)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    h.unmount()
  })

  it('历史 prepend 同时追加新消息：锚点保持且显示「新消息」按钮', async () => {
    const list = reactive<FitAiMessage[]>(Array.from({ length: 8 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, hasMore: true } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 150)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    const anchor = items(h.container)[1]!
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    list.unshift(msg('old', { role: 'user' }))
    list.push(msg('fresh'))
    await nextTick()
    layout.patch()
    expect(layout.state.scrollTop).toBe(250)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).not.toBeNull()
    h.unmount()
  })

  it('跟随态 prepend：保持底部（不触发锚点补偿分支）', async () => {
    const list = reactive([msg('a'), msg('b'), msg('c')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log, 600, 200)
    await nextTick()
    expect(geo.scrollTop).toBe(400)
    geo.scrollHeight = 800
    list.unshift(msg('old1', { role: 'user' }), msg('old2', { role: 'user' }))
    await nextTick()
    expect(geo.scrollTop).toBe(600)
    expect(h.emitted()['follow-change']).toBeUndefined()
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    h.unmount()
  })

  it('完整历史加载链路：触发 → loading → prepend 锚定保持 → 再次滚顶触发下一页', async () => {
    const list = reactive<FitAiMessage[]>(Array.from({ length: 5 }, (_, index) => msg(`m${index}`)))
    const h = mountVapor(FitAiBubbleList, { props: { items: list, hasMore: true } })
    const log = scroller(h.container)
    const layout = mockItemLayout(log, 100, 20)
    log.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(h.emitted()['load-history']).toEqual([[]])
    const anchor = items(h.container)[0]!
    expect(anchor.textContent).toContain('消息 m0')
    const beforeTop = anchor.getBoundingClientRect().top - log.getBoundingClientRect().top
    expect(beforeTop).toBe(-20)

    await h.setProps({ loadingHistory: true })
    expect(h.container.querySelector('.fit-ai-bubble-list__history-loading')).not.toBeNull()

    list.unshift(msg('old0'), msg('old1'), msg('old2'))
    await nextTick()
    await h.setProps({ loadingHistory: false })
    layout.patch()

    expect(layout.state.scrollTop).toBe(20 + 300)
    expect(anchor.getBoundingClientRect().top - log.getBoundingClientRect().top).toBeCloseTo(
      beforeTop,
      5,
    )
    expect(
      h.container.querySelector('.fit-ai-bubble-list__history-button')?.textContent?.trim(),
    ).toBe('加载更早消息')

    // 再次滚回顶部触发下一页
    layout.state.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['load-history']).toEqual([[], []])
    h.unmount()
  })
})
