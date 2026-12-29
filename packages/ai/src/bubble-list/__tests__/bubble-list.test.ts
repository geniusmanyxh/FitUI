import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiMessage } from '../../types'
import FitAiBubbleList from '../bubble-list.vue'
import ExposeHost from './expose-host.vue'

function msg(id: string, overrides: Partial<FitAiMessage> = {}): FitAiMessage {
  return { id, role: 'assistant', content: `消息 ${id}`, status: 'completed', ...overrides }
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

function scroller(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-bubble-list__scroll')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLLIElement[] {
  return Array.from(container.querySelectorAll('.fit-ai-bubble-list__list > li'))
}

describe('FitAiBubbleList', () => {
  it('渲染 role=log 滚动容器（aria-live/aria-label/tabindex）与 ul>li 气泡列表', () => {
    const h = mountVapor(FitAiBubbleList, { props: { items: [msg('a'), msg('b')] } })
    const root = h.container.querySelector('.fit-ai-bubble-list')
    expect(root).not.toBeNull()
    const log = scroller(h.container)
    expect(log.getAttribute('role')).toBe('log')
    expect(log.getAttribute('aria-live')).toBe('polite')
    expect(log.getAttribute('aria-label')).toBe('消息列表')
    expect(log.getAttribute('tabindex')).toBe('0')
    const lis = items(h.container)
    expect(lis).toHaveLength(2)
    expect(lis[0]?.querySelector('.fit-ai-bubble')).not.toBeNull()
    h.unmount()
  })

  it('label 可访问名可定制', () => {
    const h = mountVapor(FitAiBubbleList, {
      props: { items: [msg('a')], label: '会话记录' },
    })
    expect(scroller(h.container).getAttribute('aria-label')).toBe('会话记录')
    h.unmount()
  })

  it('O-3：以消息 id 为稳定 key——追加/流式增量/前插均不重建既有 li 节点', async () => {
    const list = reactive<FitAiMessage[]>([msg('a'), msg('b', { status: 'streaming' })])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const before = items(h.container)
    expect(before).toHaveLength(2)

    // 流式增量：末条 content 多次变化，li 节点身份不变
    list[1]!.content += '增量一'
    await nextTick()
    list[1]!.content += '增量二'
    await nextTick()
    let after = items(h.container)
    expect(after[0]).toBe(before[0])
    expect(after[1]).toBe(before[1])

    // 追加新消息：既有节点身份不变
    list.push(msg('c'))
    await nextTick()
    after = items(h.container)
    expect(after).toHaveLength(3)
    expect(after[0]).toBe(before[0])
    expect(after[1]).toBe(before[1])

    // 前插消息：按 id 复用，既有节点身份不变
    list.unshift(msg('z', { role: 'user' }))
    await nextTick()
    after = items(h.container)
    expect(after).toHaveLength(4)
    expect(after[1]).toBe(before[0])
    expect(after[2]).toBe(before[1])
    h.unmount()
  })

  it('自动跟随：初始到底，新消息与流式增量持续滚到底', async () => {
    const list = reactive<FitAiMessage[]>([msg('a'), msg('b')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log)
    // 初始跟随到底（onMounted 后经 nextTick 落位）
    await nextTick()
    expect(geo.scrollTop).toBe(geo.scrollHeight - geo.clientHeight)

    // 新消息 + 内容增高：仍到底
    geo.scrollHeight = 800
    list.push(msg('c'))
    await nextTick()
    expect(geo.scrollTop).toBe(600)

    // 流式增量增高：仍到底
    geo.scrollHeight = 900
    list[2]!.content += '追加'
    await nextTick()
    expect(geo.scrollTop).toBe(700)
    h.unmount()
  })

  it('用户上滚暂停跟随：暂停期间新消息不拉底，出现「新消息」按钮，点击回底恢复', async () => {
    const list = reactive<FitAiMessage[]>([msg('a'), msg('b')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log)
    await nextTick()

    // 用户主动上滚：暂停跟随并 emit follow-change(false)
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false]])

    // 暂停期间新消息：不拉底，出现「新消息」提示按钮
    geo.scrollHeight = 800
    list.push(msg('c'))
    await nextTick()
    expect(geo.scrollTop).toBe(0)
    const newBtn = h.container.querySelector('.fit-ai-bubble-list__new') as HTMLButtonElement
    expect(newBtn).not.toBeNull()
    expect(newBtn.textContent).toContain('新消息')

    // 点击回底：恢复跟随、按钮消失、emit follow-change(true)
    newBtn.click()
    await nextTick()
    expect(geo.scrollTop).toBe(600)
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    expect(h.emitted()['follow-change']).toEqual([[false], [true]])

    // 恢复后新消息继续自动跟随
    geo.scrollHeight = 1000
    list.push(msg('d'))
    await nextTick()
    expect(geo.scrollTop).toBe(800)
    h.unmount()
  })

  it('回底判定阈值：距底 ≤ followThreshold(默认24) 视为在底，超出即暂停', async () => {
    const list = reactive<FitAiMessage[]>([msg('a')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log)
    await nextTick()

    // 距底恰好 24：仍视为在底，不暂停
    geo.scrollTop = geo.scrollHeight - geo.clientHeight - 24
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toBeUndefined()

    // 距底 25：暂停
    geo.scrollTop = geo.scrollHeight - geo.clientHeight - 25
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false]])

    // 手动滚回底部（距底 ≤ 24）：恢复跟随
    geo.scrollTop = geo.scrollHeight - geo.clientHeight - 10
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false], [true]])
    h.unmount()
  })

  it('followThreshold 可定制', async () => {
    const h = mountVapor(FitAiBubbleList, {
      props: { items: [msg('a')], followThreshold: 100 },
    })
    const log = scroller(h.container)
    const geo = mockGeometry(log)
    await nextTick()
    geo.scrollTop = geo.scrollHeight - geo.clientHeight - 80
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toBeUndefined()
    h.unmount()
  })

  it('暂停但无新内容：不显示「新消息」按钮；follow-change 仅在状态切换时发出', async () => {
    const list = reactive<FitAiMessage[]>([msg('a')])
    const h = mountVapor(FitAiBubbleList, { props: { items: list } })
    const log = scroller(h.container)
    const geo = mockGeometry(log)
    await nextTick()
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    log.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false]])
    expect(h.container.querySelector('.fit-ai-bubble-list__new')).toBeNull()
    h.unmount()
  })

  it('卸载清理滚动监听', async () => {
    const h = mountVapor(FitAiBubbleList, { props: { items: [msg('a')] } })
    const log = scroller(h.container)
    const removeSpy = vi.spyOn(log, 'removeEventListener')
    h.unmount()
    expect(removeSpy.mock.calls.some(([type]) => type === 'scroll')).toBe(true)
  })
})

describe('FitAiBubbleList 边界补充（E02）', () => {
  it('挂载后下一拍若已暂停跟随则不强制落底', async () => {
    const h = mountVapor(FitAiBubbleList, { props: { items: [msg('a'), msg('b')] } })
    const el = scroller(h.container)
    const state = mockGeometry(el, 600, 200)
    el.dispatchEvent(new Event('scroll'))
    expect(h.emitted()['follow-change']).toEqual([[false]])
    await nextTick()
    expect(state.scrollTop).toBe(0)
    h.unmount()
  })

  it('defineExpose：scrollToBottom 回底并恢复跟随', () => {
    const h = mountVapor(ExposeHost)
    const el = scroller(h.container)
    const state = mockGeometry(el, 600, 200)
    el.dispatchEvent(new Event('scroll'))
    expect(state.scrollTop).toBe(0)
    h.container.querySelector<HTMLButtonElement>('.scroll-trigger')!.click()
    expect(state.scrollTop).toBe(400)
    h.unmount()
  })
})
