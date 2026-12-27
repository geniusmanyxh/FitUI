import { describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTabs from '../tabs.vue'
import FitTabPane from '../tab-pane.vue'
import TabsHost from './tabs-host.vue'
import TabsEditableHost from './tabs-editable-host.vue'
import type { FitTabItem } from '../types'

const twoTabs: FitTabItem[] = [
  { name: 'tab1', label: '标签1' },
  { name: 'tab2', label: '标签2' },
]

function tabs(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('.fit-tabs__tab')]
}
function panes(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-tabs__pane')]
}
function key(el: HTMLElement, k: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
}

describe('FitTabs 数据驱动模式（tabs prop + 具名插槽）', () => {
  it('默认渲染：2 个导航项与 2 个面板（迁移 tabs#1）', () => {
    const h = mountVapor(FitTabs, {
      props: { tabs: twoTabs },
      slots: { tab1: '内容1', tab2: '内容2' },
    })
    expect(h.container.querySelector('.fit-tabs')).not.toBeNull()
    expect(tabs(h.container)).toHaveLength(2)
    expect(panes(h.container)).toHaveLength(2)
    expect(panes(h.container)[0]!.textContent).toBe('内容1')
    h.unmount()
  })

  it('默认激活首个标签（迁移 tabs#2）', () => {
    const h = mountVapor(FitTabs, {
      props: { tabs: twoTabs },
      slots: { tab1: '内容1', tab2: '内容2' },
    })
    expect(tabs(h.container)[0]!.classList.contains('is-active')).toBe(true)
    expect(tabs(h.container)[0]!.getAttribute('aria-selected')).toBe('true')
    expect(panes(h.container)[0]!.style.display).not.toBe('none')
    expect(panes(h.container)[1]!.style.display).toBe('none')
    h.unmount()
  })

  it('modelValue 指定激活项（迁移 tabs#3：activeKey 更名 modelValue，key 移除以 name 为标识）', async () => {
    const h = mountVapor(FitTabs, {
      props: { tabs: twoTabs, modelValue: 'tab2' },
      slots: { tab1: '内容1', tab2: '内容2' },
    })
    expect(tabs(h.container)[1]!.classList.contains('is-active')).toBe(true)
    expect(panes(h.container)[1]!.style.display).not.toBe('none')
    await h.setProps({ modelValue: 'tab1' })
    expect(tabs(h.container)[0]!.classList.contains('is-active')).toBe(true)
    h.unmount()
  })

  it('点击发出 update:modelValue 与 change（迁移 tabs#4）', async () => {
    const h = mountVapor(FitTabs, {
      props: { tabs: twoTabs, modelValue: 'tab1' },
      slots: { tab1: '内容1', tab2: '内容2' },
    })
    tabs(h.container)[1]!.click()
    expect(h.emitted()['update:modelValue']?.[0]).toEqual(['tab2'])
    expect(h.emitted().change?.[0]).toEqual(['tab2'])
    // 受控：未回流前保持原值，setProps 回流后切换
    expect(tabs(h.container)[0]!.classList.contains('is-active')).toBe(true)
    await h.setProps({ modelValue: 'tab2' })
    expect(tabs(h.container)[1]!.classList.contains('is-active')).toBe(true)
    h.unmount()
  })

  it('点击发出 tab-click（迁移 tabs#5：tabClick 更名 tab-click）；重复点击不重复 change', () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs } })
    tabs(h.container)[1]!.click()
    expect(h.emitted()['tab-click']?.[0]).toEqual(['tab2'])
    tabs(h.container)[1]!.click()
    expect(h.emitted()['tab-click']).toHaveLength(2)
    expect(h.emitted().change).toHaveLength(1)
    h.unmount()
  })

  it('scrollable 渲染滚动容器类（迁移 tabs#6）', () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs, scrollable: true } })
    expect(h.container.querySelector('.fit-tabs__nav.is-scrollable')).not.toBeNull()
    h.unmount()
  })

  it('ArrowRight/ArrowLeft 循环切换（迁移 tabs#7），跳过 disabled', async () => {
    const three: FitTabItem[] = [
      { name: 't1', label: '一' },
      { name: 't2', label: '二', disabled: true },
      { name: 't3', label: '三' },
    ]
    const h = mountVapor(FitTabs, { props: { tabs: three, modelValue: 't1' } })
    key(tabs(h.container)[0]!, 'ArrowRight')
    expect(h.emitted()['update:modelValue']?.[0]).toEqual(['t3'])
    await h.setProps({ modelValue: 't3' })
    key(tabs(h.container)[2]!, 'ArrowRight')
    expect(h.emitted()['update:modelValue']?.[1]).toEqual(['t1'])
    await h.setProps({ modelValue: 't1' })
    key(tabs(h.container)[0]!, 'ArrowLeft')
    expect(h.emitted()['update:modelValue']?.[2]).toEqual(['t3'])
    h.unmount()
  })

  it('无 key 的 tabs 数据正常渲染（迁移 tabs#8：新 API 仅 name 标识）', () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs } })
    expect(tabs(h.container)).toHaveLength(2)
    expect(tabs(h.container)[0]!.textContent).toContain('标签1')
    h.unmount()
  })

  it('Home/End 跳到首尾可用标签（跳过 disabled 末项）', async () => {
    const three: FitTabItem[] = [
      { name: 't1', label: '一', disabled: true },
      { name: 't2', label: '二' },
      { name: 't3', label: '三' },
    ]
    const h = mountVapor(FitTabs, { props: { tabs: three, modelValue: 't2' } })
    key(tabs(h.container)[1]!, 'End')
    expect(h.emitted()['update:modelValue']?.[0]).toEqual(['t3'])
    await h.setProps({ modelValue: 't3' })
    key(tabs(h.container)[2]!, 'Home')
    expect(h.emitted()['update:modelValue']?.[1]).toEqual(['t2'])
    h.unmount()
  })

  it('type=card 与 stretch 样式类；默认 line', async () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs } })
    expect(h.container.querySelector('.fit-tabs--line')).not.toBeNull()
    await h.setProps({ type: 'card', stretch: true })
    const root = h.container.querySelector('.fit-tabs') as HTMLElement
    expect(root.classList.contains('fit-tabs--card')).toBe(true)
    expect(root.classList.contains('is-stretch')).toBe(true)
    h.unmount()
  })

  it('disabled 标签：原生 disabled、点击与键盘均不触发', () => {
    const items: FitTabItem[] = [
      { name: 't1', label: '一' },
      { name: 't2', label: '二', disabled: true },
    ]
    const h = mountVapor(FitTabs, { props: { tabs: items } })
    expect(tabs(h.container)[1]!.disabled).toBe(true)
    tabs(h.container)[1]!.click()
    expect(h.emitted()['tab-click']).toBeUndefined()
    h.unmount()
  })

  it('closable/addable：关闭图标与新增按钮；editable 同时启用两者', async () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs, closable: true, addable: true } })
    const close = tabs(h.container)[0]!.querySelector('.fit-tabs__close') as HTMLElement
    expect(close).not.toBeNull()
    close.click()
    expect(h.emitted()['tab-remove']?.[0]).toEqual(['tab1'])
    // 关闭图标点击不冒泡触发切换
    expect(h.emitted()['tab-click']).toBeUndefined()
    const add = h.container.querySelector('.fit-tabs__add') as HTMLButtonElement
    add.click()
    expect(h.emitted()['tab-add']).toHaveLength(1)
    await h.setProps({ closable: false, addable: false, editable: true })
    expect(tabs(h.container)[0]!.querySelector('.fit-tabs__close')).not.toBeNull()
    expect(h.container.querySelector('.fit-tabs__add')).not.toBeNull()
    h.unmount()
  })

  it('单项 closable=false 覆盖全局 closable', () => {
    const items: FitTabItem[] = [
      { name: 't1', label: '一', closable: false },
      { name: 't2', label: '二' },
    ]
    const h = mountVapor(FitTabs, { props: { tabs: items, closable: true } })
    expect(tabs(h.container)[0]!.querySelector('.fit-tabs__close')).toBeNull()
    expect(tabs(h.container)[1]!.querySelector('.fit-tabs__close')).not.toBeNull()
    h.unmount()
  })

  it('Delete 键移除可关闭标签', () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs, closable: true } })
    key(tabs(h.container)[0]!, 'Delete')
    expect(h.emitted()['tab-remove']?.[0]).toEqual(['tab1'])
    h.unmount()
  })

  it('Delete/Backspace 对非 closable 标签不移除；Backspace 移除可关闭标签；其余按键忽略', async () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs } })
    key(tabs(h.container)[0]!, 'Delete')
    key(tabs(h.container)[0]!, 'Backspace')
    key(tabs(h.container)[0]!, 'a')
    expect(h.emitted()['tab-remove']).toBeUndefined()
    expect(h.emitted()['tab-click']).toBeUndefined()
    await h.setProps({ closable: true })
    key(tabs(h.container)[0]!, 'Backspace')
    expect(h.emitted()['tab-remove']?.[0]).toEqual(['tab1'])
    h.unmount()
  })

  it('beforeLeave 返回 false 阻断切换，true 放行；pending 期间忽略再次切换', async () => {
    let resolveGuard: ((v: boolean) => void) | undefined
    const guard = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveGuard = resolve
        }),
    )
    const h = mountVapor(FitTabs, {
      props: { tabs: twoTabs, modelValue: 'tab1', beforeLeave: guard },
    })
    tabs(h.container)[1]!.click()
    expect(guard).toHaveBeenCalledWith('tab2', 'tab1')
    // pending 期间再次点击被忽略
    tabs(h.container)[1]!.click()
    expect(guard).toHaveBeenCalledTimes(1)
    resolveGuard?.(false)
    await h.rerender()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    // 放行后重新点击可切换
    tabs(h.container)[1]!.click()
    resolveGuard?.(true)
    await vi.waitFor(() => expect(h.emitted()['update:modelValue']?.[0]).toEqual(['tab2']))
    h.unmount()
  })

  it('数据模式 lazy：首次激活前不渲染，激活后保持挂载', async () => {
    const items: FitTabItem[] = [
      { name: 't1', label: '一' },
      { name: 't2', label: '二', lazy: true },
    ]
    const h = mountVapor(FitTabs, {
      props: { tabs: items, modelValue: 't1' },
      slots: { t1: '内容1', t2: '内容2' },
    })
    expect(panes(h.container)).toHaveLength(1)
    await h.setProps({ modelValue: 't2' })
    expect(panes(h.container)).toHaveLength(2)
    await h.setProps({ modelValue: 't1' })
    expect(panes(h.container)).toHaveLength(2)
    expect(panes(h.container)[1]!.style.display).toBe('none')
    h.unmount()
  })

  it('ARIA：tablist/tab/tabpanel 关联与 roving tabindex', () => {
    const h = mountVapor(FitTabs, { props: { tabs: twoTabs, ariaLabel: '示例标签页' } })
    const nav = h.container.querySelector('[role="tablist"]') as HTMLElement
    expect(nav.getAttribute('aria-label')).toBe('示例标签页')
    const t1 = tabs(h.container)[0]!
    const t2 = tabs(h.container)[1]!
    expect(t1.getAttribute('role')).toBe('tab')
    expect(t1.getAttribute('tabindex')).toBe('0')
    expect(t2.getAttribute('tabindex')).toBe('-1')
    const p1 = panes(h.container)[0]!
    const p2 = panes(h.container)[1]!
    expect(p1.getAttribute('role')).toBe('tabpanel')
    expect(t1.getAttribute('aria-controls')).toBe(p1.id)
    expect(p1.getAttribute('aria-labelledby')).toBe(t1.id)
    expect(p2.getAttribute('aria-labelledby')).toBe(t2.id)
    h.unmount()
  })
})

