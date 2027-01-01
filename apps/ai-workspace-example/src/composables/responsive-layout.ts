// N03 响应式布局与抽屉控制：断点状态由 matchMedia 驱动（与 styles.css 媒体查询一致），
// ≤767px 会话与检查器抽屉化，768–1199px 检查器抽屉化（会话列常驻），≥1200px 三栏常驻。
// 抽屉开启时面板聚焦并循环 Tab；关闭（含 ESC/遮罩/选择会话）后焦点恢复到触发元素。
import { computed, nextTick, ref, type ComputedRef, type Ref } from 'vue'

/** 检查器收起断点（≤1199px 两栏，检查器抽屉化）。 */
export const COMPACT_MAX_QUERY = '(max-width: 1199px)'
/** 移动端断点（≤767px 单栏，会话与检查器抽屉化）。 */
export const MOBILE_MAX_QUERY = '(max-width: 767px)'

/** 抽屉面板内可聚焦元素选择器（visibility 由抽屉开合态保证，无需布局判断）。 */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** 测试可注入的 MediaQueryList 最小契约（jsdom 与真实浏览器均可）。 */
export type MediaQueryListener = (event: MediaQueryListEvent) => void

export interface MediaQueryLike {
  matches: boolean
  addEventListener(type: 'change', listener: MediaQueryListener): void
  removeEventListener(type: 'change', listener: MediaQueryListener): void
}

export type MediaResolver = (query: string) => MediaQueryLike

/** 抽屉面板与触发元素引用（app.vue 经 useTemplateRef 提供）。 */
export interface DrawerRefs {
  panel: Ref<HTMLElement | null>
  trigger: Ref<HTMLElement | null>
}

export interface DrawerController {
  /** 抽屉开合状态。 */
  open: Ref<boolean>
  /** 抽屉形态是否生效：视口处于该抽屉断点且当前打开（用于 role/aria-modal 接线）。 */
  active: ComputedRef<boolean>
  openDrawer(): void
  closeDrawer(): void
  toggleDrawer(): void
  /** 注册打开时的互斥回调（打开本抽屉时关闭另一抽屉）。 */
  setOnOpen(callback: () => void): void
}

export interface ResponsiveLayoutOptions {
  /** 媒体查询解析器；应用内传 window.matchMedia，测试注入假实现。 */
  resolve: MediaResolver
  sessions: DrawerRefs
  inspector: DrawerRefs
}

export interface ResponsiveLayout {
  /** ≤767px：会话与检查器抽屉化。 */
  isMobile: Ref<boolean>
  /** ≤1199px：检查器抽屉化（会话列仍常驻）。 */
  isCompact: Ref<boolean>
  sessions: DrawerController
  inspector: DrawerController
  /** 抽屉面板 keydown：Escape 关闭抽屉；Tab 在面板内循环。 */
  onPanelKeydown(event: KeyboardEvent): void
  /** 关闭当前打开的全部抽屉（遮罩点击）。 */
  closeAllDrawers(): void
  /** 移除媒体查询监听（app.vue 于 onUnmounted 调用）。 */
  dispose(): void
}

/** 收集面板内可聚焦元素（禁用项排除；面板自身 tabindex=-1 不计入）。 */
export function getFocusableElements(panel: HTMLElement): HTMLElement[] {
  const nodes = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  return Array.from(nodes).filter((el) => !el.hasAttribute('disabled'))
}

function createDrawer(viewportActive: () => boolean, refs: DrawerRefs): DrawerController {
  const open = ref(false)
  const active = computed(() => viewportActive() && open.value)
  let onOpen: (() => void) | undefined

  async function focusPanel(): Promise<void> {
    await nextTick()
    if (!open.value) return
    refs.panel.value?.focus()
  }

  async function restoreTriggerFocus(): Promise<void> {
    await nextTick()
    if (open.value) return
    const trigger = refs.trigger.value
    if (trigger && trigger.isConnected) trigger.focus()
  }

  function openDrawer(): void {
    if (open.value) return
    open.value = true
    onOpen?.()
    void focusPanel()
  }

  function closeDrawer(): void {
    if (!open.value) return
    open.value = false
    void restoreTriggerFocus()
  }

  function toggleDrawer(): void {
    if (open.value) closeDrawer()
    else openDrawer()
  }

  function setOnOpen(callback: () => void): void {
    onOpen = callback
  }

  return { open, active, openDrawer, closeDrawer, toggleDrawer, setOnOpen }
}

/** 创建响应式布局与抽屉控制状态。 */
export function createResponsiveLayout(options: ResponsiveLayoutOptions): ResponsiveLayout {
  const { resolve, sessions: sessionRefs, inspector: inspectorRefs } = options

  const isMobile = ref(resolve(MOBILE_MAX_QUERY).matches)
  const isCompact = ref(resolve(COMPACT_MAX_QUERY).matches)

  const sessions = createDrawer(() => isMobile.value, sessionRefs)
  const inspector = createDrawer(() => isCompact.value, inspectorRefs)

  // 互斥：同一时刻最多一个抽屉展开（共享遮罩，点击遮罩关闭当前展开的抽屉）
  sessions.setOnOpen(() => inspector.closeDrawer())
  inspector.setOnOpen(() => sessions.closeDrawer())

  const mediaListeners: Array<{ mq: MediaQueryLike; listener: MediaQueryListener }> = []
  function bindMedia(query: string, apply: (matches: boolean) => void): void {
    const mq = resolve(query)
    const listener = (event: MediaQueryListEvent): void => {
      apply(event.matches)
    }
    apply(mq.matches)
    mq.addEventListener('change', listener)
    mediaListeners.push({ mq, listener })
  }

  bindMedia(MOBILE_MAX_QUERY, (value) => {
    isMobile.value = value
    if (!value) sessions.closeDrawer()
  })
  bindMedia(COMPACT_MAX_QUERY, (value) => {
    isCompact.value = value
    if (!value) inspector.closeDrawer()
  })

  function onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeAllDrawers()
      return
    }
    if (event.key !== 'Tab') return
    const panel = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
    if (!panel) return
    const focusables = getFocusableElements(panel)
    if (focusables.length === 0) return
    const first = focusables[0] as HTMLElement
    const last = focusables[focusables.length - 1] as HTMLElement
    const current = document.activeElement
    if (event.shiftKey && current === first) {
      event.preventDefault()
      last.focus()
      return
    }
    if (!event.shiftKey && (current === last || current === panel)) {
      event.preventDefault()
      first.focus()
    }
  }

  function closeAllDrawers(): void {
    sessions.closeDrawer()
    inspector.closeDrawer()
  }

  function dispose(): void {
    for (const { mq, listener } of mediaListeners) {
      mq.removeEventListener('change', listener)
    }
    mediaListeners.length = 0
  }

  return { isMobile, isCompact, sessions, inspector, onPanelKeydown, closeAllDrawers, dispose }
}
