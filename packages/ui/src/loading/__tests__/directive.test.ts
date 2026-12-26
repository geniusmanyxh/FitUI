import { computed, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import DirectiveHost from './directive-host.vue'

/** vLoading 为 Vapor 函数指令：真实模板编译（v-loading / v-loading.fullscreen / 无 value）。 */

function fullscreenMask(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.fit-loading-mask--fullscreen')
}

function darkConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => 'md' as const),
      teleportProps: computed(() => ({
        'data-fit-theme': 'dark' as const,
        style: { '--fit-color-primary': '#123456' },
      })),
    },
  }
}

describe('vLoading 指令', () => {
  it('容器模式：附加遮罩 + aria-busy + position relative；无 value 恒激活', async () => {
    const h = mountVapor(DirectiveHost, { props: { active: true } })
    await nextTick()
    const container = h.container.querySelector<HTMLElement>('[data-testid="host-container"]')!
    expect(container.querySelector('.fit-loading-mask')).not.toBeNull()
    expect(container.getAttribute('aria-busy')).toBe('true')
    expect(container.style.position).toBe('relative')
    const staticHost = h.container.querySelector<HTMLElement>('[data-testid="host-static"]')!
    expect(staticHost.querySelector('.fit-loading-mask')).not.toBeNull()
    h.unmount()
  })

  it('fullscreen 修饰符：遮罩挂 body + nextZIndex + 滚动锁', async () => {
    document.body.style.overflow = 'scroll'
    const h = mountVapor(DirectiveHost, { props: { active: true } })
    await nextTick()
    const mask = fullscreenMask()
    expect(mask).not.toBeNull()
    expect(mask!.parentElement).toBe(document.body)
    expect(Number(mask!.style.zIndex)).toBeGreaterThanOrEqual(2001)
    expect(document.body.style.overflow).toBe('hidden')
    h.unmount()
    expect(document.body.style.overflow).toBe('scroll')
    document.body.style.overflow = ''
  })

  it('响应式切换：false 移除遮罩/还原 position/aria-busy/滚动锁，true 重新挂载且层级递增', async () => {
    const h = mountVapor(DirectiveHost, { props: { active: true } })
    await nextTick()
    const z1 = Number(fullscreenMask()!.style.zIndex)
    const container = h.container.querySelector<HTMLElement>('[data-testid="host-container"]')!
    await h.setProps({ active: false })
    expect(container.querySelector('.fit-loading-mask')).toBeNull()
    expect(container.hasAttribute('aria-busy')).toBe(false)
    expect(container.style.position).toBe('')
    expect(fullscreenMask()).toBeNull()
    expect(document.body.style.overflow).toBe('')
    // 无 value 的静态宿主不受 model 影响
    expect(
      h.container.querySelector('[data-testid="host-static"] .fit-loading-mask'),
    ).not.toBeNull()
    await h.setProps({ active: true })
    expect(container.querySelector('.fit-loading-mask')).not.toBeNull()
    expect(Number(fullscreenMask()!.style.zIndex)).toBeGreaterThan(z1)
    h.unmount()
  })

  it('fullscreen 主题继承：绑定 teleportProps（data-fit-theme + 品牌变量）', async () => {
    const h = mountVapor(DirectiveHost, { props: { active: true }, provide: darkConfig() })
    await nextTick()
    const mask = fullscreenMask()!
    expect(mask.getAttribute('data-fit-theme')).toBe('dark')
    expect(mask.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    h.unmount()
  })

  it('已定位宿主：保留原 inline position，关闭后还原', async () => {
    const h = mountVapor(DirectiveHost, { props: { active: true } })
    await nextTick()
    const positioned = h.container.querySelector<HTMLElement>('[data-testid="host-positioned"]')!
    expect(positioned.style.position).toBe('absolute')
    expect(positioned.querySelector('.fit-loading-mask')).not.toBeNull()
    await h.setProps({ active: false })
    expect(positioned.style.position).toBe('absolute')
    h.unmount()
  })

  it('激活态卸载：cleanup 移除 body 遮罩并恢复滚动锁', async () => {
    document.body.style.overflow = 'auto'
    const h = mountVapor(DirectiveHost, { props: { active: true } })
    await nextTick()
    expect(fullscreenMask()).not.toBeNull()
    expect(document.body.style.overflow).toBe('hidden')
    h.unmount()
    expect(fullscreenMask()).toBeNull()
    expect(document.body.style.overflow).toBe('auto')
    document.body.style.overflow = ''
  })
})
