import { afterEach, describe, expect, it, vi } from 'vitest'
import { createComponent, createTextNode, defineVaporComponent, inject } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitMenu from '../menu.vue'
import FitMenuItem from '../menu-item.vue'
import FitSubMenu from '../sub-menu.vue'
import MenuHost from './menu-host.vue'
import { MENU_CONTEXT_KEY } from '../context'
import { menuArrowIcon } from '../icons'
import type { FitMenuItemData } from '../types'

const items: FitMenuItemData[] = [
  { key: '1', label: '首页' },
  { key: '2', label: '用户管理' },
  {
    key: '3',
    label: '系统设置',
    children: [
      { key: '3-1', label: '基本设置' },
      { key: '3-2', label: '安全设置' },
    ],
  },
]

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('button.fit-menu__item')]
}
function byText(container: HTMLElement, text: string): HTMLButtonElement {
  const found = buttons(container).find((b) => b.textContent?.includes(text))
  if (!found) throw new Error(`未找到菜单按钮：${text}`)
  return found
}
function key(el: HTMLElement, k: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
}
function mouse(el: HTMLElement, type: string) {
  el.dispatchEvent(new MouseEvent(type, { bubbles: false }))
}

afterEach(() => {
  vi.useRealTimers()
})

describe('FitMenu 数据驱动模式（items 递归注册）', () => {
  it('默认渲染：vertical 类与 nav+list 语义（迁移 menu#1：light 主题类移除，主题走容器）', () => {
    const h = mountVapor(FitMenu, { props: { items } })
    const root = h.container.querySelector('.fit-menu') as HTMLElement
    expect(root).not.toBeNull()
    expect(root.tagName).toBe('NAV')
    expect(root.classList.contains('fit-menu--vertical')).toBe(true)
    expect(root.getAttribute('aria-label')).toBe('导航菜单')
    expect(root.querySelector('ul[role="list"]')).not.toBeNull()
    expect(buttons(h.container)).toHaveLength(5)
    h.unmount()
  })

  it('mode=horizontal 渲染 horizontal 类（迁移 menu#2）', () => {
    const h = mountVapor(FitMenu, { props: { items, mode: 'horizontal' } })
    expect(h.container.querySelector('.fit-menu--horizontal')).not.toBeNull()
    h.unmount()
  })

  it('theme prop 移除（迁移 menu#3 替代测试）：明暗由容器 data-fit-theme 决定', async () => {
    const h = mountVapor(FitMenu, { props: { items }, theme: 'dark' })
    expect(h.container.getAttribute('data-fit-theme')).toBe('dark')
    const root = h.container.querySelector('.fit-menu') as HTMLElement
    expect([...root.classList].some((c) => c.includes('dark') || c.includes('light'))).toBe(false)
    h.unmount()
  })

  it('collapse 渲染 is-collapsed 类并给按钮原生 title 提示（迁移 menu#4）', async () => {
    const h = mountVapor(FitMenu, { props: { items, collapse: true } })
    const root = h.container.querySelector('.fit-menu') as HTMLElement
    expect(root.classList.contains('is-collapsed')).toBe(true)
    expect(byText(h.container, '首页').getAttribute('title')).toBe('首页')
    expect(byText(h.container, '系统设置').getAttribute('title')).toBe('系统设置')
    await h.setProps({ collapse: false })
    expect(root.classList.contains('is-collapsed')).toBe(false)
    expect(byText(h.container, '首页').getAttribute('title')).toBeNull()
    h.unmount()
  })

  it('点击菜单项发出 select 并标记 active + aria-current（迁移 menu#5：select 仅携带 key）', async () => {
    const h = mountVapor(FitMenu, { props: { items } })
    byText(h.container, '首页').click()
    await h.rerender()
    expect(h.emitted().select?.[0]).toEqual(['1'])
    expect(byText(h.container, '首页').classList.contains('is-active')).toBe(true)
    expect(byText(h.container, '首页').getAttribute('aria-current')).toBe('page')
    byText(h.container, '用户管理').click()
    await h.rerender()
    expect(byText(h.container, '首页').classList.contains('is-active')).toBe(false)
    expect(byText(h.container, '用户管理').getAttribute('aria-current')).toBe('page')
    h.unmount()
  })

  it('子菜单标题点击展开/收起，发出 open/close（迁移 menu#6）', async () => {
    const h = mountVapor(FitMenu, { props: { items } })
    const title = byText(h.container, '系统设置')
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(title.getAttribute('aria-expanded')).toBe('false')
    expect(list.style.display).toBe('none')
    title.click()
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    expect(title.getAttribute('aria-expanded')).toBe('true')
    expect(list.style.display).not.toBe('none')
    title.click()
    await h.rerender()
    expect(h.emitted().close?.[0]).toEqual(['3'])
    expect(list.style.display).toBe('none')
    h.unmount()
  })

  it('disabled 项：is-disabled 类 + 原生 disabled，点击不发出 select（迁移 menu#7）', () => {
    const disabledItems: FitMenuItemData[] = [{ key: '1', label: '首页', disabled: true }]
    const h = mountVapor(FitMenu, { props: { items: disabledItems } })
    const btn = byText(h.container, '首页')
    expect(btn.classList.contains('is-disabled')).toBe(true)
    expect(btn.disabled).toBe(true)
    btn.click()
    expect(h.emitted().select).toBeUndefined()
    h.unmount()
  })

  it('select disabled 守卫：绕过原生 disabled 派发 click 也不发出 select', () => {
    const disabledItems: FitMenuItemData[] = [{ key: '1', label: '首页', disabled: true }]
    const h = mountVapor(FitMenu, { props: { items: disabledItems } })
    byText(h.container, '首页').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    )
    expect(h.emitted().select).toBeUndefined()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('modelValue 受控 active：点击发出 update:modelValue，setProps 回流后切换', async () => {
    const h = mountVapor(FitMenu, { props: { items, modelValue: '2' } })
    expect(byText(h.container, '用户管理').classList.contains('is-active')).toBe(true)
    byText(h.container, '首页').click()
    expect(h.emitted()['update:modelValue']?.[0]).toEqual(['1'])
    expect(byText(h.container, '用户管理').classList.contains('is-active')).toBe(true)
    await h.setProps({ modelValue: '1' })
    expect(byText(h.container, '首页').classList.contains('is-active')).toBe(true)
    h.unmount()
  })

  it('defaultOpeneds 初始展开；子项点击发出 select', async () => {
    const h = mountVapor(FitMenu, { props: { items, defaultOpeneds: ['3'] } })
    const title = byText(h.container, '系统设置')
    expect(title.getAttribute('aria-expanded')).toBe('true')
    byText(h.container, '安全设置').click()
    expect(h.emitted().select?.[0]).toEqual(['3-2'])
    h.unmount()
  })

  it('defaultOpeneds 变化响应式重置展开状态', async () => {
    const h = mountVapor(FitMenu, { props: { items, defaultOpeneds: ['3'] } })
    const title = byText(h.container, '系统设置')
    expect(title.getAttribute('aria-expanded')).toBe('true')
    await h.setProps({ defaultOpeneds: [] })
    expect(title.getAttribute('aria-expanded')).toBe('false')
    await h.setProps({ defaultOpeneds: ['3'] })
    expect(title.getAttribute('aria-expanded')).toBe('true')
    h.unmount()
  })

  it('上下文守卫：open/close 幂等，disabled 子菜单不展开、disabled 项不选中', async () => {
    // 探针组件注入上下文直接调用守卫路径（原生 disabled 阻断点击，无法经 UI 触达）
    const Probe = defineVaporComponent(() => {
      const menu = inject(MENU_CONTEXT_KEY)!
      menu.open('3')
      menu.open('3') // 已展开：幂等
      menu.close('absent') // 未展开：幂等
      menu.open('dis') // disabled 子菜单不展开
      menu.select('dis') // disabled 守卫拦截
      menu.select('absent') // 未注册 key：无 disabled 条目，放行
      return createTextNode('')
    })
    const h = mountVapor(FitMenu, {
      slots: {
        default: () => [
          createComponent(
            FitSubMenu,
            { index: () => 'dis', label: () => '禁用子菜单', disabled: () => true },
            null,
            true,
          ),
          createComponent(FitSubMenu, { index: () => '3', label: () => '系统' }, null, true),
          createComponent(Probe, null, null, true),
        ],
      },
    })
    await h.rerender()
    expect(h.emitted().open).toEqual([['3']])
    expect(h.emitted().close).toBeUndefined()
    expect(h.emitted().select).toEqual([['absent']])
    h.unmount()
  })

  it('键盘边界：全禁用空列表与未知按键忽略；普通项展开/收起键不响应；未聚焦时移到首项', () => {
    const allDisabled: FitMenuItemData[] = [{ key: '1', label: '禁用', disabled: true }]
    const h0 = mountVapor(FitMenu, { props: { items: allDisabled } })
    key(h0.container.querySelector('.fit-menu') as HTMLElement, 'ArrowDown')
    expect(document.activeElement).not.toBe(byText(h0.container, '禁用'))
    h0.unmount()

    const h = mountVapor(FitMenu, { props: { items } })
    const nav = h.container.querySelector('.fit-menu') as HTMLElement
    key(nav, 'a') // 未知按键忽略
    key(nav, 'ArrowDown') // 焦点不在菜单项上 → 移到首项
    expect(document.activeElement).toBe(byText(h.container, '首页'))
    const first = byText(h.container, '首页')
    key(first, 'ArrowRight') // 普通项不展开
    key(first, 'ArrowLeft') // 顶级普通项不收起
    expect(h.emitted().open).toBeUndefined()
    expect(h.emitted().close).toBeUndefined()
    ;(document.activeElement as HTMLElement).blur()
    key(nav, 'ArrowLeft') // 焦点不在条目上 → 忽略
    h.unmount()
  })

  it('uniqueOpened 展开时关闭同级其他子菜单', async () => {
    const two: FitMenuItemData[] = [
      { key: 'a', label: '甲', children: [{ key: 'a1', label: '甲一' }] },
      { key: 'b', label: '乙', children: [{ key: 'b1', label: '乙一' }] },
    ]
    const h = mountVapor(FitMenu, { props: { items: two, uniqueOpened: true } })
    byText(h.container, '甲').click()
    await h.rerender()
    byText(h.container, '乙').click()
    await h.rerender()
    expect(h.emitted().close?.[0]).toEqual(['a'])
    expect(byText(h.container, '甲').getAttribute('aria-expanded')).toBe('false')
    expect(byText(h.container, '乙').getAttribute('aria-expanded')).toBe('true')
    h.unmount()
  })

  it('递归子菜单：孙级展开与选中', async () => {
    const nested: FitMenuItemData[] = [
      {
        key: 'a',
        label: '一级',
        children: [{ key: 'a-b', label: '二级', children: [{ key: 'a-b-c', label: '三级' }] }],
      },
    ]
    const h = mountVapor(FitMenu, { props: { items: nested, defaultOpeneds: ['a', 'a-b'] } })
    byText(h.container, '三级').click()
    expect(h.emitted().select?.[0]).toEqual(['a-b-c'])
    h.unmount()
  })

  it('collapse 时子菜单内容隐藏且子项不参与键盘导航', async () => {
    const h = mountVapor(FitMenu, { props: { items, defaultOpeneds: ['3'], collapse: true } })
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(list.style.display).toBe('none')
    const first = byText(h.container, '首页')
    first.focus()
    key(first, 'ArrowDown')
    expect(document.activeElement).toBe(byText(h.container, '用户管理'))
    h.unmount()
  })

  it('collapse 时展开键与点击均不展开、不 emit open（事件与视觉一致，minor-4 回归）', async () => {
    const h = mountVapor(FitMenu, { props: { items, collapse: true } })
    const title = byText(h.container, '系统设置')
    title.focus()
    key(title, 'ArrowRight')
    title.click()
    await h.rerender()
    expect(h.emitted().open).toBeUndefined()
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(list.style.display).toBe('none')
    // 解除折叠后恢复正常展开
    await h.setProps({ collapse: false })
    byText(h.container, '系统设置').click()
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    h.unmount()
  })

  it('horizontal 顶级下拉层级经 nextZIndex 分配（≥2001），重开递增；vertical 不内联', async () => {
    const h = mountVapor(FitMenu, {
      props: { items, mode: 'horizontal', defaultOpeneds: ['3'] },
    })
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    const first = Number(list.style.zIndex)
    expect(first).toBeGreaterThanOrEqual(2001)
    const title = byText(h.container, '系统设置')
    title.click()
    await h.rerender()
    title.click()
    await h.rerender()
    expect(Number(list.style.zIndex)).toBeGreaterThan(first)
    h.unmount()
    const v = mountVapor(FitMenu, { props: { items, defaultOpeneds: ['3'] } })
    const vList = v.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(vList.style.zIndex).toBe('')
    v.unmount()
  })

  it('键盘 vertical：ArrowDown/ArrowUp 循环移动焦点，跳过 disabled 与隐藏项；Home/End 首尾', async () => {
    const withDisabled: FitMenuItemData[] = [
      { key: '1', label: '首页' },
      { key: '2', label: '禁用', disabled: true },
      { key: '3', label: '尾页' },
    ]
    const h = mountVapor(FitMenu, { props: { items: withDisabled } })
    const first = byText(h.container, '首页')
    first.focus()
    key(first, 'ArrowDown')
    expect(document.activeElement).toBe(byText(h.container, '尾页'))
    key(document.activeElement as HTMLElement, 'ArrowDown')
    expect(document.activeElement).toBe(first)
    key(first, 'ArrowUp')
    expect(document.activeElement).toBe(byText(h.container, '尾页'))
    key(document.activeElement as HTMLElement, 'Home')
    expect(document.activeElement).toBe(first)
    key(first, 'End')
    expect(document.activeElement).toBe(byText(h.container, '尾页'))
    h.unmount()
  })

  it('键盘 vertical：ArrowRight 展开子菜单，ArrowLeft 收起并聚焦父标题', async () => {
    const h = mountVapor(FitMenu, { props: { items } })
    const title = byText(h.container, '系统设置')
    title.focus()
    key(title, 'ArrowRight')
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    // 展开后 ArrowDown 可进入子项
    key(title, 'ArrowDown')
    const child = byText(h.container, '基本设置')
    expect(document.activeElement).toBe(child)
    // 子项 ArrowLeft 收起父级并聚焦父标题
    key(child, 'ArrowLeft')
    await h.rerender()
    expect(h.emitted().close?.[0]).toEqual(['3'])
    expect(document.activeElement).toBe(title)
    // 标题已展开时 ArrowLeft 直接收起自身
    key(title, 'ArrowRight')
    await h.rerender()
    key(title, 'ArrowLeft')
    await h.rerender()
    expect(h.emitted().close).toHaveLength(2)
    h.unmount()
  })

  it('键盘 horizontal：ArrowRight/ArrowLeft 移动，ArrowDown 展开，ArrowUp 收起', async () => {
    const h = mountVapor(FitMenu, { props: { items, mode: 'horizontal' } })
    const first = byText(h.container, '首页')
    first.focus()
    key(first, 'ArrowRight')
    expect(document.activeElement).toBe(byText(h.container, '用户管理'))
    key(document.activeElement as HTMLElement, 'ArrowRight')
    const title = byText(h.container, '系统设置')
    expect(document.activeElement).toBe(title)
    key(title, 'ArrowDown')
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    key(title, 'ArrowUp')
    await h.rerender()
    expect(h.emitted().close?.[0]).toEqual(['3'])
    h.unmount()
  })

  it('horizontal：选中子项后收起全部已展开子菜单（下拉不残留，e2e 回归）', async () => {
    const h = mountVapor(FitMenu, {
      props: { items, mode: 'horizontal', defaultOpeneds: ['3'] },
    })
    byText(h.container, '基本设置').click()
    await h.rerender()
    expect(h.emitted().select?.[0]).toEqual(['3-1'])
    expect(h.emitted().close?.[0]).toEqual(['3'])
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(list.style.display).toBe('none')
    h.unmount()
  })

  it('horizontal + hover：mouseenter 立即展开，mouseleave 300ms 延迟收起；卸载清理定时器', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitMenu, { props: { items, mode: 'horizontal', menuTrigger: 'hover' } })
    const li = h.container.querySelector('.fit-menu__submenu') as HTMLElement
    const title = byText(h.container, '系统设置')
    mouse(li, 'mouseenter')
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    // hover 模式下点击标题不切换
    title.click()
    expect(h.emitted().close).toBeUndefined()
    mouse(li, 'mouseleave')
    vi.advanceTimersByTime(299)
    await h.rerender()
    expect(h.emitted().close).toBeUndefined()
    vi.advanceTimersByTime(1)
    await h.rerender()
    expect(h.emitted().close?.[0]).toEqual(['3'])
    // 卸载后定时器不再触发
    mouse(li, 'mouseenter')
    await h.rerender()
    mouse(li, 'mouseleave')
    h.unmount()
    vi.advanceTimersByTime(300)
    expect(h.emitted().close).toHaveLength(1)
  })

  it('vertical 下 hover 触发不生效；horizontal + click 正常点击切换', async () => {
    const h = mountVapor(FitMenu, { props: { items, menuTrigger: 'hover' } })
    const li = h.container.querySelector('.fit-menu__submenu') as HTMLElement
    mouse(li, 'mouseenter')
    await h.rerender()
    expect(h.emitted().open).toBeUndefined()
    byText(h.container, '系统设置').click()
    await h.rerender()
    expect(h.emitted().open?.[0]).toEqual(['3'])
    h.unmount()
    const h2 = mountVapor(FitMenu, { props: { items, mode: 'horizontal' } })
    byText(h2.container, '系统设置').click()
    await h2.rerender()
    expect(h2.emitted().open?.[0]).toEqual(['3'])
    h2.unmount()
  })

  it('ARIA：子菜单 aria-controls 关联列表 id，ariaLabel 可自定义', () => {
    const h = mountVapor(FitMenu, { props: { items, ariaLabel: '主导航' } })
    const root = h.container.querySelector('.fit-menu') as HTMLElement
    expect(root.getAttribute('aria-label')).toBe('主导航')
    const title = byText(h.container, '系统设置')
    const list = h.container.querySelector('.fit-menu__submenu-list') as HTMLElement
    expect(title.getAttribute('aria-controls')).toBe(list.id)
    expect(list.id).not.toBe('')
    h.unmount()
  })
})

