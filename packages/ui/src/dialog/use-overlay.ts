import { onScopeDispose } from 'vue'

// Dialog/Drawer 共享浮层行为：稳定 ID、ESC 顶层栈、焦点圈定与还原。
// z-index 分配与滚动锁由冻结的 ../overlay/index 提供（ADR-005 第 2 节），本模块不重复实现。

let overlayId = 0

/** 模块级递增稳定 ID（禁实例 UID，同 form nextFormItemErrorId 先例）。 */
export function nextOverlayId(prefix: string): string {
  overlayId += 1
  return `${prefix}-${overlayId}`
}

interface EscapeEntry {
  onEscape: () => void
}

// 模块级 ESC 栈：仅最顶层浮层响应 Escape；栈空时移除全局监听。
const escapeStack: EscapeEntry[] = []

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return
  escapeStack[escapeStack.length - 1]?.onEscape()
}

/** ESC 顶层栈句柄：push 入栈 / pop 出栈（幂等），scope dispose 自动出栈。 */
export function useEscapeStack(onEscape: () => void): { push(): void; pop(): void } {
  const entry: EscapeEntry = { onEscape }
  let pushed = false

  function push(): void {
    if (pushed) return
    pushed = true
    if (escapeStack.length === 0) document.addEventListener('keydown', onDocumentKeydown)
    escapeStack.push(entry)
  }

  function pop(): void {
    if (!pushed) return
    pushed = false
    const index = escapeStack.indexOf(entry)
    if (index >= 0) escapeStack.splice(index, 1)
    if (escapeStack.length === 0) document.removeEventListener('keydown', onDocumentKeydown)
  }

  onScopeDispose(pop)
  return { push, pop }
}

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** 焦点圈定句柄：activate 记录并转移焦点，release 还原触发元素，onKeydown 处理 Tab 循环。 */
export function useFocusTrap(getContainer: () => HTMLElement | null): {
  activate(): void
  release(): void
  onKeydown(event: KeyboardEvent): void
} {
  let previous: HTMLElement | null = null

  function activate(): void {
    const container = getContainer()
    if (!container) return
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    container.focus()
  }

  function release(): void {
    previous?.focus()
    previous = null
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return
    const container = getContainer()
    if (!container) return
    const focusable = Array.from(
      container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter(
      (el) =>
        !el.hasAttribute('disabled') &&
        el.getAttribute('aria-hidden') !== 'true' &&
        // 隐藏域（如 FitSelect name 渲染的 input[type=hidden]）不可聚焦，不得进入圈定序列
        !(el instanceof HTMLInputElement && el.type === 'hidden'),
    )
    if (focusable.length === 0) {
      event.preventDefault()
      container.focus()
      return
    }
    const first = focusable[0]!
    const last = focusable[focusable.length - 1]!
    const active = document.activeElement
    if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    } else if (event.shiftKey && (active === first || active === container)) {
      event.preventDefault()
      last.focus()
    }
  }

  onScopeDispose(release)
  return { activate, release, onKeydown }
}
