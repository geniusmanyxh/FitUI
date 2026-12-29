import { computed, createComponent, createTextNode, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitButton } from '../../button'
import FitDropdown from '../dropdown.vue'
import FitDropdownMenu from '../dropdown-menu.vue'
import FitDropdownItem from '../dropdown-item.vue'

/** 菜单插槽：FitDropdownMenu + 若干 FitDropdownItem（Vapor createComponent 组装）。 */
function menuSlot(
  items: Array<Record<string, unknown>> = [
    { command: 'edit' },
    { command: 'copy' },
    { command: 'delete', divided: true },
  ],
) {
  return () =>
    createComponent(
      FitDropdownMenu,
      null,
      {
        default: () =>
          items.map((props, index) => {
            const raw: Record<string, () => unknown> = {}
            for (const [k, v] of Object.entries(props)) raw[k] = () => v
            return createComponent(
              FitDropdownItem,
              raw,
              { default: () => createTextNode(`项目${index + 1}`) },
              true,
            )
          }),
      },
      true,
    )
}

function trigger(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-dropdown__trigger')
  expect(el).not.toBeNull()
  return el!
}

function menu(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-dropdown__menu')
  expect(el).not.toBeNull()
  return el!
}

function itemEls(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.fit-dropdown__item'))
}

function key(el: HTMLElement | Document, k: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

function pressEscape(): void {
  key(document, 'Escape')
}

function mouse(el: HTMLElement, type: 'mouseenter' | 'mouseleave'): void {
  el.dispatchEvent(new MouseEvent(type))
}

function darkConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => 'md' as const),
      teleportProps: computed(() => ({
        'data-fit-theme': 'dark' as const,
        style: { '--fit-color-primary': '#123456' },
      })),
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
  document.querySelectorAll('.fit-dropdown__menu').forEach((el) => el.remove())
})

