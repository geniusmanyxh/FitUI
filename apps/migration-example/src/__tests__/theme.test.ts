// R05 迁移参考应用：主题初始化与持久化单测（?theme 优先、localStorage 回落、存储异常兜底）。
import { describe, expect, it } from 'vitest'
import {
  persistTheme,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  type ThemeStorage,
} from '../utils/theme'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  const storage: ThemeStorage & { data: Record<string, string> } = {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value
    },
  }
  return storage
}

const throwingStorage: ThemeStorage = {
  getItem: () => {
    throw new Error('storage unavailable')
  },
  setItem: () => {
    throw new Error('storage unavailable')
  },
}

describe('主题初始化：?theme 优先于 localStorage', () => {
  it('存储键固定为 fit-theme', () => {
    expect(THEME_STORAGE_KEY).toBe('fit-theme')
  })

  it('?theme=dark / light 覆盖已存储主题，非法参数回落存储值', () => {
    expect(resolveInitialTheme('?theme=dark', memoryStorage({ 'fit-theme': 'light' }))).toBe('dark')
    expect(resolveInitialTheme('?theme=light', memoryStorage({ 'fit-theme': 'dark' }))).toBe(
      'light',
    )
    expect(resolveInitialTheme('?theme=blue', memoryStorage({ 'fit-theme': 'dark' }))).toBe('dark')
    expect(resolveInitialTheme('?foo=1', memoryStorage({ 'fit-theme': 'dark' }))).toBe('dark')
  })

  it('无参数与无存储回落 light；存储非法值回落 light；空存储对象回落 light', () => {
    expect(resolveInitialTheme('', null)).toBe('light')
    expect(resolveInitialTheme('', memoryStorage())).toBe('light')
    expect(resolveInitialTheme('', memoryStorage({ 'fit-theme': 'sepia' }))).toBe('light')
    expect(resolveInitialTheme('?theme=light', null)).toBe('light')
  })

  it('存储读取抛错时兜底 light，但显式 ?theme 仍生效', () => {
    expect(resolveInitialTheme('', throwingStorage)).toBe('light')
    expect(resolveInitialTheme('?theme=dark', throwingStorage)).toBe('dark')
  })
})

describe('主题持久化', () => {
  it('写入 fit-theme 键并返回 true', () => {
    const storage = memoryStorage()
    expect(persistTheme(storage, 'dark')).toBe(true)
    expect(storage.data['fit-theme']).toBe('dark')
    expect(persistTheme(storage, 'light')).toBe(true)
    expect(storage.data['fit-theme']).toBe('light')
  })

  it('存储缺失或写入抛错时返回 false，不向上抛出', () => {
    expect(persistTheme(null, 'dark')).toBe(false)
    expect(persistTheme(throwingStorage, 'dark')).toBe(false)
  })
})
