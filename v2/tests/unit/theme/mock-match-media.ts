import { vi } from 'vitest'

type ChangeListener = (event: { matches: boolean }) => void

export interface MockMatchMedia {
  /** 模拟 OS 主题变化并派发 change 事件 */
  setMatches(matches: boolean): void
  /** 当前注册的 change 监听器数量（用于断言清理） */
  listenerCount(): number
  restore(): void
}

/** jsdom 未实现 matchMedia，此处提供可断言监听器清理的替身 */
export function createMockMatchMedia(initial: boolean): MockMatchMedia {
  let matches = initial
  const listeners = new Set<ChangeListener>()
  const mql = {
    get matches() {
      return matches
    },
    media: '(prefers-color-scheme: dark)',
    addEventListener(type: string, listener: ChangeListener) {
      if (type === 'change') listeners.add(listener)
    },
    removeEventListener(type: string, listener: ChangeListener) {
      if (type === 'change') listeners.delete(listener)
    },
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql),
  )
  return {
    setMatches(next: boolean) {
      matches = next
      for (const listener of listeners) listener({ matches })
    },
    listenerCount: () => listeners.size,
    restore() {
      vi.unstubAllGlobals()
    },
  }
}
