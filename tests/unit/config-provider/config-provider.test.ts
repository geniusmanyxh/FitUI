import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FitSize, FitThemeMode } from '../../../packages/theme/src/index'
import { contrastRatio } from '../../../packages/theme/src/index'
import { createMockMatchMedia, type MockMatchMedia } from '../theme/mock-match-media'
import BasicHost from './basic-host.vue'
import Consumer from './consumer.vue'
import NestedHost from './nested-host.vue'
import TeleportHost from './teleport-host.vue'
import { cleanupHosts, mountHost } from './helpers'

interface BasicVm {
  theme: FitThemeMode | undefined
  size: FitSize | undefined
  primaryColor: string | undefined
  locale: string | undefined
  setTheme(mode: FitThemeMode): void
  toggleTheme(): void
  dispose(): void
}

interface NestedVm {
  outerTheme: FitThemeMode | undefined
  innerTheme: FitThemeMode | undefined
  innerSize: FitSize | undefined
  innerPrimary: string | undefined
  setTheme(mode: FitThemeMode): void
}

interface TeleportVm {
  theme: FitThemeMode | undefined
  primaryColor: string | undefined
}

let mm: MockMatchMedia

beforeEach(() => {
  mm = createMockMatchMedia(false)
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-fit-theme')
})

afterEach(() => {
  cleanupHosts()
  mm.restore()
})

function wrapperOf(host: HTMLElement): HTMLElement {
  return host.querySelector<HTMLElement>('.fit-config-provider')!
}

function text(host: HTMLElement, selector: string): string {
  return host.querySelector(selector)!.textContent!
}

describe('FitConfigProvider：渲染与注入', () => {
  it('渲染 display:contents 包装层并携带 data-fit-theme，注入默认配置', () => {
    const { host } = mountHost<BasicVm>(BasicHost)
    const wrapper = wrapperOf(host)
    expect(wrapper.getAttribute('data-fit-theme')).toBe('light')
    expect(text(host, '.consumer-size')).toBe('md')
    expect(text(host, '.consumer-locale')).toBe('zh-CN')
    expect(text(host, '.consumer-theme')).toBe('system')
    expect(text(host, '.consumer-resolved')).toBe('light')
    expect(text(host, '.consumer-dark')).toBe('false')
    expect(text(host, '.consumer-primary')).toBe('-')
    // CSS 产物检查：包装层不参与布局
    const here = dirname(fileURLToPath(import.meta.url))
    const css = readFileSync(
      resolve(here, '../../../packages/ui/src/config-provider/style/index.css'),
      'utf-8',
    )
    expect(css).toMatch(/\.fit-config-provider\s*\{[^}]*display:\s*contents/)
  })

  it('无 Provider 时 useConfig/useTheme 返回默认配置', () => {
    const { host } = mountHost<Record<string, never>>(Consumer)
    expect(text(host, '.consumer-size')).toBe('md')
    expect(text(host, '.consumer-locale')).toBe('zh-CN')
    expect(text(host, '.consumer-resolved')).toBe('light')
  })

  it('显式 props 覆盖 theme/size/locale/primaryColor 并注入', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'dark'
    vm.size = 'lg'
    vm.locale = 'en-US'
    vm.primaryColor = '#2dd4bf'
    await nextTick()
    expect(wrapperOf(host).getAttribute('data-fit-theme')).toBe('dark')
    expect(text(host, '.consumer-size')).toBe('lg')
    expect(text(host, '.consumer-locale')).toBe('en-US')
    expect(text(host, '.consumer-theme')).toBe('dark')
    expect(text(host, '.consumer-resolved')).toBe('dark')
    expect(text(host, '.consumer-dark')).toBe('true')
    expect(text(host, '.consumer-primary')).toBe('#2dd4bf')
  })

  it('theme prop 响应式更新，system 跟随 OS 变化', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'dark'
    await nextTick()
    expect(wrapperOf(host).getAttribute('data-fit-theme')).toBe('dark')
    vm.theme = 'system'
    await nextTick()
    expect(wrapperOf(host).getAttribute('data-fit-theme')).toBe('light')
    mm.setMatches(true)
    await nextTick()
    expect(wrapperOf(host).getAttribute('data-fit-theme')).toBe('dark')
    expect(text(host, '.consumer-resolved')).toBe('dark')
  })
})

