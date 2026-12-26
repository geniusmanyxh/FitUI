import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
// pnpm 严格隔离：ui 包未声明 @fit-internal/icons 依赖（锁文件冻结），沿 C01/C03 先例相对路径消费
import { searchIcon } from '../../../../icons/src/icons/search'
import FitAlert from '../alert.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-alert')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitAlert', () => {
  it('迁移①：title + 默认插槽 + closable 渲染（role=alert）', () => {
    const h = mountVapor(FitAlert, {
      props: { type: 'info', title: '提示', closable: true },
      slots: { default: '这是一条提示信息' },
    })
    const el = root(h.container)
    expect(el.getAttribute('role')).toBe('alert')
    expect(el.textContent).toContain('提示')
    expect(el.textContent).toContain('这是一条提示信息')
    expect(el.querySelector('.fit-alert__close')).not.toBeNull()
    h.unmount()
  })

  it('迁移②：四类型修饰类（旧 error 破坏性更名为 danger）', async () => {
    const h = mountVapor(FitAlert, { props: { type: 'success' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-alert--success')).toBe(true)
    await h.setProps({ type: 'warning' })
    expect(el.classList.contains('fit-alert--warning')).toBe(true)
    await h.setProps({ type: 'danger' })
    expect(el.classList.contains('fit-alert--danger')).toBe(true)
    await h.setProps({ type: 'info' })
    expect(el.classList.contains('fit-alert--info')).toBe(true)
    h.unmount()
  })

  it('迁移③：点击关闭按钮发出 close 并自隐藏', async () => {
    const h = mountVapor(FitAlert, { props: { closable: true, title: '提示' } })
    const btn = root(h.container).querySelector('.fit-alert__close') as HTMLButtonElement
    expect(btn.getAttribute('aria-label')).toBeTruthy()
    btn.click()
    expect(h.emitted().close).toHaveLength(1)
    await h.rerender()
    expect(h.container.querySelector('.fit-alert')).toBeNull()
    h.unmount()
  })

  it('迁移④：closable=false（默认）不渲染关闭按钮', () => {
    const h = mountVapor(FitAlert, { props: { closable: false } })
    expect(h.container.querySelector('.fit-alert__close')).toBeNull()
    h.unmount()
  })

  it('迁移⑤：无 title 时不渲染标题区，仅默认插槽内容', () => {
    const h = mountVapor(FitAlert, { slots: { default: '没有标题的提示信息' } })
    const el = root(h.container)
    expect(el.querySelector('.fit-alert__title')).toBeNull()
    expect(el.textContent).toContain('没有标题的提示信息')
    h.unmount()
  })

  it('默认 type=info；description 属性渲染描述，默认插槽覆盖 description', () => {
    const plain = mountVapor(FitAlert, { props: { title: '标题', description: '属性描述' } })
    expect(root(plain.container).classList.contains('fit-alert--info')).toBe(true)
    expect(plain.container.querySelector('.fit-alert__description')?.textContent).toContain(
      '属性描述',
    )
    plain.unmount()

    const h = mountVapor(FitAlert, {
      props: { title: '标题', description: '属性描述' },
      slots: { default: '插槽描述' },
    })
    const desc = h.container.querySelector('.fit-alert__description')
    expect(desc?.textContent).toContain('插槽描述')
    expect(desc?.textContent).not.toContain('属性描述')
    h.unmount()
  })

  it('showIcon 默认 false 不渲染图标；true 渲染装饰性状态图标', async () => {
    const h = mountVapor(FitAlert, { props: { title: '标题' } })
    expect(h.container.querySelector('.fit-alert__icon')).toBeNull()
    await h.setProps({ showIcon: true })
    const svg = h.container.querySelector('.fit-alert__icon svg.fit-icon')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.querySelectorAll('path, circle').length).toBeGreaterThan(0)
    h.unmount()
  })

  it('icon 属性接收 FitIconData 对象替换状态图标（旧字符串图标名移除）', () => {
    const h = mountVapor(FitAlert, { props: { showIcon: true, icon: searchIcon } })
    const icon = h.container.querySelector('.fit-alert__icon')
    expect(icon?.querySelector('svg.fit-icon')).not.toBeNull()
    expect(icon?.querySelectorAll('path, circle').length).toBeGreaterThan(0)
    h.unmount()
  })

  it('title 插槽覆盖标题文本', () => {
    const h = mountVapor(FitAlert, {
      props: { title: '属性标题' },
      slots: { title: '自定义标题' },
    })
    const title = h.container.querySelector('.fit-alert__title')
    expect(title?.textContent).toContain('自定义标题')
    expect(title?.textContent).not.toContain('属性标题')
    h.unmount()
  })

  it('icon 插槽完全替换图标区', () => {
    const h = mountVapor(FitAlert, { props: { showIcon: true }, slots: { icon: '自定义图标' } })
    const icon = h.container.querySelector('.fit-alert__icon')
    expect(icon?.textContent).toContain('自定义图标')
    expect(icon?.querySelector('svg')).toBeNull()
    h.unmount()
  })
})
