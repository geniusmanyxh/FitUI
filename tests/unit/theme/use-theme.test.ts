import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import {
  createThemeContext,
  useTheme,
  type ThemeState,
} from '../../../packages/composables/src/index'
import { FIT_THEME_ATTRIBUTE, FIT_THEME_STORAGE_KEY } from '../../../packages/theme/src/index'
import { createMockMatchMedia, type MockMatchMedia } from './mock-match-media'

let mm: MockMatchMedia
let target: HTMLElement
const created: ThemeState[] = []

function makeContext(options: Parameters<typeof createThemeContext>[0] = {}): ThemeState {
  const ctx = createThemeContext({ target, storageKey: 'test-theme', ...options })
  created.push(ctx)
  return ctx
}

beforeEach(() => {
  mm = createMockMatchMedia(false)
  window.localStorage.clear()
  target = document.createElement('div')
  document.body.appendChild(target)
})

afterEach(() => {
  for (const ctx of created.splice(0)) ctx.dispose()
  mm.restore()
  target.remove()
})

describe('useTheme/createThemeContext：三模式解析', () => {
  it('light/dark 显式模式直接解析', () => {
    const ctx = makeContext({ defaultTheme: 'light' })
    expect(ctx.theme.value).toBe('light')
    expect(ctx.resolvedTheme.value).toBe('light')
    expect(ctx.isDark.value).toBe(false)
    ctx.setTheme('dark')
    expect(ctx.resolvedTheme.value).toBe('dark')
    expect(ctx.isDark.value).toBe(true)
  })

  it('system 模式跟随 OS 偏好', () => {
    mm.setMatches(true)
    const ctx = makeContext({ defaultTheme: 'system' })
    expect(ctx.theme.value).toBe('system')
    expect(ctx.resolvedTheme.value).toBe('dark')
  })

  it('OS 变化时 system 模式实时响应，显式模式不受影响', () => {
    const sys = makeContext({ defaultTheme: 'system' })
    const explicit = makeContext({ defaultTheme: 'light' })
    mm.setMatches(true)
    expect(sys.resolvedTheme.value).toBe('dark')
    expect(explicit.resolvedTheme.value).toBe('light')
    mm.setMatches(false)
    expect(sys.resolvedTheme.value).toBe('light')
  })

  it('toggleTheme 基于当前生效主题切换到对立显式模式', () => {
    mm.setMatches(true)
    const ctx = makeContext({ defaultTheme: 'system' })
    expect(ctx.resolvedTheme.value).toBe('dark')
    ctx.toggleTheme()
    expect(ctx.theme.value).toBe('light')
    expect(ctx.resolvedTheme.value).toBe('light')
    ctx.toggleTheme()
    expect(ctx.theme.value).toBe('dark')
  })
})

