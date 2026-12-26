import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
// pnpm 严格隔离：ui 包未声明 @fit-internal/icons 依赖（锁文件冻结），
// 与 C01 icon 单测同策略经相对路径按需消费单图标模块。
import { searchIcon } from '../../../../icons/src/icons/search'
import FitResult from '../result.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-result')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitResult', () => {
  it('默认渲染：fit-result 根节点与 info 状态修饰类', () => {
    const h = mountVapor(FitResult, { props: { title: '操作成功' } })
    expect(root(h.container).classList.contains('fit-result--info')).toBe(true)
    h.unmount()
  })

  it('status 变体：success / danger（旧 error 破坏性更名为 danger）', async () => {
    const h = mountVapor(FitResult, { props: { title: '成功', status: 'success' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-result--success')).toBe(true)
    await h.setProps({ status: 'danger' })
    expect(el.classList.contains('fit-result--danger')).toBe(true)
    expect(el.classList.contains('fit-result--success')).toBe(false)
    h.unmount()
  })

  it('status 变体：warning / info 修饰类', async () => {
    const h = mountVapor(FitResult, { props: { status: 'warning' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-result--warning')).toBe(true)
    await h.setProps({ status: 'info' })
    expect(el.classList.contains('fit-result--info')).toBe(true)
    h.unmount()
  })

  it('title / subTitle 属性渲染标题与副标题', () => {
    const h = mountVapor(FitResult, { props: { title: '标题', subTitle: '副标题' } })
    expect(h.container.querySelector('.fit-result__title')?.textContent).toContain('标题')
    expect(h.container.querySelector('.fit-result__subtitle')?.textContent).toContain('副标题')
    h.unmount()
  })

  it('无标题与副标题时不渲染对应区域', () => {
    const h = mountVapor(FitResult)
    expect(h.container.querySelector('.fit-result__title')).toBeNull()
    expect(h.container.querySelector('.fit-result__subtitle')).toBeNull()
    h.unmount()
  })

  it('icon 属性接收 FitIconData 对象（旧字符串名破坏性变更的替代用法）', () => {
    const h = mountVapor(FitResult, { props: { title: '标题', icon: searchIcon } })
    const icon = h.container.querySelector('.fit-result__icon')
    expect(icon).not.toBeNull()
    expect(icon?.querySelector('svg.fit-icon')).not.toBeNull()
    expect(icon?.querySelectorAll('path, circle').length).toBeGreaterThan(0)
    h.unmount()
  })

  it('四种状态均渲染内置状态图标（装饰性 aria-hidden）', async () => {
    const h = mountVapor(FitResult, { props: { status: 'success' } })
    const icon = h.container.querySelector('.fit-result__icon')
    const svg = icon?.querySelector('svg.fit-icon')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.querySelectorAll('path, circle').length).toBeGreaterThan(0)
    for (const status of ['warning', 'danger', 'info'] as const) {
      await h.setProps({ status })
      expect(
        h.container
          .querySelector('.fit-result__icon svg.fit-icon')
          ?.querySelectorAll('path, circle').length,
      ).toBeGreaterThan(0)
    }
    h.unmount()
  })

  it('icon 插槽替换状态图标', () => {
    const h = mountVapor(FitResult, { props: { title: '标题' }, slots: { icon: '自定义图标' } })
    const icon = h.container.querySelector('.fit-result__icon')
    expect(icon?.textContent).toContain('自定义图标')
    expect(icon?.querySelector('svg')).toBeNull()
    h.unmount()
  })

  it('title 插槽替换标题文本', () => {
    const h = mountVapor(FitResult, {
      props: { title: '属性标题' },
      slots: { title: '自定义标题' },
    })
    const title = h.container.querySelector('.fit-result__title')
    expect(title?.textContent).toContain('自定义标题')
    expect(title?.textContent).not.toContain('属性标题')
    h.unmount()
  })

  it('subTitle 插槽替换副标题文本', () => {
    const h = mountVapor(FitResult, {
      props: { title: '标题' },
      slots: { subTitle: '自定义副标题' },
    })
    expect(h.container.querySelector('.fit-result__subtitle')?.textContent).toContain(
      '自定义副标题',
    )
    h.unmount()
  })

  it('extra 插槽渲染操作区，缺省不出现', () => {
    const plain = mountVapor(FitResult, { props: { title: '标题' } })
    expect(plain.container.querySelector('.fit-result__extra')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitResult, { props: { title: '标题' }, slots: { extra: '额外内容' } })
    expect(h.container.querySelector('.fit-result__extra')?.textContent).toContain('额外内容')
    h.unmount()
  })

  it('default 插槽渲染主要内容区，缺省不出现', () => {
    const plain = mountVapor(FitResult, { props: { title: '标题' } })
    expect(plain.container.querySelector('.fit-result__content')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitResult, { props: { title: '标题' }, slots: { default: '主要内容' } })
    expect(h.container.querySelector('.fit-result__content')?.textContent).toContain('主要内容')
    h.unmount()
  })

  it('点击发出 click 事件并携带原生事件对象', () => {
    const h = mountVapor(FitResult, { props: { title: '标题' } })
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })
})