describe('FitMenu + FitMenuItem/FitSubMenu 注册模式（provide/inject）', () => {
  it('注册渲染与点击选中：v-model 回流到宿主', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    expect(buttons(h.container).length).toBeGreaterThanOrEqual(4)
    expect(h.container.querySelector('.active-state')?.textContent).toBe('home')
    expect(byText(h.container, '首页').classList.contains('is-active')).toBe(true)
    byText(h.container, '消息').click()
    await h.rerender()
    expect(h.container.querySelector('.active-state')?.textContent).toBe('news')
    expect(byText(h.container, '消息').getAttribute('aria-current')).toBe('page')
    h.unmount()
  })

  it('v-if 注销：移除的菜单项不再渲染', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    expect(byText(h.container, '消息')).toBeTruthy()
    ;(h.container.querySelector('.toggle-extra') as HTMLButtonElement).click()
    await h.rerender()
    expect(buttons(h.container).some((b) => b.textContent?.includes('消息'))).toBe(false)
    h.unmount()
  })

  it('组件模式子菜单展开与嵌套选中', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    byText(h.container, '系统').click()
    await h.rerender()
    byText(h.container, '安全').click()
    await h.rerender()
    byText(h.container, '密码').click()
    await h.rerender()
    expect(h.container.querySelector('.active-state')?.textContent).toBe('sys-sec-pwd')
    h.unmount()
  })

  it('label 默认插槽与 icon 插槽自定义内容', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    expect(h.container.querySelector('.fit-menu__item .custom-label')).not.toBeNull()
    expect(h.container.querySelector('.fit-menu__icon .custom-icon')).not.toBeNull()
    h.unmount()
  })

  it('子菜单 icon/title 插槽与 icon prop 渲染', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    expect(h.container.querySelector('.fit-menu__submenu-title .custom-sub-icon')).not.toBeNull()
    expect(byText(h.container, '安全').querySelector('.fit-menu__icon')).not.toBeNull()
    h.unmount()
  })

  it('v-if 注销子菜单：移除后不再渲染且不参与键盘导航', async () => {
    const h = mountVapor(MenuHost)
    await h.rerender()
    ;(h.container.querySelector('.toggle-sys') as HTMLButtonElement).click()
    await h.rerender()
    expect(buttons(h.container).some((b) => b.textContent?.includes('系统'))).toBe(false)
    const first = byText(h.container, '首页')
    first.focus()
    key(first, 'ArrowDown')
    expect(document.activeElement).toBe(byText(h.container, '消息'))
    h.unmount()
  })
})

