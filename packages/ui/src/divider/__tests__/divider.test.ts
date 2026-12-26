import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitDivider from '../divider.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-divider')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitDivider', () => {
  it('默认渲染 role=separator：horizontal/solid、无文字状态类', () => {
    const h = mountVapor(FitDivider)
    const el = root(h.container)
    expect(el.getAttribute('role')).toBe('separator')
    expect(el.getAttribute('aria-orientation')).toBeNull()
    expect(el.classList.contains('fit-divider--horizontal')).toBe(true)
    expect(el.classList.contains('fit-divider--solid')).toBe(true)
    expect(el.classList.contains('is-with-text')).toBe(false)
    h.unmount()
  })

  it('direction=vertical：类与 aria-orientation=vertical', async () => {
    const h = mountVapor(FitDivider, { props: { direction: 'vertical' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-divider--vertical')).toBe(true)
    expect(el.getAttribute('aria-orientation')).toBe('vertical')
    await h.setProps({ direction: 'horizontal' })
    expect(el.classList.contains('fit-divider--horizontal')).toBe(true)
    expect(el.getAttribute('aria-orientation')).toBeNull()
    h.unmount()
  })

  it('lineStyle dashed/dotted 类切换', async () => {
    const h = mountVapor(FitDivider, { props: { lineStyle: 'dashed' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-divider--dashed')).toBe(true)
    await h.setProps({ lineStyle: 'dotted' })
    expect(el.classList.contains('fit-divider--dotted')).toBe(true)
    expect(el.classList.contains('fit-divider--dashed')).toBe(false)
    h.unmount()
  })

  it('文字插槽：is-with-text、内容渲染、contentPosition 类', async () => {
    const h = mountVapor(FitDivider, { slots: { default: '分隔文字' } })
    const el = root(h.container)
    expect(el.classList.contains('is-with-text')).toBe(true)
    expect(el.textContent).toContain('分隔文字')
    expect(el.classList.contains('fit-divider--text-center')).toBe(true)
    await h.setProps({ contentPosition: 'left' })
    expect(el.classList.contains('fit-divider--text-left')).toBe(true)
    await h.setProps({ contentPosition: 'right' })
    expect(el.classList.contains('fit-divider--text-right')).toBe(true)
    h.unmount()
  })

  it('vertical 时忽略文字插槽（垂直分隔不带文字）', () => {
    const h = mountVapor(FitDivider, {
      props: { direction: 'vertical' },
      slots: { default: '忽略' },
    })
    const el = root(h.container)
    expect(el.classList.contains('is-with-text')).toBe(false)
    expect(el.textContent).toBe('')
    h.unmount()
  })
})
