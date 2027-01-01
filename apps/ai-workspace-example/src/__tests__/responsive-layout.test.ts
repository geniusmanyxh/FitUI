// N03 响应式布局与抽屉行为单测：断点状态机、抽屉开合、关闭后焦点恢复、
// 面板焦点 trap（Tab 循环 / ESC 关闭）。matchMedia 以假实现注入，不依赖真实布局。
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import {
  COMPACT_MAX_QUERY,
  MOBILE_MAX_QUERY,
  createResponsiveLayout,
  getFocusableElements,
  type MediaResolver,
} from '../composables/responsive-layout'

type MediaQueryListener = (event: MediaQueryListEvent) => void

/** matchMedia 假实现：matches 可手动翻转并触发 change 监听。 */
class FakeMediaQuery implements MediaQueryLike {
  private listeners = new Set<MediaQueryListener>()

  constructor(public matches: boolean) {}

  addEventListener(_type: 'change', listener: MediaQueryListener): void {
    this.listeners.add(listener)
  }

  removeEventListener(_type: 'change', listener: MediaQueryListener): void {
    this.listeners.delete(listener)
  }

  flip(matches: boolean): void {
    this.matches = matches
    // 迭代中触发监听器不会修改本集合，直接遍历即可
    for (const listener of this.listeners) {
      listener({ matches } as MediaQueryListEvent)
    }
  }
}

interface LayoutHarness {
  layout: ReturnType<typeof createResponsiveLayout>
  mobile: FakeMediaQuery
  compact: FakeMediaQuery
  sessionPanel: HTMLElement
  sessionTrigger: HTMLElement
  inspectorPanel: HTMLElement
  inspectorTrigger: HTMLElement
  queries: string[]
}

/** 等待 openDrawer/closeDrawer 内 nextTick 链完成（焦点落位）。 */
async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await new Promise((resolve) => setTimeout(resolve, 0))
}

function createResolver(
  mobile: FakeMediaQuery,
  compact: FakeMediaQuery,
  queries: string[],
): MediaResolver {
  const media = new Map<string, FakeMediaQuery>([
    [MOBILE_MAX_QUERY, mobile],
    [COMPACT_MAX_QUERY, compact],
  ])
  return (query) => {
    queries.push(query)
    const mq = media.get(query)
    if (!mq) throw new Error(`未注册的媒体查询：${query}`)
    return mq
  }
}

function createHarness(options?: { mobile?: boolean; compact?: boolean }): LayoutHarness {
  const mobile = new FakeMediaQuery(options?.mobile ?? false)
  const compact = new FakeMediaQuery(options?.compact ?? false)
  const queries: string[] = []
  const sessionPanel = document.createElement('div')
  const sessionTrigger = document.createElement('button')
  const inspectorPanel = document.createElement('div')
  const inspectorTrigger = document.createElement('button')
  for (const el of [sessionPanel, sessionTrigger, inspectorPanel, inspectorTrigger]) {
    document.body.appendChild(el)
  }
  const layout = createResponsiveLayout({
    resolve: createResolver(mobile, compact, queries),
    sessions: {
      panel: ref<HTMLElement | null>(sessionPanel),
      trigger: ref<HTMLElement | null>(sessionTrigger),
    },
    inspector: {
      panel: ref<HTMLElement | null>(inspectorPanel),
      trigger: ref<HTMLElement | null>(inspectorTrigger),
    },
  })
  return {
    layout,
    mobile,
    compact,
    sessionPanel,
    sessionTrigger,
    inspectorPanel,
    inspectorTrigger,
    queries,
  }
}