describe('FitDropdown', () => {
  it('打开渲染：trigger/menu 插槽 + role=menu/menuitem + aria-haspopup/expanded/controls + 主题继承（旧用例1/2/3 对照，listbox→menu）', async () => {
    const h = mountVapor(FitDropdown, {
      props: { open: true },
      slots: { trigger: '下拉菜单', menu: menuSlot() },
      provide: darkConfig(),
    })
    await nextTick()
    // 旧用例1：dropdown_wrapper → fit-dropdown 根
    expect(h.container.querySelector('.fit-dropdown')).not.toBeNull()
    // 旧用例2：dropdown_trigger → fit-dropdown__trigger + trigger 插槽文本
    const t = trigger(h)
    expect(t.textContent).toContain('下拉菜单')
    // 旧用例3：role=button 保留；aria-haspopup listbox→menu（破坏性变更，见报告）
    expect(t.getAttribute('role')).toBe('button')
    expect(t.getAttribute('aria-haspopup')).toBe('menu')
    expect(t.getAttribute('aria-expanded')).toBe('true')
    expect(t.getAttribute('tabindex')).toBe('0')
    const m = menu()
    expect(t.getAttribute('aria-controls')).toBe(m.id)
    expect(document.body.contains(m)).toBe(true)
    expect(h.container.contains(m)).toBe(false)
    expect(m.getAttribute('role')).toBe('menu')
    expect(m.getAttribute('data-fit-theme')).toBe('dark')
    expect(m.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    expect(Number(m.style.zIndex)).toBeGreaterThanOrEqual(2001)
    const items = itemEls()
    expect(items).toHaveLength(3)
    for (const item of items) {
      expect(item.getAttribute('role')).toBe('menuitem')
      expect(item.getAttribute('tabindex')).toBe('-1')
    }
    expect(h.emitted().open).toEqual([[]])
    await h.setProps({ open: false })
    expect(menu().style.display).toBe('none')
    expect(trigger(h).getAttribute('aria-expanded')).toBe('false')
    h.unmount()
  })

  it('placement 可配置并标注实际方位', async () => {
    const h = mountVapor(FitDropdown, {
      props: { open: true, placement: 'top-end' },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    await nextTick()
    expect(menu().hasAttribute('data-placement')).toBe(true)
    h.unmount()
  })

  it('click 触发开；点击 item 发 command 并 close(item)；hideOnClick=false 不关；无 command 只关闭', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    trigger(h).click()
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    expect(h.emitted().open).toEqual([[]])
    itemEls()[0]!.click()
    await nextTick()
    expect(h.emitted().command).toEqual([['edit']])
    expect(h.emitted().close).toEqual([['item']])
    expect(menu().style.display).toBe('none')
    h.unmount()
    const h2 = mountVapor(FitDropdown, {
      props: { hideOnClick: false },
      slots: { trigger: '触发', menu: menuSlot([{ command: 1 }, {}]) },
    })
    trigger(h2).click()
    await nextTick()
    itemEls()[0]!.click()
    await nextTick()
    expect(h2.emitted().command).toEqual([[1]])
    expect(menu().style.display).not.toBe('none')
    itemEls()[1]!.click()
    await nextTick()
    expect(h2.emitted().command).toEqual([[1]])
    expect(h2.emitted().close).toBeUndefined()
    h2.unmount()
  })

  it('item disabled 不发 command；divided 分隔线类', async () => {
    const h = mountVapor(FitDropdown, {
      props: { open: true },
      slots: {
        trigger: '触发',
        menu: menuSlot([
          { command: 'a', disabled: true },
          { command: 'b', divided: true },
        ]),
      },
    })
    await nextTick()
    const items = itemEls()
    expect(items[0]!.hasAttribute('disabled')).toBe(true)
    items[0]!.click()
    await nextTick()
    expect(h.emitted().command).toBeUndefined()
    expect(items[1]!.classList.contains('is-divided')).toBe(true)
    items[1]!.click()
    await nextTick()
    expect(h.emitted().command).toEqual([['b']])
    h.unmount()
  })

  it('外部点击 close(outside)；浮层内点击不关；再点触发器 close(trigger)', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    trigger(h).click()
    await nextTick()
    menu().click()
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    trigger(h).click()
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger']])
    trigger(h).click()
    await nextTick()
    document.body.click()
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger'], ['outside']])
    h.unmount()
  })

  it('Esc 仅关最顶层，嵌套 z-index 递增；关闭后焦点还原触发器；非模态不锁滚动', async () => {
    const a = mountVapor(FitDropdown, { slots: { trigger: FitButton, menu: menuSlot() } })
    const buttonA = trigger(a).querySelector('button')!
    buttonA.focus()
    trigger(a).click()
    await nextTick()
    // 活集合：第二个实例挂载后 menus[1] 自动可见（querySelectorAll 是静态快照）
    const menus = document.getElementsByClassName(
      'fit-dropdown__menu',
    ) as HTMLCollectionOf<HTMLElement>
    const zA = Number(menus[0]!.style.zIndex)
    const b = mountVapor(FitDropdown, { slots: { trigger: FitButton, menu: menuSlot() } })
    const buttonB = trigger(b).querySelector('button')!
    buttonB.focus()
    trigger(b).click()
    await nextTick()
    const zB = Number(menus[1]!.style.zIndex)
    expect(zB).toBeGreaterThan(zA)
    expect(document.body.style.overflow).toBe('')
    // 焦点移入内层菜单项：Esc 关闭后还原到打开前的触发按钮
    menus[1]!.querySelector<HTMLElement>('.fit-dropdown__item')!.focus()
    pressEscape()
    await nextTick()
    expect(menus[0]!.style.display).not.toBe('none')
    expect(menus[1]!.style.display).toBe('none')
    expect(b.emitted().close).toEqual([['escape']])
    expect(a.emitted().close).toBeUndefined()
    expect(document.activeElement).toBe(buttonB)
    pressEscape()
    await nextTick()
    expect(menus[0]!.style.display).toBe('none')
    expect(a.emitted().close).toEqual([['escape']])
    expect(document.body.style.overflow).toBe('')
    b.unmount()
    a.unmount()
  })

  it('触发器键盘：Enter/Space/ArrowDown 开并聚焦首项，ArrowUp 开并聚焦末项', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    const t = trigger(h)
    const down = key(t, 'ArrowDown')
    await nextTick()
    expect(down.defaultPrevented).toBe(true)
    expect(menu().style.display).not.toBe('none')
    expect(document.activeElement).toBe(itemEls()[0])
    pressEscape()
    await nextTick()
    key(t, 'ArrowUp')
    await nextTick()
    expect(document.activeElement).toBe(itemEls()[2])
    pressEscape()
    await nextTick()
    key(t, 'Enter')
    await nextTick()
    expect(document.activeElement).toBe(itemEls()[0])
    pressEscape()
    await nextTick()
    key(t, ' ')
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    expect(document.activeElement).toBe(itemEls()[0])
    h.unmount()
  })

  it('菜单导航：ArrowDown/Up 循环跳过 disabled，Home/End 首末项', async () => {
    const h = mountVapor(FitDropdown, {
      slots: {
        trigger: '触发',
        menu: menuSlot([{ command: 'a' }, { command: 'b', disabled: true }, { command: 'c' }]),
      },
    })
    key(trigger(h), 'ArrowDown')
    await nextTick()
    const items = itemEls()
    expect(document.activeElement).toBe(items[0])
    key(menu(), 'ArrowDown')
    expect(document.activeElement).toBe(items[2])
    key(menu(), 'ArrowDown')
    expect(document.activeElement).toBe(items[0])
    key(menu(), 'ArrowUp')
    expect(document.activeElement).toBe(items[2])
    key(menu(), 'Home')
    expect(document.activeElement).toBe(items[0])
    key(menu(), 'End')
    expect(document.activeElement).toBe(items[2])
    h.unmount()
  })

  it('Tab 关闭 close(tab) 且不抢焦点', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    key(trigger(h), 'ArrowDown')
    await nextTick()
    const first = itemEls()[0]!
    expect(document.activeElement).toBe(first)
    key(menu(), 'Tab')
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['tab']])
    expect(document.activeElement).toBe(first)
    h.unmount()
  })

  it('hover 触发：mouseenter 开 / mouseleave 延时关；菜单 mouseenter 取消隐藏', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitDropdown, {
      props: { trigger: 'hover' },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    mouse(trigger(h), 'mouseenter')
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    mouse(trigger(h), 'mouseleave')
    vi.advanceTimersByTime(100)
    mouse(menu(), 'mouseenter')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    mouse(menu(), 'mouseleave')
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger']])
    h.unmount()
  })

  it('disabled：点击/键盘无效、tabindex=-1 + aria-disabled；打开中置 disabled 立即关闭', async () => {
    const h = mountVapor(FitDropdown, {
      props: { disabled: true },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    const t = trigger(h)
    expect(t.getAttribute('tabindex')).toBe('-1')
    expect(t.getAttribute('aria-disabled')).toBe('true')
    t.click()
    key(t, 'Enter')
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().open).toBeUndefined()
    h.unmount()
    const h2 = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    trigger(h2).click()
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    await h2.setProps({ disabled: true })
    expect(menu().style.display).toBe('none')
    h2.unmount()
  })

  it('v-model:open 受控：点击发 update:open，父级回流控制显隐', async () => {
    const h = mountVapor(FitDropdown, {
      props: { open: false },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    trigger(h).click()
    await nextTick()
    expect(h.emitted()['update:open']).toEqual([[true]])
    expect(menu().style.display).toBe('none')
    await h.setProps({ open: true })
    expect(menu().style.display).not.toBe('none')
    await h.setProps({ open: false })
    expect(menu().style.display).toBe('none')
    h.unmount()
  })

  it('teleport=false 内联渲染；卸载清理浮层与全局监听', async () => {
    const h = mountVapor(FitDropdown, {
      props: { open: true, teleport: false },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    await nextTick()
    const m = menu()
    expect(h.container.contains(m)).toBe(true)
    expect(m.style.position).toBe('absolute')
    expect(m.classList.contains('is-inline')).toBe(true)
    h.unmount()
    expect(document.querySelector('.fit-dropdown__menu')).toBeNull()
    expect(() => pressEscape()).not.toThrow()
    expect(() => document.body.click()).not.toThrow()
  })

  it('Menu/Item 脱离 FitDropdown 使用时抛错', () => {
    expect(() => mountVapor(FitDropdownMenu)).toThrow()
    expect(() => mountVapor(FitDropdownItem)).toThrow()
  })

  it('click 模式 trigger/menu 的 mouseenter/mouseleave 不改变显隐', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    mouse(trigger(h), 'mouseenter')
    mouse(trigger(h), 'mouseleave')
    await nextTick()
    expect(menu().style.display).toBe('none')
    await h.setProps({ open: true })
    mouse(menu(), 'mouseenter')
    mouse(menu(), 'mouseleave')
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    h.unmount()
  })

  it('焦点不在项上方向键定位首/末；全禁用不定位；Space 打开聚焦首项', async () => {
    // 焦点不在项上（moveFocus current<0）：ArrowDown→首项、ArrowUp→末项
    const h2 = mountVapor(FitDropdown, {
      props: { open: true },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    await nextTick()
    trigger(h2).focus()
    key(menu(), 'ArrowDown')
    expect(document.activeElement).toBe(itemEls()[0])
    trigger(h2).focus()
    key(menu(), 'ArrowUp')
    expect(document.activeElement).toBe(itemEls()[2])
    h2.unmount()
    // 全禁用：enabled 为空，方向键不定位
    const h3 = mountVapor(FitDropdown, {
      props: { open: true },
      slots: { trigger: '触发', menu: menuSlot([{ command: 'a', disabled: true }]) },
    })
    await nextTick()
    key(menu(), 'ArrowDown')
    expect(document.activeElement).not.toBe(itemEls()[0])
    h3.unmount()
    // Space 打开并聚焦首项
    const h4 = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    key(trigger(h4), ' ')
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    expect(document.activeElement).toBe(itemEls()[0])
    h4.unmount()
  })
})

describe('FitDropdown 边界补充（E02）', () => {
  it('hover 未打开时 mouseleave 不排程关闭；触发器非导航键不响应', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitDropdown, {
      props: { trigger: 'hover' },
      slots: { trigger: '触发', menu: menuSlot() },
    })
    mouse(trigger(h), 'mouseleave')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(h.emitted().close).toBeUndefined()
    const other = key(trigger(h), 'a')
    expect(other.defaultPrevented).toBe(false)
    await nextTick()
    expect(menu().style.display).toBe('none')
    h.unmount()
  })

  it('openMenu 在 nextTick 前被外部点击关闭：不聚焦菜单项', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    key(trigger(h), 'Enter')
    document.body.click()
    await nextTick()
    expect(menu().style.display).toBe('none')
    expect(itemEls().some((el) => el === document.activeElement)).toBe(false)
    expect(h.emitted().close).toEqual([['outside']])
    h.unmount()
  })

  it('初始关闭时置 disabled 不产生多余 close；恢复 enabled 后可正常打开', async () => {
    const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
    await h.setProps({ disabled: true })
    expect(h.emitted().close).toBeUndefined()
    await h.setProps({ disabled: false })
    trigger(h).click()
    await nextTick()
    expect(menu().style.display).not.toBe('none')
    expect(h.emitted().open).toHaveLength(1)
    h.unmount()
  })

  it('rememberFocus：activeElement 非 HTMLElement 时不记录还原目标', async () => {
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get: () => ({ tagName: 'FAKE' }),
    })
    try {
      const h = mountVapor(FitDropdown, { slots: { trigger: '触发', menu: menuSlot() } })
      trigger(h).click()
      await nextTick()
      expect(menu().style.display).not.toBe('none')
      pressEscape()
      await nextTick()
      expect(menu().style.display).toBe('none')
      h.unmount()
    } finally {
      Reflect.deleteProperty(document, 'activeElement')
    }
  })
})
