import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSkeletonItem from '../skeleton-item.vue'

const variants = ['text', 'image', 'circle', 'rect', 'button', 'p', 'h1', 'h3', 'caption'] as const

describe('FitSkeletonItem', () => {
  it('默认渲染：fit-skeleton-item 根节点与 text 变体', () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item')
    expect(el).not.toBeNull()
    expect(el?.classList.contains('fit-skeleton-item--text')).toBe(true)
    h.unmount()
  })

  it('全部 9 种 variant 修饰类', async () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    for (const variant of variants) {
      await h.setProps({ variant })
      expect(el.classList.contains(`fit-skeleton-item--${variant}`)).toBe(true)
    }
    h.unmount()
  })

  it('width / height 数字转 px，字符串原样透传', async () => {
    const h = mountVapor(FitSkeletonItem, { props: { width: 120, height: 40 } })
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    expect(el.style.width).toBe('120px')
    expect(el.style.height).toBe('40px')
    await h.setProps({ width: '60%', height: '2em' })
    expect(el.style.width).toBe('60%')
    expect(el.style.height).toBe('2em')
    h.unmount()
  })

  it('未设置宽高时不输出内联尺寸', () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    expect(el.style.width).toBe('')
    expect(el.style.height).toBe('')
    h.unmount()
  })
})