describe('FitSubMenu 独立挂载（无 FitMenu 上下文）', () => {
  it('无上下文可渲染；点击与 hover 均安全无操作', () => {
    const h = mountVapor(FitSubMenu, {
      props: { index: 's', label: '独立子菜单' },
      slots: { default: '子内容' },
    })
    const title = h.container.querySelector('.fit-menu__submenu-title') as HTMLButtonElement
    expect(title.getAttribute('aria-expanded')).toBe('false')
    title.click()
    const li = h.container.querySelector('.fit-menu__submenu') as HTMLElement
    mouse(li, 'mouseenter')
    mouse(li, 'mouseleave')
    expect(title.getAttribute('aria-expanded')).toBe('false')
    h.unmount()
  })
})

describe('FitMenuItem 独立挂载（无 FitMenu 上下文）', () => {
  it('无上下文可渲染，点击安全；icon prop 渲染图标；无 title/缩进样式', () => {
    const h = mountVapor(FitMenuItem, {
      props: { index: 'x', label: '独立', icon: menuArrowIcon },
    })
    const btn = h.container.querySelector('button.fit-menu__item') as HTMLButtonElement
    expect(btn.textContent).toContain('独立')
    expect(btn.querySelector('.fit-menu__icon')).not.toBeNull()
    expect(btn.hasAttribute('title')).toBe(false)
    expect(btn.hasAttribute('style')).toBe(false)
    btn.click()
    expect(btn.hasAttribute('aria-current')).toBe(false)
    h.unmount()
  })
})
