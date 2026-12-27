// E02 优先补测：跨组件弹层嵌套（Dialog/Drawer/Popover/Dropdown/Tooltip/Select）
// 的 ESC 顶层栈、焦点恢复与全局事件监听器释放。
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitDialog from '../../dialog/dialog.vue'
import FitDrawer from '../../drawer/drawer.vue'
import FitDropdown from '../../dropdown/dropdown.vue'
import FitPopover from '../../popover/popover.vue'
import FitSelect from '../../select/select.vue'
import FitTooltip from '../../tooltip/tooltip.vue'

function pressEscape(): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
}

function click(el: Element): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

afterEach(() => {
  document
    .querySelectorAll(
      '.fit-dialog, .fit-drawer, .fit-popover, .fit-dropdown__menu, .fit-tooltip__popper, .fit-select__dropdown',
    )
    .forEach((el) => el.remove())
})

describe('跨组件弹层嵌套：ESC 仅关闭最顶层', () => {
  it('六类浮层同时打开：ESC 按打开顺序逆序逐层关闭', async () => {
    const dialog = mountVapor(FitDialog, { props: { open: true, title: '对话框' } })
    await nextTick()
    const drawer = mountVapor(FitDrawer, { props: { open: true, title: '抽屉' } })
    await nextTick()
    const popover = mountVapor(FitPopover, { props: { content: '气泡' } })
    click(popover.container.querySelector('.fit-popover__trigger')!)
    await nextTick()
    const dropdown = mountVapor(FitDropdown, {
      slots: { trigger: '菜单', menu: '菜单内容' },
    })
    click(dropdown.container.querySelector('.fit-dropdown__trigger')!)
    await nextTick()
    const tooltip = mountVapor(FitTooltip, { props: { content: '提示' } })
    tooltip.container.querySelector('.fit-tooltip')!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    const select = mountVapor(FitSelect, {
      props: { modelValue: '', options: [{ value: '1', label: '选项1' }] },
    })
    click(select.container.querySelector('[role="combobox"]')!)
    await nextTick()

    // 1) Select 顶层关闭
    pressEscape()
    await nextTick()
    expect(select.emitted()['visible-change']).toEqual([[true], [false]])
    expect(tooltip.emitted().close).toBeUndefined()
    // 2) Tooltip 关闭
    pressEscape()
    await nextTick()
    expect(tooltip.emitted().close).toEqual([['escape']])
    expect(dropdown.emitted().close).toBeUndefined()
    // 3) Dropdown 关闭
    pressEscape()
    await nextTick()
    expect(dropdown.emitted().close).toEqual([['escape']])
    expect(popover.emitted().close).toBeUndefined()
    // 4) Popover 关闭
    pressEscape()
    await nextTick()
    expect(popover.emitted().close).toEqual([['escape']])
    expect(drawer.emitted().close).toBeUndefined()
    // 5) Drawer 关闭（受控回流后出栈）
    pressEscape()
    await nextTick()
    expect(drawer.emitted().close).toEqual([['escape']])
    expect(dialog.emitted().close).toBeUndefined()
    await drawer.setProps({ open: false })
    // 6) Dialog 关闭
    pressEscape()
    await nextTick()
    expect(dialog.emitted().close).toEqual([['escape']])
    await dialog.setProps({ open: false })

    select.unmount()
    tooltip.unmount()
    dropdown.unmount()
    popover.unmount()
    drawer.unmount()
    dialog.unmount()
  })

  it('嵌套 Dialog：关闭内层还原焦点到外层，关闭外层还原到触发元素', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const outer = mountVapor(FitDialog, { props: { open: true, title: '外层' } })
    await nextTick()
    const outerPanel = document.querySelector<HTMLElement>('.fit-dialog__panel')!
    expect(document.activeElement).toBe(outerPanel)
    const inner = mountVapor(FitDialog, { props: { open: true, title: '内层' } })
    await nextTick()
    const panels = document.querySelectorAll<HTMLElement>('.fit-dialog__panel')
    const innerPanel = panels[panels.length - 1]!
    expect(document.activeElement).toBe(innerPanel)
    await inner.setProps({ open: false })
    expect(document.activeElement).toBe(outerPanel)
    await outer.setProps({ open: false })
    expect(document.activeElement).toBe(trigger)
    inner.unmount()
    outer.unmount()
    trigger.remove()
  })

  it('非模态浮层焦点移至外部元素后关闭：不抢占焦点', async () => {
    const popover = mountVapor(FitPopover, {
      props: { content: '内容' },
      slots: { default: '触发' },
    })
    const trigger = popover.container.querySelector<HTMLElement>('.fit-popover__trigger')!
    trigger.focus()
    click(trigger)
    await nextTick()
    const external = document.createElement('input')
    document.body.appendChild(external)
    external.focus()
    pressEscape()
    await nextTick()
    expect(popover.emitted().close).toEqual([['escape']])
    expect(document.activeElement).toBe(external)
    external.remove()
    popover.unmount()
  })
})

