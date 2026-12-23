import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitEmpty from '../empty.vue'

describe('FitEmpty', () => {
  it('默认渲染：fit-empty 根节点与默认描述文案', () => {
    const h = mountVapor(FitEmpty)
    expect(h.container.querySelector('.fit-empty')).not.toBeNull()
    expect(h.container.querySelector('.fit-empty__description p')?.textContent).toBe('暂无数据')
    h.unmount()
  })

  it('description 属性自定义描述', () => {
    const h = mountVapor(FitEmpty, { props: { description: '没有找到相关内容' } })
    expect(h.container.querySelector('.fit-empty__description p')?.textContent).toBe(
      '没有找到相关内容',
    )
    h.unmount()
  })

  it('image 属性渲染 img 并携带 src', () => {
    const h = mountVapor(FitEmpty, { props: { image: '/empty.png' } })
    const img = h.container.querySelector('.fit-empty__image img')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('src')).toBe('/empty.png')
    expect(h.container.querySelector('.fit-empty__illustration')).toBeNull()
    h.unmount()
  })

  it('image 插槽替换默认插图', () => {
    const h = mountVapor(FitEmpty, { slots: { image: '自定义图片' } })
    const image = h.container.querySelector('.fit-empty__image')
    expect(image?.textContent).toContain('自定义图片')
    expect(image?.querySelector('svg')).toBeNull()
    expect(image?.querySelector('img')).toBeNull()
    h.unmount()
  })

  it('description 插槽替换默认描述', () => {
    const h = mountVapor(FitEmpty, { slots: { description: '自定义描述' } })
    const desc = h.container.querySelector('.fit-empty__description')
    expect(desc?.textContent).toContain('自定义描述')
    expect(desc?.querySelector('p')).toBeNull()
    h.unmount()
  })

  it('default 插槽渲染操作区，缺省不出现', () => {
    const plain = mountVapor(FitEmpty)
    expect(plain.container.querySelector('.fit-empty__default')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitEmpty, { slots: { default: '操作按钮' } })
    expect(h.container.querySelector('.fit-empty__default')?.textContent).toContain('操作按钮')
    h.unmount()
  })

  it('点击发出 click 事件并携带原生事件对象', () => {
    const h = mountVapor(FitEmpty)
    ;(h.container.querySelector('.fit-empty') as HTMLElement).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('imageSize 属性设置插图容器宽高（px）', () => {
    const h = mountVapor(FitEmpty, { props: { imageSize: 120 } })
    const image = h.container.querySelector('.fit-empty__image') as HTMLElement
    expect(image.style.width).toBe('120px')
    expect(image.style.height).toBe('120px')
    h.unmount()
  })

  it('装饰性插图 aria-hidden；自定义 img 空 alt', () => {
    const h = mountVapor(FitEmpty)
    const svg = h.container.querySelector('.fit-empty__illustration')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    h.unmount()

    const withImg = mountVapor(FitEmpty, { props: { image: '/empty.png' } })
    expect(withImg.container.querySelector('img')?.getAttribute('alt')).toBe('')
    withImg.unmount()
  })

  it('暗色主题容器下正常渲染默认插图', () => {
    const h = mountVapor(FitEmpty, { theme: 'dark' })
    expect(h.container.getAttribute('data-fit-theme')).toBe('dark')
    expect(h.container.querySelector('.fit-empty__illustration')).not.toBeNull()
    h.unmount()
  })
})