describe('FitConfigProvider：品牌色派生', () => {
  it('命中色板：light 派生相邻阶与白色前景', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'light'
    vm.primaryColor = '#0F766E'
    await nextTick()
    const style = wrapperOf(host).style
    expect(style.getPropertyValue('--fit-color-primary')).toBe('#0f766e')
    expect(style.getPropertyValue('--fit-color-primary-hover')).toBe('#115e59')
    expect(style.getPropertyValue('--fit-color-primary-active')).toBe('#134e4a')
    expect(style.getPropertyValue('--fit-color-on-primary')).toBe('#ffffff')
  })

  it('命中色板：dark 派生提亮 hover 与深墨绿前景', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'dark'
    vm.primaryColor = '#2dd4bf'
    await nextTick()
    const style = wrapperOf(host).style
    expect(style.getPropertyValue('--fit-color-primary')).toBe('#2dd4bf')
    expect(style.getPropertyValue('--fit-color-primary-hover')).toBe('#5eead4')
    expect(style.getPropertyValue('--fit-color-primary-active')).toBe('#14b8a6')
    expect(style.getPropertyValue('--fit-color-on-primary')).toBe('#102421')
  })

  it('主题切换时品牌变量随生效主题重算', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'light'
    vm.primaryColor = '#0f766e'
    await nextTick()
    expect(wrapperOf(host).style.getPropertyValue('--fit-color-primary-hover')).toBe('#115e59')
    vm.theme = 'dark'
    await nextTick()
    const style = wrapperOf(host).style
    expect(style.getPropertyValue('--fit-color-primary-hover')).toBe('#0d9488')
    expect(style.getPropertyValue('--fit-color-primary-active')).toBe('#115e59')
  })

  it('未命中色板：HSL 派生且 on-primary 对比度 ≥4.5:1', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.theme = 'light'
    vm.primaryColor = '#8B5CF6'
    await nextTick()
    const style = wrapperOf(host).style
    const primary = style.getPropertyValue('--fit-color-primary')
    const hover = style.getPropertyValue('--fit-color-primary-hover')
    const active = style.getPropertyValue('--fit-color-primary-active')
    const onPrimary = style.getPropertyValue('--fit-color-on-primary')
    expect(primary).toBe('#8b5cf6')
    expect(hover).not.toBe(primary)
    expect(active).not.toBe(primary)
    expect(contrastRatio(primary, onPrimary)).toBeGreaterThanOrEqual(4.5)
  })

  it('未设置品牌色时不注入自定义变量', () => {
    const { host } = mountHost<BasicVm>(BasicHost)
    expect(wrapperOf(host).style.getPropertyValue('--fit-color-primary')).toBe('')
  })
})

describe('FitConfigProvider：嵌套覆盖与优先级', () => {
  function wrappers(host: HTMLElement): [HTMLElement, HTMLElement] {
    const all = host.querySelectorAll<HTMLElement>('.fit-config-provider')
    return [all[0]!, all[1]!]
  }

  it('内层未配置项继承外层 theme/size/locale', async () => {
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.outerTheme = 'dark'
    await nextTick()
    const [outer, inner] = wrappers(host)
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
    expect(inner.getAttribute('data-fit-theme')).toBe('dark')
    expect(text(host, '.inner-slot .consumer-theme')).toBe('dark')
    expect(text(host, '.inner-slot .consumer-size')).toBe('lg')
    expect(text(host, '.inner-slot .consumer-locale')).toBe('en-US')
    expect(text(host, '.inner-slot .consumer-resolved')).toBe('dark')
  })

  it('内层显式 theme 覆盖外层，外层不受影响', async () => {
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.outerTheme = 'dark'
    vm.innerTheme = 'light'
    await nextTick()
    const [outer, inner] = wrappers(host)
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
    expect(inner.getAttribute('data-fit-theme')).toBe('light')
    expect(text(host, '.outer-slot .consumer-resolved')).toBe('dark')
    expect(text(host, '.inner-slot .consumer-resolved')).toBe('light')
  })

  it('内层 system 跟随 OS，独立于外层显式配置', async () => {
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.outerTheme = 'dark'
    vm.innerTheme = 'system'
    await nextTick()
    const [outer, inner] = wrappers(host)
    expect(inner.getAttribute('data-fit-theme')).toBe('light')
    mm.setMatches(true)
    await nextTick()
    expect(inner.getAttribute('data-fit-theme')).toBe('dark')
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
    mm.setMatches(false)
    await nextTick()
    expect(inner.getAttribute('data-fit-theme')).toBe('light')
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
  })

  it('全局 setTheme 传播到所有未显式配置的 Provider 并持久化', async () => {
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.setTheme('dark')
    await nextTick()
    const [outer, inner] = wrappers(host)
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
    expect(inner.getAttribute('data-fit-theme')).toBe('dark')
    expect(window.localStorage.getItem('cp-nested')).toBe('dark')
  })

  it('优先级链：局部显式 > 上层 Provider > 全局用户设置 > OS 偏好', async () => {
    mm.setMatches(true)
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.innerTheme = 'light'
    vm.setTheme('dark')
    await nextTick()
    const [outer, inner] = wrappers(host)
    // 全局 dark 覆盖 OS；内层显式 light 覆盖全局
    expect(outer.getAttribute('data-fit-theme')).toBe('dark')
    expect(inner.getAttribute('data-fit-theme')).toBe('light')
    // 撤销内层显式 → 跟随全局
    vm.innerTheme = undefined
    await nextTick()
    expect(inner.getAttribute('data-fit-theme')).toBe('dark')
    // 上层显式 light 覆盖全局 dark，内层继续继承上层
    vm.outerTheme = 'light'
    await nextTick()
    expect(outer.getAttribute('data-fit-theme')).toBe('light')
    expect(inner.getAttribute('data-fit-theme')).toBe('light')
  })

  it('内层 size/primaryColor 覆盖外层，外层不泄漏品牌变量', async () => {
    const { vm, host } = mountHost<NestedVm>(NestedHost)
    vm.innerSize = 'sm'
    vm.innerPrimary = '#2dd4bf'
    await nextTick()
    const [outer, inner] = wrappers(host)
    expect(text(host, '.inner-slot .consumer-size')).toBe('sm')
    expect(text(host, '.outer-slot .consumer-size')).toBe('lg')
    expect(inner.style.getPropertyValue('--fit-color-primary')).toBe('#2dd4bf')
    expect(outer.style.getPropertyValue('--fit-color-primary')).toBe('')
    expect(text(host, '.inner-slot .consumer-primary')).toBe('#2dd4bf')
    expect(text(host, '.outer-slot .consumer-primary')).toBe('-')
  })
})

