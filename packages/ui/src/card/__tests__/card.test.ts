import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitCard from '../card.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-card')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitCard', () => {
  it('默认渲染：fit-card 根节点与 always 阴影修饰类', () => {
    const h = mountVapor(FitCard)
    const el = root(h.container)
    expect(el.classList.contains('fit-card--always')).toBe(true)
    h.unmount()
  })

  it('header 属性渲染标题文本', () => {
    const h = mountVapor(FitCard, { props: { header: '标题' } })
    const header = h.container.querySelector('.fit-card__header')
    expect(header?.textContent).toContain('标题')
    h.unmount()
  })

  it('默认插槽内容渲染在 body 内', () => {
    const h = mountVapor(FitCard, { slots: { default: '内容' } })
    const body = h.container.querySelector('.fit-card__body')
    expect(body?.textContent).toContain('内容')
    h.unmount()
  })

  it('shadow 变体：hover / never 修饰类', async () => {
    const h = mountVapor(FitCard, { props: { shadow: 'hover' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-card--hover')).toBe(true)
    await h.setProps({ shadow: 'never' })
    expect(el.classList.contains('fit-card--never')).toBe(true)
    expect(el.classList.contains('fit-card--hover')).toBe(false)
    h.unmount()
  })

  it('bodyStyle / bodyClass 透传到 body', () => {
    const h = mountVapor(FitCard, {
      props: { bodyStyle: { padding: '30px' }, bodyClass: 'custom-body' },
    })
    const body = h.container.querySelector('.fit-card__body') as HTMLElement
    expect(body.classList.contains('custom-body')).toBe(true)
    expect(body.style.padding).toBe('30px')
    h.unmount()
  })

  it('点击发出 click 事件并携带原生事件对象', () => {
    const h = mountVapor(FitCard)
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('header 插槽覆盖 header 属性；extra 插槽渲染额外操作区', () => {
    const h = mountVapor(FitCard, {
      props: { header: '属性标题' },
      slots: { header: '插槽标题', extra: '更多' },
    })
    const header = h.container.querySelector('.fit-card__header')
    expect(header?.textContent).toContain('插槽标题')
    expect(header?.textContent).not.toContain('属性标题')
    expect(h.container.querySelector('.fit-card__extra')?.textContent).toContain('更多')
    h.unmount()
  })

  it('仅有 extra 插槽时也渲染 header 区域', () => {
    const h = mountVapor(FitCard, { slots: { extra: '操作' } })
    expect(h.container.querySelector('.fit-card__header')).not.toBeNull()
    h.unmount()
  })

  it('无标题且无 header/extra 插槽时不渲染 header 区域', () => {
    const h = mountVapor(FitCard)
    expect(h.container.querySelector('.fit-card__header')).toBeNull()
    h.unmount()
  })

  it('cover / footer 插槽按需渲染，缺省不出现', () => {
    const plain = mountVapor(FitCard)
    expect(plain.container.querySelector('.fit-card__cover')).toBeNull()
    expect(plain.container.querySelector('.fit-card__footer')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitCard, { slots: { cover: '封面', footer: '底部操作' } })
    expect(h.container.querySelector('.fit-card__cover')?.textContent).toContain('封面')
    expect(h.container.querySelector('.fit-card__footer')?.textContent).toContain('底部操作')
    h.unmount()
  })

  it('语义化结构：header / footer 原生元素', () => {
    const h = mountVapor(FitCard, {
      props: { header: '标题' },
      slots: { footer: '底部' },
    })
    expect(h.container.querySelector('.fit-card__header')?.tagName).toBe('HEADER')
    expect(h.container.querySelector('.fit-card__footer')?.tagName).toBe('FOOTER')
    h.unmount()
  })

  it('hoverable：is-hoverable 状态类，默认关闭', async () => {
    const h = mountVapor(FitCard, { props: { hoverable: true } })
    const el = root(h.container)
    expect(el.classList.contains('is-hoverable')).toBe(true)
    await h.setProps({ hoverable: false })
    expect(el.classList.contains('is-hoverable')).toBe(false)
    h.unmount()
  })
})
