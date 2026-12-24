import { computed, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitLoading from '../loading.vue'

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

describe('FitLoading', () => {
  it('text 文案渲染 + role=status（旧用例 1）', () => {
    const h = mountVapor(FitLoading, { props: { text: 'Loading...' } })
    const spinner = h.container.querySelector('.fit-loading__spinner')
    expect(spinner).not.toBeNull()
    expect(spinner?.getAttribute('role')).toBe('status')
    expect(spinner?.getAttribute('aria-live')).toBe('polite')
    expect(h.container.querySelector('.fit-loading__text')?.textContent).toBe('Loading...')
    h.unmount()
  })

  it('size 档位：sm/md/lg 指示器类名（旧 small/medium/large 改名，旧用例 2）', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const h = mountVapor(FitLoading, { props: { size } })
      expect(
        h.container.querySelector(`.fit-loading__indicator--${size}`),
        `size=${size}`,
      ).not.toBeNull()
      h.unmount()
    }
    // 默认 md
    const d = mountVapor(FitLoading)
    expect(d.container.querySelector('.fit-loading__indicator--md')).not.toBeNull()
    d.unmount()
  })

  it('type 变体：spin/pulse/dots 指示器类名（旧用例 3）', () => {
    for (const type of ['spin', 'pulse', 'dots'] as const) {
      const h = mountVapor(FitLoading, { props: { type } })
      expect(
        h.container.querySelector(`.fit-loading__indicator--${type}`),
        `type=${type}`,
      ).not.toBeNull()
      h.unmount()
    }
    // 默认 spin
    const d = mountVapor(FitLoading)
    expect(d.container.querySelector('.fit-loading__indicator--spin')).not.toBeNull()
    d.unmount()
  })

  it('无 text：不渲染文本节点，aria-label 兜底（旧用例 4）', () => {
    const h = mountVapor(FitLoading)
    expect(h.container.querySelector('.fit-loading__text')).toBeNull()
    expect(h.container.querySelector('.fit-loading__spinner')?.getAttribute('aria-label')).toBe(
      '加载中',
    )
    h.unmount()
    const h2 = mountVapor(FitLoading, { props: { text: '加载中…' } })
    expect(h2.container.querySelector('.fit-loading__spinner')?.hasAttribute('aria-label')).toBe(
      false,
    )
    h2.unmount()
  })

  it('独立形态：loading=false 不渲染，切换响应式生效，attrs 透传', async () => {
    const h = mountVapor(FitLoading, {
      props: { loading: false },
      attrs: { 'data-testid': 'standalone' },
    })
    expect(h.container.querySelector('.fit-loading')).toBeNull()
    await h.setProps({ loading: true })
    const root = h.container.querySelector<HTMLElement>('.fit-loading')
    expect(root).not.toBeNull()
    expect(root!.getAttribute('data-testid')).toBe('standalone')
    await h.setProps({ loading: false })
    expect(h.container.querySelector('.fit-loading')).toBeNull()
    h.unmount()
  })

  it('覆盖容器形态：default 插槽包裹 relative 容器，loading 切换覆盖层', async () => {
    const h = mountVapor(FitLoading, {
      props: { text: '加载中…' },
      slots: { default: '业务内容' },
    })
    const container = h.container.querySelector<HTMLElement>('.fit-loading-container')
    expect(container).not.toBeNull()
    expect(container!.textContent).toContain('业务内容')
    expect(container!.querySelector('.fit-loading--cover')).not.toBeNull()
    expect(container!.querySelector('.fit-loading__text')?.textContent).toBe('加载中…')
    // 覆盖容器忙碌态与指令形态对齐（aria-busy）
    expect(container!.getAttribute('aria-busy')).toBe('true')
    await h.setProps({ loading: false })
    expect(container!.textContent).toContain('业务内容')
    expect(container!.querySelector('.fit-loading--cover')).toBeNull()
    expect(container!.hasAttribute('aria-busy')).toBe(false)
    h.unmount()
  })

  it('fullscreen：Teleport body + 主题继承 + nextZIndex + lock 滚动锁', async () => {
    document.body.style.overflow = 'scroll'
    const h = mountVapor(FitLoading, {
      props: { fullscreen: true, lock: true, text: '加载中…' },
      provide: darkConfig(),
    })
    await nextTick()
    const root = document.querySelector<HTMLElement>('.fit-loading--fullscreen')
    expect(root).not.toBeNull()
    expect(document.body.contains(root)).toBe(true)
    expect(h.container.contains(root)).toBe(false)
    expect(root!.getAttribute('data-fit-theme')).toBe('dark')
    expect(root!.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    expect(Number(root!.style.zIndex)).toBeGreaterThanOrEqual(2001)
    expect(document.body.style.overflow).toBe('hidden')
    await h.setProps({ loading: false })
    expect(document.querySelector('.fit-loading--fullscreen')).toBeNull()
    expect(document.body.style.overflow).toBe('scroll')
    await h.setProps({ loading: true })
    await nextTick()
    expect(
      Number(document.querySelector<HTMLElement>('.fit-loading--fullscreen')!.style.zIndex),
    ).toBeGreaterThan(Number(root!.style.zIndex))
    // 卸载时自动解锁（scope dispose）
    h.unmount()
    expect(document.body.style.overflow).toBe('scroll')
    document.body.style.overflow = ''
  })

  it('fullscreen 但 lock=false 不锁滚动', async () => {
    const h = mountVapor(FitLoading, { props: { fullscreen: true } })
    await nextTick()
    expect(document.querySelector('.fit-loading--fullscreen')).not.toBeNull()
    expect(document.body.style.overflow).toBe('')
    h.unmount()
  })
})
