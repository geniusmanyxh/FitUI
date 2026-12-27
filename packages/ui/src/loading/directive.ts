import { watchEffect } from 'vue'
import type { VaporDirective } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useLocale } from '../locale'
import { nextZIndex, useScrollLock } from '../overlay/index'

// 静态 spin 指示器 SVG（与 spinner.vue spin 形态一致；指令不挂载组件树）
const SPINNER_SVG_HTML =
  '<svg class="fit-loading__indicator fit-loading__indicator--spin fit-loading__indicator--md" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="42 18"/>' +
  '</svg>'

/**
 * vLoading — Vapor 函数指令（ADR-005 第 4 节）。
 * 签名 (el, value?: () => boolean, argument?, modifiers?) => cleanup：
 * 内部自建 effect 读取 value() 响应式挂/卸遮罩；cleanup 停止 effect 并移除附加 DOM。
 * 无 value 时恒激活；fullscreen 修饰符挂 body + nextZIndex + 滚动锁 + teleportProps 主题继承。
 */
const loadingDirective: VaporDirective<HTMLElement, boolean | undefined, 'fullscreen'> = (
  el,
  value,
  _argument,
  modifiers,
) => {
  const config = useConfig()
  const { messages } = useLocale()
  const scrollLock = useScrollLock()
  const fullscreen = Boolean(modifiers?.fullscreen)
  let mask: HTMLElement | null = null
  let spinner: HTMLElement | null = null
  let originalPosition = ''

  function mountMask(label: string): void {
    if (mask) return
    mask = document.createElement('div')
    mask.className = 'fit-loading-mask'
    spinner = document.createElement('div')
    spinner.className = 'fit-loading__spinner'
    spinner.setAttribute('role', 'status')
    spinner.setAttribute('aria-live', 'polite')
    spinner.setAttribute('aria-label', label)
    spinner.innerHTML = SPINNER_SVG_HTML
    mask.appendChild(spinner)
    if (fullscreen) {
      mask.classList.add('fit-loading-mask--fullscreen')
      mask.style.zIndex = String(nextZIndex())
      const themed = config.teleportProps.value
      mask.setAttribute('data-fit-theme', themed['data-fit-theme'])
      for (const [key, val] of Object.entries(themed.style ?? {})) {
        mask.style.setProperty(key, val)
      }
      document.body.appendChild(mask)
      scrollLock.lock()
    } else {
      originalPosition = el.style.position
      // 已定位宿主保留原定位；static 宿主补 relative 以锚定覆盖遮罩
      if (!originalPosition) el.style.position = 'relative'
      el.setAttribute('aria-busy', 'true')
      el.appendChild(mask)
    }
  }

  function unmountMask(): void {
    if (!mask) return
    mask.remove()
    mask = null
    spinner = null
    if (fullscreen) {
      scrollLock.unlock()
    } else {
      el.style.position = originalPosition
      el.removeAttribute('aria-busy')
    }
  }

  const stop = watchEffect(() => {
    const active = value ? Boolean(value()) : true
    const label = messages.value.loading.text
    if (active) {
      mountMask(label)
      spinner!.setAttribute('aria-label', label)
    } else {
      unmountMask()
    }
  })

  return () => {
    stop()
    unmountMask()
  }
}

/**
 * 公开导出：VaporDirective 契约与宽松调用签名的交叉类型。
 * 生成器 full.ts 现对全部命名导出统一 app.component 注册（工具函数先例见 icon registerIcons），
 * 交叉签名在不改变 Vapor 指令调用契约的前提下通过该注册的类型检查；
 * 生成器按 v* 前缀走 app.directive 的改进建议见 C06 报告。
 */
export const vLoading = loadingDirective as VaporDirective<
  HTMLElement,
  boolean | undefined,
  'fullscreen'
> &
  ((...args: unknown[]) => (() => void) | void)
