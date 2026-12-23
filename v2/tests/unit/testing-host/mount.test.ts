import { createTextNode, defineVaporComponent, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountVapor, setTheme } from '../../../internal/testing/src/index'
import HostTarget from './host-target.vue'

function queryBtn(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>('.fit-host-target__btn')!
}

describe('mountVapor：真实 createVaporApp 宿主', () => {
  it('默认挂载渲染、容器附着 body、unmount 清理 DOM 并触发 scope 清理', () => {
    const cleanup = { disposed: false }
    const wrapper = mountVapor(HostTarget, { provide: { 'fit-test-cleanup': cleanup } })

    expect(wrapper.container.parentElement).toBe(document.body)
    const btn = queryBtn(wrapper.container)
    expect(btn.textContent).toContain('target:0')
    expect(wrapper.container.querySelector('.fit-host-target__inject')!.textContent).toBe('未注入')

    wrapper.unmount()
    expect(wrapper.container.children.length).toBe(0)
    expect(wrapper.container.parentElement).toBeNull()
    expect(cleanup.disposed).toBe(true)
  })

  it('props 初始值与 attrs 透传，setProps 响应式更新', async () => {
    const wrapper = mountVapor(HostTarget, {
      props: { label: '初始' },
      attrs: { 'data-testid': 'host', class: 'extra' },
    })

    const root = wrapper.container.querySelector<HTMLElement>('.fit-host-target')!
    expect(root.getAttribute('data-testid')).toBe('host')
    expect(root.classList.contains('extra')).toBe(true)
    expect(queryBtn(wrapper.container).textContent).toContain('初始:0')

    await wrapper.setProps({ label: '更新', disabled: true })
    expect(queryBtn(wrapper.container).textContent).toContain('更新:0')
    expect(queryBtn(wrapper.container).disabled).toBe(true)

    wrapper.unmount()
  })

  it('emitted 记录声明事件并透传用户 on* 处理器（非受控 model 本地递增）', async () => {
    const onPing = vi.fn()
    const wrapper = mountVapor(HostTarget, { props: { onPing } })
    const btn = queryBtn(wrapper.container)

    btn.click()
    await nextTick()
    btn.click()
    await nextTick()

    expect(wrapper.emitted().ping).toEqual([[1], [2]])
    expect(onPing).toHaveBeenCalledTimes(2)
    expect(onPing).toHaveBeenNthCalledWith(2, 2)
    expect(btn.textContent).toContain('target:2')

    wrapper.unmount()
  })

  it('受控 modelValue：记录 update:modelValue，setProps 回流后 UI 更新', async () => {
    const wrapper = mountVapor(HostTarget, { props: { modelValue: 5 } })
    const btn = queryBtn(wrapper.container)
    expect(btn.textContent).toContain('target:5')

    btn.click()
    await nextTick()
    expect(wrapper.emitted()['update:modelValue']).toEqual([[6]])
    expect(wrapper.emitted().ping).toEqual([[6]])
    // 父级未回流前保持旧值（Vapor defineModel 语义）
    expect(btn.textContent).toContain('target:5')

    await wrapper.setProps({ modelValue: 6 })
    expect(btn.textContent).toContain('target:6')

    wrapper.unmount()
  })

  it('slots：字符串默认插槽、组件具名插槽与原始插槽函数', () => {
    const SlotComp = defineVaporComponent(() => createTextNode('组件插槽'))
    const wrapper = mountVapor(HostTarget, {
      slots: { default: '文本插槽', prefix: SlotComp },
    })
    expect(queryBtn(wrapper.container).textContent).toBe('文本插槽')
    expect(wrapper.container.querySelector('.fit-host-target__prefix')!.textContent).toBe(
      '组件插槽',
    )
    wrapper.unmount()

    const fnWrapper = mountVapor(HostTarget, {
      slots: { prefix: () => createTextNode('函数插槽') },
    })
    expect(fnWrapper.container.querySelector('.fit-host-target__prefix')!.textContent).toBe(
      '函数插槽',
    )
    fnWrapper.unmount()
  })

  it('provide 注入（含 Symbol 键）', () => {
    const wrapper = mountVapor(HostTarget, { provide: { 'fit-test-inject': '已注入' } })
    expect(wrapper.container.querySelector('.fit-host-target__inject')!.textContent).toBe('已注入')
    wrapper.unmount()
  })

  it('theme 选项设置 data-fit-theme，setTheme 可切换与还原', () => {
    const wrapper = mountVapor(HostTarget, { theme: 'dark' })
    expect(wrapper.container.getAttribute('data-fit-theme')).toBe('dark')

    setTheme(wrapper.container, 'light')
    expect(wrapper.container.getAttribute('data-fit-theme')).toBe('light')

    setTheme(wrapper.container, 'system')
    expect(wrapper.container.hasAttribute('data-fit-theme')).toBe(false)
    wrapper.unmount()
  })

  it('attachTo 指定挂载父节点，rerender 刷新待处理更新', async () => {
    const attachTo = document.createElement('section')
    document.body.appendChild(attachTo)
    const wrapper = mountVapor(HostTarget, { attachTo })
    expect(wrapper.container.parentElement).toBe(attachTo)

    queryBtn(wrapper.container).click()
    await wrapper.rerender()
    expect(queryBtn(wrapper.container).textContent).toContain('target:1')

    wrapper.unmount()
    attachTo.remove()
  })
})