function createStandaloneLayout(panels: {
  sessionsPanel: HTMLElement
  sessionsTrigger: HTMLElement
  inspectorPanel: HTMLElement
  inspectorTrigger: HTMLElement
}): {
  layout: ReturnType<typeof createResponsiveLayout>
  mobile: FakeMediaQuery
  compact: FakeMediaQuery
} {
  const mobile = new FakeMediaQuery(true)
  const compact = new FakeMediaQuery(true)
  const layout = createResponsiveLayout({
    resolve: createResolver(mobile, compact, []),
    sessions: {
      panel: ref<HTMLElement | null>(panels.sessionsPanel),
      trigger: ref<HTMLElement | null>(panels.sessionsTrigger),
    },
    inspector: {
      panel: ref<HTMLElement | null>(panels.inspectorPanel),
      trigger: ref<HTMLElement | null>(panels.inspectorTrigger),
    },
  })
  return { layout, mobile, compact }
}

function panelFixture(): HTMLElement {
  const panel = document.createElement('div')
  panel.innerHTML =
    '<input type="text" /><button type="button">A</button>' +
    '<button type="button" disabled>B</button><a href="#next">C</a>'
  return panel
}

function keydown(key: string, target: HTMLElement, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true })
  Object.defineProperty(event, 'currentTarget', { value: target })
  return event
}

describe('responsive-layout 断点状态机', () => {
  it('按注入的媒体查询解析初始断点状态', () => {
    const { layout, queries } = createHarness({ mobile: true, compact: true })
    expect(queries).toContain(MOBILE_MAX_QUERY)
    expect(queries).toContain(COMPACT_MAX_QUERY)
    expect(layout.isMobile.value).toBe(true)
    expect(layout.isCompact.value).toBe(true)
    expect(layout.sessions.open.value).toBe(false)
    expect(layout.sessions.active.value).toBe(false)
    expect(layout.inspector.active.value).toBe(false)
    layout.dispose()
  })

  it('桌面宽度（≥1200）两断点均不命中且已监听媒体变化', () => {
    const { layout, mobile, compact } = createHarness({ mobile: false, compact: false })
    expect(layout.isMobile.value).toBe(false)
    expect(layout.isCompact.value).toBe(false)
    expect(mobile.listeners.size).toBeGreaterThan(0)
    expect(compact.listeners.size).toBeGreaterThan(0)
    layout.dispose()
  })

  it('离开移动断点时静默关闭会话抽屉；离开紧凑断点时静默关闭检查器抽屉', async () => {
    const { layout, mobile, compact } = createHarness({ mobile: true, compact: true })
    layout.sessions.openDrawer()
    await flush()
    expect(layout.sessions.open.value).toBe(true)
    expect(layout.inspector.open.value).toBe(false)

    mobile.flip(false)
    expect(layout.isMobile.value).toBe(false)
    expect(layout.sessions.open.value).toBe(false)

    layout.inspector.openDrawer()
    await flush()
    expect(layout.inspector.open.value).toBe(true)
    compact.flip(false)
    expect(layout.isCompact.value).toBe(false)
    expect(layout.inspector.open.value).toBe(false)
    layout.dispose()
  })

  it('dispose 后不再监听媒体查询变化', () => {
    const { layout, mobile } = createHarness({ mobile: true })
    layout.dispose()
    expect(mobile.listeners.size).toBe(0)
    layout.sessions.openDrawer()
    expect(layout.sessions.open.value).toBe(true)
    mobile.flip(false)
    expect(layout.isMobile.value).toBe(true)
  })
})