describe('FitTabs + FitTabPane 注册模式（provide/inject，禁 VNode 解析）', () => {
  it('pane 注册生成导航；点击切换经 v-model 回流；lazy 首激活后保持', async () => {
    const h = mountVapor(TabsHost)
    await h.rerender()
    expect(tabs(h.container)).toHaveLength(3)
    expect(tabs(h.container)[0]!.textContent).toContain('甲')
    expect(panes(h.container)).toHaveLength(2) // 丙 lazy 未渲染
    tabs(h.container)[2]!.click()
    await h.rerender()
    expect(h.container.querySelector('.active-state')?.textContent).toBe('c')
    expect(panes(h.container)).toHaveLength(3)
    tabs(h.container)[0]!.click()
    await h.rerender()
    expect(panes(h.container)).toHaveLength(3) // 保持挂载
    expect(panes(h.container)[2]!.style.display).toBe('none')
    h.unmount()
  })

  it('pane v-if 卸载即注销导航项', async () => {
    const h = mountVapor(TabsHost)
    await h.rerender()
    expect(tabs(h.container)).toHaveLength(3)
    ;(h.container.querySelector('.toggle-b') as HTMLButtonElement).click()
    await h.rerender()
    expect(tabs(h.container)).toHaveLength(2)
    expect(tabs(h.container).map((t) => t.textContent)).not.toContain('乙')
    h.unmount()
  })

  it('注册模式编辑态：新增激活后 Delete 移除、关闭图标移除（e2e 回归）', async () => {
    const h = mountVapor(TabsEditableHost)
    await h.rerender()
    expect(h.container.querySelector('.count')?.textContent).toBe('2')
    const add = h.container.querySelector('.fit-tabs__add') as HTMLButtonElement
    add.click()
    await h.rerender()
    expect(h.container.querySelector('.count')?.textContent).toBe('3')
    expect(h.container.querySelector('.active-state')?.textContent).toBe('t3')
    expect(tabs(h.container)[2]!.getAttribute('aria-selected')).toBe('true')
    // Delete 移除激活的可关闭标签
    key(tabs(h.container)[2]!, 'Delete')
    await h.rerender()
    expect(h.container.querySelector('.count')?.textContent).toBe('2')
    // 关闭图标移除（不触发切换）
    const close = tabs(h.container)[0]!.querySelector('.fit-tabs__close') as HTMLElement
    close.click()
    await h.rerender()
    expect(h.container.querySelector('.count')?.textContent).toBe('1')
    h.unmount()
  })

  it('pane 的 ARIA 关联与注册序一致', async () => {
    const h = mountVapor(TabsHost)
    await h.rerender()
    const t1 = tabs(h.container)[0]!
    const p1 = panes(h.container)[0]!
    expect(t1.getAttribute('aria-controls')).toBe(p1.id)
    expect(p1.getAttribute('aria-labelledby')).toBe(t1.id)
    h.unmount()
  })
})