describe('跨组件弹层：全局事件监听器释放', () => {
  it('全部关闭后移除 document keydown/click/pointerdown 监听', async () => {
    const addSpy = vi.spyOn(document, 'addEventListener')
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    try {
      const dialog = mountVapor(FitDialog, { props: { open: true } })
      await nextTick()
      const popover = mountVapor(FitPopover, { props: { content: '内容' } })
      click(popover.container.querySelector('.fit-popover__trigger')!)
      await nextTick()
      const count = (spy: typeof addSpy, type: string) =>
        spy.mock.calls.filter(([eventType]) => eventType === type).length
      const before = {
        keydownAdd: count(addSpy, 'keydown'),
        keydownRemove: count(removeSpy, 'keydown'),
        clickAdd: count(addSpy, 'click'),
        clickRemove: count(removeSpy, 'click'),
        pointerAdd: count(addSpy, 'pointerdown'),
        pointerRemove: count(removeSpy, 'pointerdown'),
      }
      expect(before.keydownAdd).toBeGreaterThan(0)
      expect(before.clickAdd).toBeGreaterThan(0)
      expect(before.pointerAdd).toBeGreaterThan(0)
      // 先关闭顶层 Popover（Esc 出栈），再关闭 Dialog（受控回流出栈）
      pressEscape()
      await nextTick()
      expect(popover.emitted().close).toEqual([['escape']])
      await dialog.setProps({ open: false })
      expect(count(removeSpy, 'keydown')).toBeGreaterThan(before.keydownRemove)
      expect(count(removeSpy, 'click')).toBeGreaterThan(before.clickRemove)
      expect(count(removeSpy, 'pointerdown')).toBeGreaterThan(before.pointerRemove)
      expect(() => pressEscape()).not.toThrow()
      expect(() => document.body.click()).not.toThrow()
      dialog.unmount()
      popover.unmount()
    } finally {
      addSpy.mockRestore()
      removeSpy.mockRestore()
    }
  })

  it('打开状态下卸载组件：监听器随 scope dispose 释放，后续事件不抛错', async () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    try {
      const dialog = mountVapor(FitDialog, { props: { open: true } })
      await nextTick()
      const drawer = mountVapor(FitDrawer, { props: { open: true } })
      await nextTick()
      const tooltip = mountVapor(FitTooltip, { props: { open: true, content: '提示' } })
      await nextTick()
      const dropdown = mountVapor(FitDropdown, {
        props: { open: true },
        slots: { trigger: '触发', menu: '菜单' },
      })
      await nextTick()
      const select = mountVapor(FitSelect, {
        props: { modelValue: '', options: [{ value: '1', label: '选项1' }] },
      })
      click(select.container.querySelector('[role="combobox"]')!)
      await nextTick()
      const before = removeSpy.mock.calls.filter(([type]) => type === 'keydown').length
      dialog.unmount()
      drawer.unmount()
      tooltip.unmount()
      dropdown.unmount()
      select.unmount()
      const after = removeSpy.mock.calls.filter(([type]) => type === 'keydown').length
      expect(after).toBeGreaterThan(before)
      expect(() => pressEscape()).not.toThrow()
      expect(() => document.body.click()).not.toThrow()
      expect(document.body.style.overflow).toBe('')
    } finally {
      removeSpy.mockRestore()
    }
  })
})
