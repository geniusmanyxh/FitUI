import { computed } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitAvatar from '../avatar.vue'

const iconData = { viewBox: '0 0 24 24', body: '<path d="M5 13l4 4L19 7"/>' }

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-avatar')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function provideConfigSize(size: FitSize) {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => size),
      locale: computed(() => 'zh-CN'),
      primaryColor: computed(() => undefined),
      resolvedTheme: computed(() => 'light' as const),
      teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
    },
  }
}

describe('FitAvatar', () => {
  it('默认渲染：span 根节点、circle/md，default 插槽兜底', () => {
    const h = mountVapor(FitAvatar, { slots: { default: '占' } })
    const el = root(h.container)
    expect(el.tagName).toBe('SPAN')
    expect(el.classList.contains('fit-avatar--circle')).toBe(true)
    expect(el.classList.contains('fit-avatar--md')).toBe(true)
    expect(el.textContent).toContain('占')
    h.unmount()
  })

  it('src 渲染 img：alt 默认空串（装饰性）、object-fit 默认 cover', () => {
    const h = mountVapor(FitAvatar, { props: { src: 'https://example.com/a.png' } })
    const img = h.container.querySelector('img') as HTMLImageElement
    expect(img).not.toBeNull()
    expect(img.getAttribute('src')).toBe('https://example.com/a.png')
    expect(img.getAttribute('alt')).toBe('')
    expect(img.style.objectFit).toBe('cover')
    h.unmount()
  })

  it('srcSet/alt/fit 透传', () => {
    const h = mountVapor(FitAvatar, {
      props: {
        src: 'a.png',
        srcSet: 'a.png 1x, b.png 2x',
        alt: '用户头像',
        fit: 'contain',
      },
    })
    const img = h.container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('srcset')).toBe('a.png 1x, b.png 2x')
    expect(img.getAttribute('alt')).toBe('用户头像')
    expect(img.style.objectFit).toBe('contain')
    h.unmount()
  })

  it('回退链优先级：src > icon > text > default 插槽', () => {
    const h = mountVapor(FitAvatar, {
      props: { src: 'a.png', icon: iconData, text: '文' },
      slots: { default: '槽' },
    })
    expect(h.container.querySelector('img')).not.toBeNull()
    expect(h.container.querySelector('.fit-avatar__icon')).toBeNull()
    expect(h.container.textContent).not.toContain('文')
    h.unmount()
  })

  it('加载失败：发出 error 并回退到 text', async () => {
    const h = mountVapor(FitAvatar, { props: { src: 'bad.png', text: '回退' } })
    const img = h.container.querySelector('img') as HTMLImageElement
    img.dispatchEvent(new Event('error'))
    await h.rerender()
    expect(h.emitted().error).toHaveLength(1)
    expect(h.container.querySelector('img')).toBeNull()
    expect(h.container.textContent).toContain('回退')
    h.unmount()
  })

  it('加载失败回退到 icon（复用 FitIcon 渲染 svg）', async () => {
    const h = mountVapor(FitAvatar, { props: { src: 'bad.png', icon: iconData } })
    ;(h.container.querySelector('img') as HTMLImageElement).dispatchEvent(new Event('error'))
    await h.rerender()
    const icon = h.container.querySelector('.fit-avatar__icon')
    expect(icon).not.toBeNull()
    expect(icon?.querySelector('svg')).not.toBeNull()
    h.unmount()
  })

  it('icon 直接渲染（无 src）', () => {
    const h = mountVapor(FitAvatar, { props: { icon: iconData } })
    expect(h.container.querySelector('.fit-avatar__icon svg')).not.toBeNull()
    h.unmount()
  })

  it('src 变化重置错误态：新 src 重新渲染 img', async () => {
    const h = mountVapor(FitAvatar, { props: { src: 'bad.png', text: '回退' } })
    ;(h.container.querySelector('img') as HTMLImageElement).dispatchEvent(new Event('error'))
    await h.rerender()
    expect(h.container.querySelector('img')).toBeNull()
    await h.setProps({ src: 'good.png' })
    const img = h.container.querySelector('img') as HTMLImageElement
    expect(img).not.toBeNull()
    expect(img.getAttribute('src')).toBe('good.png')
    h.unmount()
  })

  it('text 回退渲染文字', () => {
    const h = mountVapor(FitAvatar, { props: { text: '张三' } })
    expect(h.container.querySelector('.fit-avatar__text')?.textContent).toBe('张三')
    h.unmount()
  })

  it('shape square 类切换', async () => {
    const h = mountVapor(FitAvatar, { props: { shape: 'square' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-avatar--square')).toBe(true)
    await h.setProps({ shape: 'circle' })
    expect(el.classList.contains('fit-avatar--circle')).toBe(true)
    h.unmount()
  })

  it('数字 size：width/height 像素值，fontSize 为一半', () => {
    const h = mountVapor(FitAvatar, { props: { size: 50 } })
    const el = root(h.container)
    expect(el.style.width).toBe('50px')
    expect(el.style.height).toBe('50px')
    expect(el.style.fontSize).toBe('25px')
    h.unmount()
  })

  it('预设尺寸档位 sm/lg 类切换（数字 size 不加档位类）', async () => {
    const h = mountVapor(FitAvatar, { props: { size: 'sm' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-avatar--sm')).toBe(true)
    await h.setProps({ size: 'lg' })
    expect(el.classList.contains('fit-avatar--lg')).toBe(true)
    await h.setProps({ size: 40 })
    expect(el.classList.contains('fit-avatar--lg')).toBe(false)
    expect(el.style.width).toBe('40px')
    h.unmount()
  })

  it('尺寸继承 ConfigProvider（无显式 size 时）', () => {
    const h = mountVapor(FitAvatar, { slots: { default: '占' }, provide: provideConfigSize('lg') })
    const el = root(h.container)
    expect(el.classList.contains('fit-avatar--lg')).toBe(true)
    expect(el.classList.contains('fit-avatar--md')).toBe(false)
    h.unmount()
  })

  it('显式数字 size 优先于 ConfigProvider（不加档位类）', () => {
    const h = mountVapor(FitAvatar, { props: { size: 40 }, provide: provideConfigSize('lg') })
    const el = root(h.container)
    expect(el.classList.contains('fit-avatar--lg')).toBe(false)
    expect(el.style.width).toBe('40px')
    h.unmount()
  })

  it('click 事件携带原生 MouseEvent', () => {
    const h = mountVapor(FitAvatar, { props: { text: '点' } })
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })
})
