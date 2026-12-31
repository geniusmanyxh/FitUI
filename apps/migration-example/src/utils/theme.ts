import type { ThemeMode } from '../types'

/** 主题持久化 localStorage 键（与 FitConfigProvider 默认 storageKey 一致）。 */
export const THEME_STORAGE_KEY = 'fit-theme'

/** 最小存储接口（便于测试注入与异常兜底）。 */
export interface ThemeStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function isThemeMode(value: string | null | undefined): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

/** 解析初始主题：?theme 优先于 localStorage，存储不可用或值非法时回落 light。 */
export function resolveInitialTheme(search: string, storage: ThemeStorage | null): ThemeMode {
  try {
    const param = new URLSearchParams(search).get('theme')
    if (isThemeMode(param)) return param
  } catch {
    // search 解析失败时回落存储值
  }
  try {
    const stored = storage?.getItem(THEME_STORAGE_KEY)
    if (isThemeMode(stored)) return stored
  } catch {
    // 存储不可用时回落亮色
  }
  return 'light'
}

/** 持久化主题；存储缺失或写入异常返回 false，不向上抛出。 */
export function persistTheme(storage: ThemeStorage | null, theme: ThemeMode): boolean {
  if (!storage) return false
  try {
    storage.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}