describe('FitConfigProvider：Teleport 浮层继承', () => {
  it('浮层根节点携带 Provider 主题属性与品牌变量', async () => {
    const { vm } = mountHost<TeleportVm>(TeleportHost)
    vm.primaryColor = '#2dd4bf'
    await nextTick()
    const overlay = document.body.querySelector<HTMLElement>('.overlay-root')!
    expect(overlay.getAttribute('data-fit-theme')).toBe('dark')
    expect(overlay.style.getPropertyValue('--fit-color-primary')).toBe('#2dd4bf')
    expect(overlay.style.getPropertyValue('--fit-color-primary-hover')).toBe('#5eead4')
  })

  it('主题切换时浮层属性与品牌变量响应式更新', async () => {
    const { vm } = mountHost<TeleportVm>(TeleportHost)
    vm.primaryColor = '#0f766e'
    await nextTick()
    const overlay = document.body.querySelector<HTMLElement>('.overlay-root')!
    expect(overlay.getAttribute('data-fit-theme')).toBe('dark')
    vm.theme = 'light'
    await nextTick()
    expect(overlay.getAttribute('data-fit-theme')).toBe('light')
    expect(overlay.style.getPropertyValue('--fit-color-primary-hover')).toBe('#115e59')
  })
})

describe('FitConfigProvider：持久化、清理与多实例隔离', () => {
  it('setTheme 持久化到 storageKey，重新挂载恢复用户选择', async () => {
    const first = mountHost<BasicVm>(BasicHost)
    first.vm.setTheme('dark')
    await nextTick()
    expect(window.localStorage.getItem('cp-basic')).toBe('dark')
    first.unmount()
    const second = mountHost<BasicVm>(BasicHost)
    expect(wrapperOf(second.host).getAttribute('data-fit-theme')).toBe('dark')
    expect(text(second.host, '.consumer-theme')).toBe('dark')
  })

  it('unmount 移除 matchMedia 监听', () => {
    const { unmount } = mountHost<BasicVm>(BasicHost)
    expect(mm.listenerCount()).toBe(1)
    unmount()
    expect(mm.listenerCount()).toBe(0)
  })

  it('嵌套 Provider 复用根状态，仅一个 matchMedia 监听', () => {
    mountHost<NestedVm>(NestedHost)
    expect(mm.listenerCount()).toBe(1)
  })

  it('消费者调用 dispose 不停掉全局监听（注入上下文为无操作）', async () => {
    const { vm, host } = mountHost<BasicVm>(BasicHost)
    vm.dispose()
    expect(mm.listenerCount()).toBe(1)
    mm.setMatches(true)
    await nextTick()
    expect(wrapperOf(host).getAttribute('data-fit-theme')).toBe('dark')
    expect(text(host, '.consumer-resolved')).toBe('dark')
  })

  it('双应用不同 storageKey 状态与持久化互相隔离', async () => {
    const a = mountHost<BasicVm>(BasicHost, { storageKey: 'cp-app-a' })
    const b = mountHost<BasicVm>(BasicHost, { storageKey: 'cp-app-b' })
    expect(mm.listenerCount()).toBe(2)
    a.vm.setTheme('dark')
    await nextTick()
    expect(wrapperOf(a.host).getAttribute('data-fit-theme')).toBe('dark')
    expect(wrapperOf(b.host).getAttribute('data-fit-theme')).toBe('light')
    expect(window.localStorage.getItem('cp-app-a')).toBe('dark')
    expect(window.localStorage.getItem('cp-app-b')).toBeNull()
  })
})
