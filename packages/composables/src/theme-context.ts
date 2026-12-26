import {
  computed,
  effectScope,
  getCurrentScope,
  hasInjectionContext,
  inject,
  onScopeDispose,
  ref,
  watch,
  type ComputedRef,
} from 'vue'
import {
  FIT_THEME_ATTRIBUTE,
  FIT_THEME_STORAGE_KEY,
  type FitResolvedTheme,
  type FitThemeMode,
} from '@fit-internal/theme'
import { THEME_CONTEXT_KEY } from './keys'

/** 主题状态与操作（useTheme 返回值 / Provider 注入值）。 */
export interface ThemeState {
  /** 当前主题模式（只读）：light / dark / system。 */
  theme: ComputedRef<FitThemeMode>
  /** 解析后的生效主题（system 已解析为 light 或 dark）。 */
  resolvedTheme: ComputedRef<FitResolvedTheme>
  /** 生效主题是否为暗色。 */
  isDark: ComputedRef<boolean>
  /** 当前 OS 偏好解析结果（与用户选择无关）。 */
  systemTheme: ComputedRef<FitResolvedTheme>
  /** 设置主题模式并持久化用户选择。 */
  setTheme(mode: FitThemeMode): void
  /** 基于当前生效主题切换到对立的显式模式。 */
  toggleTheme(): void
  /** 停止响应式作用域：移除 matchMedia 监听并停止 DOM 同步。Provider 注入的上下文为无操作（根状态由 Provider 生命周期管理）。 */
  dispose(): void
}

/** createThemeContext 选项。 */
export interface ThemeContextOptions {
  /** 无持久化记录时的默认模式，默认 `system`。 */
  defaultTheme?: FitThemeMode
  /** localStorage 存储键，默认 `fit-theme`；多应用实例用不同键隔离。 */
  storageKey?: string
  /** 写入 data-fit-theme 的目标元素，默认 `document.documentElement`。 */
  target?: HTMLElement | null
  /** 是否持久化用户选择，默认 `true`。 */
  persist?: boolean
}

const MODES: readonly FitThemeMode[] = ['light', 'dark', 'system']

function isThemeMode(value: unknown): value is FitThemeMode {
  return typeof value === 'string' && (MODES as readonly string[]).includes(value)
}

/** SSR 安全地读取持久化选择；非法值视为无记录。 */
function readStoredTheme(storageKey: string): FitThemeMode | null {
  if (typeof window === 'undefined') return null
  try {
    const stored = window.localStorage.getItem(storageKey)
    return isThemeMode(stored) ? stored : null
  } catch {
    return null
  }
}

/**
 * 创建独立主题上下文（不依赖组件实例，SSR 安全）。
 * 每个上下文持有独立状态与 matchMedia 监听，支持多应用实例隔离；
 * 使用完毕必须调用 `dispose()`（组件内使用请优先 `useTheme()`，自动清理）。
 */
export function createThemeContext(options: ThemeContextOptions = {}): ThemeState {
  const { defaultTheme = 'system', storageKey = FIT_THEME_STORAGE_KEY, persist = true } = options
  const target =
    options.target ?? (typeof document !== 'undefined' ? document.documentElement : null)

  // 独立（detached）作用域：dispose 时统一停止 computed/watch/matchMedia 监听
  const scope = effectScope(true)
  const state = scope.run(() => {
    const mode = ref<FitThemeMode>(readStoredTheme(storageKey) ?? defaultTheme)
    const system = ref<FitResolvedTheme>('light')

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      system.value = mql.matches ? 'dark' : 'light'
      const onChange = (event: MediaQueryListEvent) => {
        system.value = event.matches ? 'dark' : 'light'
      }
      mql.addEventListener('change', onChange)
      onScopeDispose(() => mql.removeEventListener('change', onChange))
    }

    const theme = computed(() => mode.value)
    const systemTheme = computed(() => system.value)
    const resolvedTheme = computed<FitResolvedTheme>(() =>
      mode.value === 'system' ? system.value : mode.value,
    )
    const isDark = computed(() => resolvedTheme.value === 'dark')

    watch(
      resolvedTheme,
      (resolved) => {
        target?.setAttribute(FIT_THEME_ATTRIBUTE, resolved)
      },
      // 同步刷新：切换主题立即写入属性，避免一帧闪烁
      { immediate: true, flush: 'sync' },
    )

    function setTheme(next: FitThemeMode): void {
      mode.value = next
      if (persist && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(storageKey, next)
        } catch {
          // 隐私模式等存储不可用场景：静默降级为会话内状态
        }
      }
    }

    function toggleTheme(): void {
      setTheme(resolvedTheme.value === 'dark' ? 'light' : 'dark')
    }

    return { theme, resolvedTheme, isDark, systemTheme, setTheme, toggleTheme }
  })!

  return { ...state, dispose: () => scope.stop() }
}

/**
 * 获取当前主题上下文。
 * 有 Provider 注入时复用（跟随局部覆盖）；否则创建独立上下文，
 * 并随当前 effectScope（组件卸载）自动清理。
 */
export function useTheme(): ThemeState {
  if (hasInjectionContext()) {
    const injected = inject(THEME_CONTEXT_KEY, null)
    if (injected) return injected
  }
  const ctx = createThemeContext()
  if (getCurrentScope()) {
    onScopeDispose(() => ctx.dispose())
  }
  return ctx
}
