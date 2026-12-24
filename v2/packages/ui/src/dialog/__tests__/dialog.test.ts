import { computed, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitDialog from '../dialog.vue'

/** Teleport 到 body：从 document 查询浮层根节点。 */
function dialogRoot(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-dialog')
  expect(el).not.toBeNull()
  return el!
}

function panel(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-dialog__panel')
  expect(el).not.toBeNull()
  return el!
}

function pressEscape(): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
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

describe('FitDialog', () => {
  it('打开渲染：Teleport body + role=dialog + aria-modal + aria-labelledby + 主题继承', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, title: '提示' },
      provide: darkConfig(),
    })
    await nextTick()
    const root = dialogRoot()
    expect(document.body.contains(root)).toBe(true)
    expect(h.container.contains(root)).toBe(false)
    expect(root.getAttribute('data-fit-theme')).toBe('dark')
    expect(root.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    const p = panel()
    expect(p.getAttribute('role')).toBe('dialog')
    expect(p.getAttribute('aria-modal')).toBe('true')
    const titleEl = p.querySelector('.fit-dialog__title')
    expect(titleEl?.textContent).toBe('提示')
    expect(p.getAttribute('aria-labelledby')).toBe(titleEl?.id)
    expect(h.emitted().open).toEqual([[]])
    h.unmount()
  })

  it('关闭态默认隐藏（v-show），z-index 经 nextZIndex 分配且递增', async () => {
    const a = mountVapor(FitDialog, { props: { open: false } })
    await nextTick()
    expect(dialogRoot().style.display).toBe('none')
    await a.setProps({ open: true })
    const z1 = Number(dialogRoot().style.zIndex)
    expect(z1).toBeGreaterThanOrEqual(2001)
    const b = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    const roots = document.querySelectorAll<HTMLElement>('.fit-dialog')
    const z2 = Number(roots[roots.length - 1]!.style.zIndex)
    expect(z2).toBeGreaterThan(z1)
    // 重新打开重新分配更高层级
    await a.setProps({ open: false })
    await a.setProps({ open: true })
    expect(Number(dialogRoot().style.zIndex)).toBeGreaterThan(z2)
    b.unmount()
    a.unmount()
  })

  it('关闭按钮：update:open false + close(close-button)（旧 FModal 用例 1）', async () => {
    const h = mountVapor(FitDialog, { props: { open: true, title: '提示' } })
    await nextTick()
    const close = document.querySelector<HTMLButtonElement>('.fit-dialog__close')
    expect(close?.getAttribute('aria-label')).toBe('关闭')
    close!.click()
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['close-button']])
    h.unmount()
  })

  it('默认 footer 确认按钮：confirm + update:open false（旧 FModal 用例 2）', async () => {
    const h = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    const confirm = document.querySelector<HTMLButtonElement>('.fit-dialog__confirm')
    expect(confirm?.textContent).toBe('确定')
    confirm!.click()
    expect(h.emitted().confirm).toEqual([[]])
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['confirm']])
    h.unmount()
  })

  it('默认 footer 取消按钮：cancel + update:open false（旧 FModal 用例 3）', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, cancelText: '再想想', confirmText: '好的' },
    })
    await nextTick()
    const cancel = document.querySelector<HTMLButtonElement>('.fit-dialog__cancel')
    expect(cancel?.textContent).toBe('再想想')
    expect(document.querySelector('.fit-dialog__confirm')?.textContent).toBe('好的')
    cancel!.click()
    expect(h.emitted().cancel).toEqual([[]])
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['cancel']])
    h.unmount()
  })

  it('遮罩点击关闭，closeOnClickOverlay=false 阻断', async () => {
    const h = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    document.querySelector<HTMLElement>('.fit-dialog__mask')!.click()
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['overlay']])
    h.unmount()
    const h2 = mountVapor(FitDialog, { props: { open: true, closeOnClickOverlay: false } })
    await nextTick()
    document.querySelector<HTMLElement>('.fit-dialog__mask')!.click()
    expect(h2.emitted()['update:open']).toBeUndefined()
    h2.unmount()
  })

  it('ESC 关闭，closeOnPressEscape=false 阻断', async () => {
    const h = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    pressEscape()
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['escape']])
    h.unmount()
    const h2 = mountVapor(FitDialog, { props: { open: true, closeOnPressEscape: false } })
    await nextTick()
    pressEscape()
    expect(h2.emitted()['update:open']).toBeUndefined()
    h2.unmount()
  })

  it('ESC 只关闭最顶层浮层（嵌套栈）', async () => {
    const a = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    const b = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    pressEscape()
    expect(b.emitted()['update:open']).toEqual([[false]])
    expect(a.emitted()['update:open']).toBeUndefined()
    await b.setProps({ open: false })
    pressEscape()
    expect(a.emitted()['update:open']).toEqual([[false]])
    b.unmount()
    a.unmount()
  })

  it('width/top/center/fullscreen 布局属性', async () => {
    const h = mountVapor(FitDialog, { props: { open: true, width: 620, top: '8vh' } })
    await nextTick()
    expect(panel().style.width).toBe('620px')
    expect(panel().style.marginTop).toBe('8vh')
    h.unmount()
    const h2 = mountVapor(FitDialog, { props: { open: true, width: '40%', center: true } })
    await nextTick()
    expect(panel().style.width).toBe('40%')
    expect(dialogRoot().classList.contains('is-center')).toBe(true)
    expect(panel().style.marginTop).toBe('')
    h2.unmount()
    const h3 = mountVapor(FitDialog, { props: { open: true, fullscreen: true } })
    await nextTick()
    expect(dialogRoot().classList.contains('is-fullscreen')).toBe(true)
    h3.unmount()
  })

  it('showHeader/showFooter/closable 开关', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, showHeader: false, showFooter: false },
    })
    await nextTick()
    expect(document.querySelector('.fit-dialog__header')).toBeNull()
    expect(document.querySelector('.fit-dialog__footer')).toBeNull()
    h.unmount()
    const h2 = mountVapor(FitDialog, { props: { open: true, closable: false } })
    await nextTick()
    expect(document.querySelector('.fit-dialog__close')).toBeNull()
    h2.unmount()
  })

  it('title/default/footer 插槽', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true },
      slots: { title: '插槽标题', default: '正文内容', footer: '自定义底部' },
    })
    await nextTick()
    expect(document.querySelector('.fit-dialog__title')?.textContent).toBe('插槽标题')
    expect(document.querySelector('.fit-dialog__body')?.textContent).toBe('正文内容')
    expect(document.querySelector('.fit-dialog__footer')?.textContent).toBe('自定义底部')
    expect(document.querySelector('.fit-dialog__confirm')).toBeNull()
    h.unmount()
  })

  it('beforeClose 返回 false / Promise<false> 阻断关闭，true 放行', async () => {
    const blocked = vi.fn(() => false)
    const h = mountVapor(FitDialog, { props: { open: true, beforeClose: blocked } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await nextTick()
    expect(blocked).toHaveBeenCalledTimes(1)
    expect(h.emitted()['update:open']).toBeUndefined()
    h.unmount()

    const asyncBlocked = vi.fn(() => Promise.resolve(false))
    const h2 = mountVapor(FitDialog, { props: { open: true, beforeClose: asyncBlocked } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await nextTick()
    expect(h2.emitted()['update:open']).toBeUndefined()
    h2.unmount()

    const allowed = vi.fn(() => Promise.resolve(true))
    const h3 = mountVapor(FitDialog, { props: { open: true, beforeClose: allowed } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await nextTick()
    expect(h3.emitted()['update:open']).toEqual([[false]])
    h3.unmount()
  })

  it('beforeClose reject 视为取消关闭，closing 复位后可再次正常关闭', async () => {
    const beforeClose = vi
      .fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error('校验失败'))
      .mockResolvedValue(true)
    const h = mountVapor(FitDialog, { props: { open: true, beforeClose } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await nextTick()
    await nextTick()
    expect(beforeClose).toHaveBeenCalledTimes(1)
    expect(h.emitted()['update:open']).toBeUndefined()
    expect(h.emitted().close).toBeUndefined()
    // closing 已复位：再次触发关闭不被卡死，正常放行
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await nextTick()
    await nextTick()
    expect(beforeClose).toHaveBeenCalledTimes(2)
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['close-button']])
    h.unmount()
  })

  it('destroyOnClose：关闭销毁正文，默认保留', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, destroyOnClose: true },
      slots: { default: '正文' },
    })
    await nextTick()
    expect(document.querySelector('.fit-dialog__body')?.textContent).toBe('正文')
    await h.setProps({ open: false })
    expect(document.querySelector('.fit-dialog__body')).toBeNull()
    await h.setProps({ open: true })
    expect(document.querySelector('.fit-dialog__body')?.textContent).toBe('正文')
    h.unmount()

    const h2 = mountVapor(FitDialog, { props: { open: true }, slots: { default: '正文' } })
    await nextTick()
    await h2.setProps({ open: false })
    expect(document.querySelector('.fit-dialog__body')?.textContent).toBe('正文')
    h2.unmount()
  })

  it('滚动锁：打开锁定 body，关闭恢复；lockScroll=false 不锁', async () => {
    document.body.style.overflow = 'scroll'
    const h = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    await h.setProps({ open: false })
    expect(document.body.style.overflow).toBe('scroll')
    h.unmount()

    const h2 = mountVapor(FitDialog, { props: { open: true, lockScroll: false } })
    await nextTick()
    expect(document.body.style.overflow).toBe('scroll')
    h2.unmount()
    document.body.style.overflow = ''
  })

  it('滚动锁计数：多层浮层叠加关闭后恢复；卸载自动解锁', async () => {
    const a = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    const b = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    await b.setProps({ open: false })
    expect(document.body.style.overflow).toBe('hidden')
    await a.setProps({ open: false })
    expect(document.body.style.overflow).toBe('')
    b.unmount()
    a.unmount()

    const c = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    c.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('焦点：打开聚焦面板，关闭还原触发元素', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const h = mountVapor(FitDialog, { props: { open: true, title: '提示' } })
    await nextTick()
    expect(document.activeElement).toBe(panel())
    await h.setProps({ open: false })
    expect(document.activeElement).toBe(trigger)
    h.unmount()
    trigger.remove()
  })

  it('焦点圈定：Tab 末元素循环到首元素，Shift+Tab 反向', async () => {
    const h = mountVapor(FitDialog, { props: { open: true, title: '提示' } })
    await nextTick()
    const buttons = Array.from(panel().querySelectorAll<HTMLButtonElement>('button'))
    expect(buttons.length).toBeGreaterThanOrEqual(2)
    const first = buttons[0]!
    const last = buttons[buttons.length - 1]!
    last.focus()
    last.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
    )
    expect(document.activeElement).toBe(first)
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
    )
    expect(document.activeElement).toBe(last)
    h.unmount()
  })

  it('焦点圈定：无可聚焦元素时 Tab 停留在面板', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, showHeader: false, showFooter: false },
    })
    await nextTick()
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    panel().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(panel())
    h.unmount()
  })

  it('teleport=false：容器内联渲染 is-inline，不绑定主题属性', async () => {
    const h = mountVapor(FitDialog, {
      props: { open: true, teleport: false, lockScroll: false },
      provide: darkConfig(),
    })
    await nextTick()
    const root = h.container.querySelector<HTMLElement>('.fit-dialog')
    expect(root).not.toBeNull()
    expect(root!.classList.contains('is-inline')).toBe(true)
    expect(root!.hasAttribute('data-fit-theme')).toBe(false)
    h.unmount()
  })

  it('draggable：header 拖拽位移，松开停止', async () => {
    const h = mountVapor(FitDialog, { props: { open: true, title: '提示', draggable: true } })
    await nextTick()
    const header = document.querySelector<HTMLElement>('.fit-dialog__header')!
    header.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, clientY: 100, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 130 }))
    await nextTick()
    expect(panel().style.transform).toBe('translate(50px, 30px)')
    document.dispatchEvent(new MouseEvent('mouseup'))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: 300 }))
    await nextTick()
    expect(panel().style.transform).toBe('translate(50px, 30px)')
    h.unmount()
  })

  it('受控回流：update:open 后 setProps 关闭再打开，open 事件逐次触发', async () => {
    const h = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-dialog__close')!.click()
    await h.setProps({ open: false })
    expect(dialogRoot().style.display).toBe('none')
    await h.setProps({ open: true })
    expect(dialogRoot().style.display).not.toBe('none')
    expect(h.emitted().open).toEqual([[], []])
    h.unmount()
  })
})
