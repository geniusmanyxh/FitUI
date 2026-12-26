import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  FIT_THEME_ATTRIBUTE,
  FIT_THEME_STORAGE_KEY,
  createThemeInitScript,
} from '../../../packages/theme/src/index'
import { createMockMatchMedia, type MockMatchMedia } from './mock-match-media'

let mm: MockMatchMedia

beforeEach(() => {
  mm = createMockMatchMedia(false)
  window.localStorage.clear()
  document.documentElement.removeAttribute(FIT_THEME_ATTRIBUTE)
})

afterEach(() => {
  mm.restore()
})

function runInitScript() {
  // 模拟浏览器在 <head> 中执行内联脚本
  new Function(createThemeInitScript())()
}

describe('theme：首屏防闪烁内联脚本', () => {
  it('常量定义：属性名与存储键', () => {
    expect(FIT_THEME_ATTRIBUTE).toBe('data-fit-theme')
    expect(FIT_THEME_STORAGE_KEY).toBe('fit-theme')
  })

  it('无存储时 system 跟随 OS（亮）', () => {
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('light')
  })

  it('无存储时 system 跟随 OS（暗）', () => {
    mm.setMatches(true)
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
  })

  it('存储 light/dark 优先于 OS', () => {
    mm.setMatches(true)
    window.localStorage.setItem(FIT_THEME_STORAGE_KEY, 'light')
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('light')

    window.localStorage.setItem(FIT_THEME_STORAGE_KEY, 'dark')
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
  })

  it('存储 system 显式跟随 OS', () => {
    mm.setMatches(true)
    window.localStorage.setItem(FIT_THEME_STORAGE_KEY, 'system')
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
  })

  it('非法存储值回退 system', () => {
    window.localStorage.setItem(FIT_THEME_STORAGE_KEY, 'banana')
    runInitScript()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('light')
  })

  it('支持自定义存储键', () => {
    window.localStorage.setItem('app-a-theme', 'dark')
    new Function(createThemeInitScript({ storageKey: 'app-a-theme' }))()
    expect(document.documentElement.getAttribute(FIT_THEME_ATTRIBUTE)).toBe('dark')
  })
})