describe('useTheme/createThemeContext：DOM 属性与持久化', () => {
  it('resolvedTheme 写入目标元素 data-fit-theme 并随切换更新', () => {
    const ctx = makeContext({ defaultTheme: 'light' })
    expect(target.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('light')
    ctx.setTheme('dark')
    expect(target.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
    mm.setMatches(true)
    ctx.setTheme('system')
    expect(target.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
  })

  it('setTheme 持久化到 localStorage，新上下文恢复用户选择', () => {
    const ctx = makeContext({ defaultTheme: 'light', storageKey: 'persist-theme' })
    ctx.setTheme('dark')
    expect(window.localStorage.getItem('persist-theme')).toBe('dark')
    const restored = makeContext({ defaultTheme: 'system', storageKey: 'persist-theme' })
    expect(restored.theme.value).toBe('dark')
    expect(restored.resolvedTheme.value).toBe('dark')
  })

  it('非法存储值回退 defaultTheme；persist=false 不写入', () => {
    window.localStorage.setItem('bad-theme', 'banana')
    const ctx = makeContext({ defaultTheme: 'light', storageKey: 'bad-theme' })
    expect(ctx.theme.value).toBe('light')
    const noPersist = makeContext({ storageKey: 'no-persist', persist: false })
    noPersist.setTheme('dark')
    expect(window.localStorage.getItem('no-persist')).toBeNull()
  })

  it('默认目标为 document.documentElement，默认存储键为 fit-theme', () => {
    const ctx = makeContext({ target: undefined, storageKey: undefined, defaultTheme: 'dark' })
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
    ctx.setTheme('light')
    expect(window.localStorage.getItem(FIT_THEME_STORAGE_KEY)).toBe('light')
    document.documentElement.removeAttribute(FIT_THEME_ATTRIBUTE)
  })
})

describe('useTheme/createThemeContext：清理、SSR 与多实例隔离', () => {
  it('dispose 移除 matchMedia 监听且停止 DOM 同步', () => {
    const ctx = makeContext({ defaultTheme: 'system' })
    expect(mm.listenerCount()).toBe(1)
    ctx.dispose()
    expect(mm.listenerCount()).toBe(0)
    target.setAttribute(FIT_THEME_ATTRIBUTE, 'sentinel')
    mm.setMatches(true)
    expect(ctx.resolvedTheme.value).toBe('light')
    expect(target.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('sentinel')
  })

  it('两个上下文状态互不影响（多应用实例隔离）', () => {
    const a = makeContext({ defaultTheme: 'light', storageKey: 'app-a' })
    const b = makeContext({ defaultTheme: 'light', storageKey: 'app-b' })
    a.setTheme('dark')
    expect(a.resolvedTheme.value).toBe('dark')
    expect(b.resolvedTheme.value).toBe('light')
    expect(window.localStorage.getItem('app-a')).toBe('dark')
    expect(window.localStorage.getItem('app-b')).toBeNull()
  })

  it('SSR（无 window/document）不抛错且模式解析可用', () => {
    vi.stubGlobal('window', undefined)
    vi.stubGlobal('document', undefined)
    const ctx = createThemeContext({ defaultTheme: 'system' })
    expect(ctx.resolvedTheme.value).toBe('light')
    ctx.setTheme('dark')
    expect(ctx.resolvedTheme.value).toBe('dark')
    expect(ctx.isDark.value).toBe(true)
    ctx.dispose()
    vi.unstubAllGlobals()
  })

  it('useTheme 在无 Provider 时创建独立上下文并随 effectScope 清理', () => {
    const scope = effectScope(true)
    let ctx!: ReturnType<typeof useTheme>
    scope.run(() => {
      ctx = useTheme()
    })
    expect(mm.listenerCount()).toBe(1)
    expect(ctx.resolvedTheme.value).toBe('light')
    ctx.setTheme('dark')
    expect(ctx.resolvedTheme.value).toBe('dark')
    scope.stop()
    expect(mm.listenerCount()).toBe(0)
    document.documentElement.removeAttribute(FIT_THEME_ATTRIBUTE)
    window.localStorage.removeItem(FIT_THEME_STORAGE_KEY)
  })
})

describe('useTheme 边界补充（E02）', () => {
  it('localStorage 读取抛错时静默回退 defaultTheme', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked')
    })
    try {
      const ctx = makeContext({ defaultTheme: 'dark' })
      expect(ctx.theme.value).toBe('dark')
      expect(ctx.resolvedTheme.value).toBe('dark')
    } finally {
      spy.mockRestore()
    }
  })

  it('无当前 effectScope 时 useTheme 返回可用上下文且可手动 dispose', () => {
    const ctx = useTheme()
    expect(ctx.theme.value).toBe('system')
    ctx.setTheme('dark')
    expect(ctx.resolvedTheme.value).toBe('dark')
    expect(() => ctx.dispose()).not.toThrow()
    document.documentElement.removeAttribute(FIT_THEME_ATTRIBUTE)
  })
})
