import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSkeleton from '../skeleton.vue'

describe('FitSkeleton', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('默认渲染：loading=true 显示骨架，text 修饰类', () => {
    const h = mountVapor(FitSkeleton)
    const el = h.container.querySelector('.fit-skeleton')
    expect(el).not.toBeNull()
    expect(el?.classList.contains('fit-skeleton--text')).toBe(true)
    h.unmount()
  })

  it('loading=false 且无默认插槽时不渲染骨架', () => {
    const h = mountVapor(FitSkeleton, { props: { loading: false } })
    expect(h.container.querySelector('.fit-skeleton')).toBeNull()
    h.unmount()
  })

  it('type 变体：image / custom 修饰类', async () => {
    const h = mountVapor(FitSkeleton, { props: { type: 'image' } })
    const el = h.container.querySelector('.fit-skeleton') as HTMLElement
    expect(el.classList.contains('fit-skeleton--image')).toBe(true)
    await h.setProps({ type: 'custom' })
    expect(el.classList.contains('fit-skeleton--custom')).toBe(true)
    expect(h.container.querySelector('.fit-skeleton__content')).not.toBeNull()
    h.unmount()
  })

  it('rows 属性控制段落行数', () => {
    const h = mountVapor(FitSkeleton, { props: { rows: 5 } })
    expect(h.container.querySelectorAll('.fit-skeleton__paragraph-item')).toHaveLength(5)
    h.unmount()
  })

  it('animated 开关控制动画修饰类', async () => {
    const h = mountVapor(FitSkeleton, { props: { animated: true } })
    const el = h.container.querySelector('.fit-skeleton') as HTMLElement
    expect(el.classList.contains('fit-skeleton--animated')).toBe(true)
    await h.setProps({ animated: false })
    expect(el.classList.contains('fit-skeleton--animated')).toBe(false)
    h.unmount()
  })

  it('avatar 属性在 image 形态下渲染头像占位', () => {
    const h = mountVapor(FitSkeleton, { props: { type: 'image', avatar: true } })
    expect(h.container.querySelector('.fit-skeleton__avatar')).not.toBeNull()
    expect(h.container.querySelector('.fit-skeleton__image-content')).not.toBeNull()
    h.unmount()
  })

  it('title=false 且 paragraph=false 时不渲染标题与段落', () => {
    const h = mountVapor(FitSkeleton, { props: { title: false, paragraph: false } })
    expect(h.container.querySelector('.fit-skeleton__title')).toBeNull()
    expect(h.container.querySelector('.fit-skeleton__paragraph')).toBeNull()
    h.unmount()
  })

  it('active 开关控制 is-active 状态类', async () => {
    const h = mountVapor(FitSkeleton, { props: { active: true } })
    const el = h.container.querySelector('.fit-skeleton') as HTMLElement
    expect(el.classList.contains('is-active')).toBe(true)
    await h.setProps({ active: false })
    expect(el.classList.contains('is-active')).toBe(false)
    h.unmount()
  })

  it('loading=false 时默认插槽内容包裹在 fit-skeleton 容器内', () => {
    const h = mountVapor(FitSkeleton, {
      props: { loading: false },
      slots: { default: '实际内容' },
    })
    const el = h.container.querySelector('.fit-skeleton')
    expect(el?.textContent).toContain('实际内容')
    expect(el?.classList.contains('fit-skeleton--text')).toBe(false)
    h.unmount()
  })

  it('template 插槽替换默认骨架形态', () => {
    const h = mountVapor(FitSkeleton, { slots: { template: '自定义模板' } })
    const el = h.container.querySelector('.fit-skeleton')
    expect(el?.textContent).toContain('自定义模板')
    expect(el?.querySelector('.fit-skeleton__paragraph')).toBeNull()
    h.unmount()
  })

  it('点击发出 click 事件并携带原生事件对象', () => {
    const h = mountVapor(FitSkeleton)
    ;(h.container.querySelector('.fit-skeleton') as HTMLElement).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('加载态 aria-busy；内容态容器 aria-live 且无 aria-busy', async () => {
    const h = mountVapor(FitSkeleton, { slots: { default: '内容' } })
    const el = h.container.querySelector('.fit-skeleton') as HTMLElement
    expect(el.getAttribute('aria-busy')).toBe('true')
    await h.setProps({ loading: false })
    const content = h.container.querySelector('.fit-skeleton') as HTMLElement
    expect(content.getAttribute('aria-busy')).toBeNull()
    expect(content.getAttribute('aria-live')).toBe('polite')
    h.unmount()
  })

  it('throttle 延迟显示骨架；延迟期间取消 loading 则不再显示', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitSkeleton, { props: { throttle: 200 } })
    expect(h.container.querySelector('.fit-skeleton')).toBeNull()
    vi.advanceTimersByTime(200)
    await h.rerender()
    expect(h.container.querySelector('.fit-skeleton')).not.toBeNull()

    await h.setProps({ loading: false })
    expect(h.container.querySelector('.fit-skeleton')).toBeNull()
    await h.setProps({ loading: true })
    expect(h.container.querySelector('.fit-skeleton')).toBeNull()
    await h.setProps({ loading: false })
    vi.advanceTimersByTime(400)
    await h.rerender()
    expect(h.container.querySelector('.fit-skeleton')).toBeNull()
    h.unmount()
  })

  it('卸载时清理 throttle 定时器', () => {
    vi.useFakeTimers()
    const h = mountVapor(FitSkeleton, { props: { throttle: 200 } })
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