describe('responsive-layout 抽屉开合与焦点恢复', () => {
  it('openDrawer/toggleDrawer 驱动 open；active 在抽屉断点内为真', async () => {
    const { layout } = createHarness({ mobile: true, compact: true })
    layout.sessions.openDrawer()
    await flush()
    expect(layout.sessions.open.value).toBe(true)
    expect(layout.sessions.active.value).toBe(true)
    layout.sessions.toggleDrawer()
    await flush()
    expect(layout.sessions.open.value).toBe(false)
    expect(layout.sessions.active.value).toBe(false)
    layout.dispose()
  })

  it('关闭抽屉后焦点恢复到触发元素', async () => {
    const { layout, sessionTrigger } = createHarness({ mobile: true })
    layout.sessions.openDrawer()
    await flush()
    sessionTrigger.blur()
    expect(document.activeElement).not.toBe(sessionTrigger)
    layout.sessions.closeDrawer()
    await flush()
    expect(document.activeElement).toBe(sessionTrigger)
    layout.dispose()
  })

  it('触发元素已脱离文档时不抛错也不恢复焦点', async () => {
    const detached = document.createElement('button')
    const { layout } = createStandaloneLayout({
      sessionsPanel: document.createElement('div'),
      sessionsTrigger: detached,
      inspectorPanel: document.createElement('div'),
      inspectorTrigger: document.createElement('button'),
    })
    layout.sessions.openDrawer()
    layout.sessions.closeDrawer()
    await flush()
    expect(document.activeElement).not.toBe(detached)
    layout.dispose()
  })

  it('closeAllDrawers 关闭全部打开的抽屉', async () => {
    const { layout } = createHarness({ mobile: true, compact: true })
    layout.sessions.openDrawer()
    layout.inspector.openDrawer()
    layout.closeAllDrawers()
    await flush()
    expect(layout.sessions.open.value).toBe(false)
    expect(layout.inspector.open.value).toBe(false)
    layout.dispose()
  })

  it('抽屉互斥：打开一个抽屉时关闭另一个', async () => {
    const { layout } = createHarness({ mobile: true, compact: true })
    layout.inspector.openDrawer()
    await flush()
    expect(layout.inspector.open.value).toBe(true)
    layout.sessions.openDrawer()
    await flush()
    expect(layout.sessions.open.value).toBe(true)
    expect(layout.inspector.open.value).toBe(false)
    layout.dispose()
  })
})

describe('responsive-layout 抽屉面板焦点 trap', () => {
  it('面板内 Tab：末尾 Tab 循环回第一个可聚焦元素，开头 Shift+Tab 循环回最后一个', () => {
    const panel = panelFixture()
    document.body.appendChild(panel)
    const { layout } = createStandaloneLayout({
      sessionsPanel: panel,
      sessionsTrigger: document.createElement('button'),
      inspectorPanel: document.createElement('div'),
      inspectorTrigger: document.createElement('button'),
    })
    const items = getFocusableElements(panel)
    expect(items).toHaveLength(3)
    const first = items[0] as HTMLElement
    const last = items[items.length - 1] as HTMLElement

    last.focus()
    layout.onPanelKeydown(keydown('Tab', panel))
    expect(document.activeElement).toBe(first)

    first.focus()
    layout.onPanelKeydown(keydown('Tab', panel, true))
    expect(document.activeElement).toBe(last)
    document.body.removeChild(panel)
    layout.dispose()
  })

  it('面板内 Escape 关闭抽屉，其余按键不做处理', async () => {
    const panel = document.createElement('div')
    document.body.appendChild(panel)
    const { layout } = createStandaloneLayout({
      sessionsPanel: panel,
      sessionsTrigger: document.createElement('button'),
      inspectorPanel: document.createElement('div'),
      inspectorTrigger: document.createElement('button'),
    })
    layout.sessions.openDrawer()
    expect(layout.sessions.open.value).toBe(true)
    layout.onPanelKeydown(keydown('Escape', panel))
    await flush()
    expect(layout.sessions.open.value).toBe(false)

    layout.sessions.openDrawer()
    layout.onPanelKeydown(keydown('a', panel))
    expect(layout.sessions.open.value).toBe(true)
    document.body.removeChild(panel)
    layout.dispose()
  })
})

describe('getFocusableElements', () => {
  it('返回面板内可聚焦元素并排除禁用项', () => {
    const panel = panelFixture()
    const input = panel.querySelector('input') as HTMLInputElement
    const buttonA = panel.querySelector('button') as HTMLButtonElement
    const link = panel.querySelector('a') as HTMLAnchorElement
    expect(getFocusableElements(panel)).toEqual([input, buttonA, link])
  })

  it('面板自身 tabindex=-1 不会进入可聚焦列表', () => {
    const panel = panelFixture()
    panel.setAttribute('tabindex', '-1')
    expect(getFocusableElements(panel)).not.toContain(panel)
  })
})
