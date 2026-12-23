import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitBadge from '../badge.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-badge')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function content(container: HTMLElement): HTMLElement | null {
  return container.querySelector('.fit-badge__content')
}

describe('FitBadge', () => {
  it('独立模式：默认 danger 色，数值内容 role=status 可读', () => {
    const h = mountVapor(FitBadge, { props: { value: 5 } })
    const el = root(h.container)
    expect(el.tagName).toBe('SPAN')
    expect(el.classList.contains('fit-badge--danger')).toBe(true)
    expect(el.classList.contains('is-wrap')).toBe(false)
    const sup = content(h.container)
    expect(sup?.textContent).toBe('5')
    expect(sup?.getAttribute('role')).toBe('status')
    h.unmount()
  })

  it('max 溢出：默认 99，超过显示 99+；自定义 max 生效', async () => {
    const h = mountVapor(FitBadge, { props: { value: 100 } })
    expect(content(h.container)?.textContent).toBe('99+')
    await h.setProps({ value: 99 })
    expect(content(h.container)?.textContent).toBe('99')
    await h.setProps({ value: 20, max: 10 })
    expect(content(h.container)?.textContent).toBe('10+')
    h.unmount()
  })

  it('value 为 0 仍显示（旧 showZero 默认 true 行为）', () => {
    const h = mountVapor(FitBadge, { props: { value: 0 } })
    expect(content(h.container)?.textContent).toBe('0')
    h.unmount()
  })

  it('字符串 value 原样显示（自定义内容，如 new/hot）', () => {
    const h = mountVapor(FitBadge, { props: { value: 'new' } })
    expect(content(h.container)?.textContent).toBe('new')
    h.unmount()
  })

  it('isDot：小红点无文本、装饰性 aria-hidden', () => {
    const h = mountVapor(FitBadge, { props: { isDot: true, value: 10 } })
    const sup = content(h.container)
    expect(sup).not.toBeNull()
    expect(sup?.classList.contains('is-dot')).toBe(true)
    expect(sup?.textContent).toBe('')
    expect(sup?.getAttribute('aria-hidden')).toBe('true')
    expect(sup?.getAttribute('role')).toBeNull()
    h.unmount()
  })

  it('hidden：不渲染徽标内容', async () => {
    const h = mountVapor(FitBadge, { props: { value: 5, hidden: true } })
    expect(content(h.container)).toBeNull()
    await h.setProps({ hidden: false })
    expect(content(h.container)?.textContent).toBe('5')
    h.unmount()
  })

  it('无 value 且非 dot：不渲染徽标内容', () => {
    const h = mountVapor(FitBadge)
    expect(content(h.container)).toBeNull()
    h.unmount()
  })

  it('包裹模式：default 插槽内容渲染，徽标 is-fixed 定位', () => {
    const h = mountVapor(FitBadge, { props: { value: 3 }, slots: { default: '消息' } })
    const el = root(h.container)
    expect(el.classList.contains('is-wrap')).toBe(true)
    expect(el.textContent).toContain('消息')
    expect(content(h.container)?.classList.contains('is-fixed')).toBe(true)
    h.unmount()
  })

  it('语义色全集类切换', async () => {
    const colors = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const
    const h = mountVapor(FitBadge, { props: { value: 1 } })
    const el = root(h.container)
    for (const color of colors) {
      await h.setProps({ color })
      expect(el.classList.contains(`fit-badge--${color}`)).toBe(true)
    }
    h.unmount()
  })

  it('click 事件携带原生 MouseEvent', () => {
    const h = mountVapor(FitBadge, { props: { value: 1 } })
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('数值响应式更新', async () => {
    const h = mountVapor(FitBadge, { props: { value: 1 } })
    await h.setProps({ value: 120 })
    expect(content(h.container)?.textContent).toBe('99+')
    h.unmount()
  })
})