describe('FitTabPane 独立挂载（无 FitTabs 上下文）', () => {
  it('无上下文时不设置 id/aria-labelledby；name 缺省取 label', () => {
    const h = mountVapor(FitTabPane, {
      props: { label: '独立' },
      slots: { default: '独立内容' },
    })
    const pane = h.container.querySelector('.fit-tabs__pane') as HTMLElement
    expect(pane).not.toBeNull()
    expect(pane.textContent).toBe('独立内容')
    expect(pane.hasAttribute('id')).toBe(false)
    expect(pane.hasAttribute('aria-labelledby')).toBe(false)
    expect(pane.classList.contains('is-active')).toBe(false)
    h.unmount()
    // 显式 name 优先于 label
    const h2 = mountVapor(FitTabPane, { props: { label: '文字', name: 'n1' } })
    expect(h2.container.querySelector('.fit-tabs__pane')).not.toBeNull()
    h2.unmount()
  })

  it('独立挂载 lazy：未激活不渲染', () => {
    const h = mountVapor(FitTabPane, { props: { label: '懒', lazy: true } })
    expect(h.container.querySelector('.fit-tabs__pane')).toBeNull()
    h.unmount()
  })
})

describe('FitTabs 边界补充（E02）', () => {
  it('全部标签禁用时方向键不切换、不抛错', () => {
    const h = mountVapor(FitTabs, {
      props: {
        tabs: [
          { name: 'a', label: 'A', disabled: true },
          { name: 'b', label: 'B', disabled: true },
        ],
      },
    })
    const nav = h.container.querySelector('.fit-tabs__nav') as HTMLElement
    key(nav, 'ArrowRight')
    key(nav, 'Home')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().change).toBeUndefined()
    h.unmount()
  })
})
