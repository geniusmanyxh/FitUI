import { computed, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitDrawer from '../drawer.vue'
import FitDialog from '../../dialog/dialog.vue'

/** Teleport 到 body：从 document 查询浮层根节点。 */
function drawerRoot(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-drawer')
  expect(el).not.toBeNull()
  return el!
}

function panel(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-drawer__panel')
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

describe('FitDrawer', () => {
  it('默认挂载：Teleport body + role=dialog + aria-modal，默认 right/md（旧用例 1）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true } })
    await nextTick()
    const root = drawerRoot()
    expect(document.body.contains(root)).toBe(true)
    expect(h.container.contains(root)).toBe(false)
    expect(root.classList.contains('is-right')).toBe(true)
    expect(panel().style.width).toBe('500px')
    expect(panel().getAttribute('role')).toBe('dialog')
    expect(panel().getAttribute('aria-modal')).toBe('true')
    expect(h.emitted().open).toEqual([[]])
    h.unmount()
  })

  it('position 变体：left/top/bottom 方向类名与贴边尺寸轴（旧用例 2）', async () => {
    const left = mountVapor(FitDrawer, { props: { open: true, position: 'left' } })
    await nextTick()
    expect(drawerRoot().classList.contains('is-left')).toBe(true)
    expect(panel().style.width).toBe('500px')
    expect(panel().style.height).toBe('')
    left.unmount()

    const top = mountVapor(FitDrawer, { props: { open: true, position: 'top' } })
    await nextTick()
    expect(drawerRoot().classList.contains('is-top')).toBe(true)
    expect(panel().style.height).toBe('500px')
    expect(panel().style.width).toBe('')
    top.unmount()

    const bottom = mountVapor(FitDrawer, { props: { open: true, position: 'bottom' } })
    await nextTick()
    expect(drawerRoot().classList.contains('is-bottom')).toBe(true)
    bottom.unmount()
  })

  it('size 档位：sm=300px、lg=700px（旧 small/large 改名 sm/lg，旧用例 3）', async () => {
    const sm = mountVapor(FitDrawer, { props: { open: true, size: 'sm' } })
    await nextTick()
    expect(panel().style.width).toBe('300px')
    sm.unmount()

    const lg = mountVapor(FitDrawer, { props: { open: true, size: 'lg' } })
    await nextTick()
    expect(panel().style.width).toBe('700px')
    lg.unmount()

    const vertical = mountVapor(FitDrawer, { props: { open: true, position: 'top', size: 'sm' } })
    await nextTick()
    expect(panel().style.height).toBe('300px')
    vertical.unmount()
  })

  it('自定义尺寸：数字 px（旧用例 4）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, size: 400 } })
    await nextTick()
    expect(panel().style.width).toBe('400px')
    h.unmount()
  })

  it('title 文本与 aria-labelledby（旧用例 5）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题' } })
    await nextTick()
    const titleEl = panel().querySelector('.fit-drawer__title')
    expect(titleEl?.textContent).toBe('标题')
    expect(panel().getAttribute('aria-labelledby')).toBe(titleEl?.id)
    h.unmount()
  })

  it('closable：默认显示关闭按钮，false 隐藏（旧用例 6）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题', closable: true } })
    await nextTick()
    const close = document.querySelector<HTMLButtonElement>('.fit-drawer__close')
    expect(close).not.toBeNull()
    expect(close?.getAttribute('aria-label')).toBe('关闭')
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true, closable: false } })
    await nextTick()
    expect(document.querySelector('.fit-drawer__close')).toBeNull()
    // 无 title/closable/header 插槽时不渲染 header
    expect(document.querySelector('.fit-drawer__header')).toBeNull()
    h2.unmount()
  })

  it('mask：默认渲染遮罩，mask=false 不渲染（旧用例 7）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, mask: true } })
    await nextTick()
    expect(document.querySelector('.fit-drawer__mask')).not.toBeNull()
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true, mask: false } })
    await nextTick()
    expect(document.querySelector('.fit-drawer__mask')).toBeNull()
    h2.unmount()
  })

  it('maskClosable：点击遮罩 update:open false + close(overlay)，false 阻断（旧用例 8）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, maskClosable: true } })
    await nextTick()
    document.querySelector<HTMLElement>('.fit-drawer__mask')!.click()
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['overlay']])
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true, maskClosable: false } })
    await nextTick()
    document.querySelector<HTMLElement>('.fit-drawer__mask')!.click()
    expect(h2.emitted()['update:open']).toBeUndefined()
    h2.unmount()
  })

  it('showFooter：默认不渲染 footer，true 渲染默认关闭按钮（旧用例 9）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true } })
    await nextTick()
    expect(document.querySelector('.fit-drawer__footer')).toBeNull()
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true, showFooter: true } })
    await nextTick()
    const footerClose = document.querySelector<HTMLButtonElement>('.fit-drawer__footer-close')
    expect(footerClose).not.toBeNull()
    footerClose!.click()
    expect(h2.emitted()['update:open']).toEqual([[false]])
    expect(h2.emitted().close).toEqual([['close-button']])
    h2.unmount()
  })

  it('close 事件：关闭按钮 update:open false + close(close-button)（旧用例 10）', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题' } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-drawer__close')!.click()
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['close-button']])
    h.unmount()
  })

  it('header 插槽覆盖默认头部（旧用例 11）', async () => {
    const h = mountVapor(FitDrawer, {
      props: { open: true },
      slots: { header: '自定义头部' },
    })
    await nextTick()
    expect(document.querySelector('.fit-drawer__header')?.textContent).toContain('自定义头部')
    expect(document.querySelector('.fit-drawer__title')).toBeNull()
    h.unmount()
  })

  it('footer 插槽：未开 showFooter 也渲染，覆盖默认按钮（旧用例 12）', async () => {
    const h = mountVapor(FitDrawer, {
      props: { open: true },
      slots: { footer: '自定义底部', default: '正文内容' },
    })
    await nextTick()
    expect(document.querySelector('.fit-drawer__footer')?.textContent).toBe('自定义底部')
    expect(document.querySelector('.fit-drawer__footer-close')).toBeNull()
    expect(document.querySelector('.fit-drawer__body')?.textContent).toBe('正文内容')
    h.unmount()
  })

  it('ESC 关闭（顶层栈）：与 Dialog 嵌套时只关最顶层', async () => {
    const dialog = mountVapor(FitDialog, { props: { open: true } })
    await nextTick()
    const drawer = mountVapor(FitDrawer, { props: { open: true } })
    await nextTick()
    pressEscape()
    expect(drawer.emitted()['update:open']).toEqual([[false]])
    expect(drawer.emitted().close).toEqual([['escape']])
    expect(dialog.emitted()['update:open']).toBeUndefined()
    await drawer.setProps({ open: false })
    pressEscape()
    expect(dialog.emitted()['update:open']).toEqual([[false]])
    drawer.unmount()
    dialog.unmount()

    const blocked = mountVapor(FitDrawer, { props: { open: true, closeOnPressEscape: false } })
    await nextTick()
    pressEscape()
    expect(blocked.emitted()['update:open']).toBeUndefined()
    blocked.unmount()
  })

  it('z-index 经 nextZIndex 分配，嵌套 Drawer 递增；主题继承 teleportProps', async () => {
    const a = mountVapor(FitDrawer, { props: { open: true }, provide: darkConfig() })
    await nextTick()
    const rootA = drawerRoot()
    const z1 = Number(rootA.style.zIndex)
    expect(z1).toBeGreaterThanOrEqual(2001)
    expect(rootA.getAttribute('data-fit-theme')).toBe('dark')
    expect(rootA.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    const b = mountVapor(FitDrawer, { props: { open: true } })
    await nextTick()
    const roots = document.querySelectorAll<HTMLElement>('.fit-drawer')
    expect(Number(roots[roots.length - 1]!.style.zIndex)).toBeGreaterThan(z1)
    b.unmount()
    a.unmount()
  })

  it('滚动锁：打开锁定 body，关闭恢复；lockScroll=false 不锁', async () => {
    document.body.style.overflow = 'scroll'
    const h = mountVapor(FitDrawer, { props: { open: true } })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    await h.setProps({ open: false })
    expect(document.body.style.overflow).toBe('scroll')
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true, lockScroll: false } })
    await nextTick()
    expect(document.body.style.overflow).toBe('scroll')
    h2.unmount()
    document.body.style.overflow = ''
  })

  it('焦点：打开聚焦面板，关闭还原触发元素；Tab 循环圈定', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题', showFooter: true } })
    await nextTick()
    expect(document.activeElement).toBe(panel())
    const buttons = Array.from(panel().querySelectorAll<HTMLButtonElement>('button'))
    expect(buttons.length).toBeGreaterThanOrEqual(2)
    const first = buttons[0]!
    const last = buttons[buttons.length - 1]!
    last.focus()
    last.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
    )
    expect(document.activeElement).toBe(first)
    await h.setProps({ open: false })
    expect(document.activeElement).toBe(trigger)
    h.unmount()
    trigger.remove()
  })

  it('beforeClose 返回 false / Promise<false> 阻断关闭', async () => {
    const blocked = vi.fn(() => Promise.resolve(false))
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题', beforeClose: blocked } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-drawer__close')!.click()
    await nextTick()
    expect(blocked).toHaveBeenCalledTimes(1)
    expect(h.emitted()['update:open']).toBeUndefined()
    h.unmount()
  })

  it('beforeClose reject 视为取消关闭，closing 复位后可再次正常关闭', async () => {
    const beforeClose = vi
      .fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error('校验失败'))
      .mockResolvedValue(true)
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题', beforeClose } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-drawer__close')!.click()
    await nextTick()
    await nextTick()
    expect(beforeClose).toHaveBeenCalledTimes(1)
    expect(h.emitted()['update:open']).toBeUndefined()
    expect(h.emitted().close).toBeUndefined()
    // closing 已复位：再次触发关闭不被卡死，正常放行
    document.querySelector<HTMLButtonElement>('.fit-drawer__close')!.click()
    await nextTick()
    await nextTick()
    expect(beforeClose).toHaveBeenCalledTimes(2)
    expect(h.emitted()['update:open']).toEqual([[false]])
    expect(h.emitted().close).toEqual([['close-button']])
    h.unmount()
  })

  it('destroyOnClose：关闭销毁正文，默认保留', async () => {
    const h = mountVapor(FitDrawer, {
      props: { open: true, destroyOnClose: true },
      slots: { default: '正文' },
    })
    await nextTick()
    expect(document.querySelector('.fit-drawer__body')?.textContent).toBe('正文')
    await h.setProps({ open: false })
    expect(document.querySelector('.fit-drawer__body')).toBeNull()
    h.unmount()

    const h2 = mountVapor(FitDrawer, { props: { open: true }, slots: { default: '正文' } })
    await nextTick()
    await h2.setProps({ open: false })
    expect(document.querySelector('.fit-drawer__body')?.textContent).toBe('正文')
    h2.unmount()
  })

  it('teleport=false：容器内联 is-inline，不绑定主题属性、不抢焦点', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const h = mountVapor(FitDrawer, {
      props: { open: true, teleport: false, lockScroll: false },
      provide: darkConfig(),
    })
    await nextTick()
    const root = h.container.querySelector<HTMLElement>('.fit-drawer')
    expect(root).not.toBeNull()
    expect(root!.classList.contains('is-inline')).toBe(true)
    expect(root!.hasAttribute('data-fit-theme')).toBe(false)
    expect(document.activeElement).toBe(trigger)
    h.unmount()
    trigger.remove()
  })

  it('受控回流：关闭再打开，open 事件逐次触发', async () => {
    const h = mountVapor(FitDrawer, { props: { open: true, title: '标题' } })
    await nextTick()
    document.querySelector<HTMLButtonElement>('.fit-drawer__close')!.click()
    await h.setProps({ open: false })
    expect(drawerRoot().style.display).toBe('none')
    await h.setProps({ open: true })
    expect(drawerRoot().style.display).not.toBe('none')
    expect(h.emitted().open).toEqual([[], []])
    h.unmount()
  })
})
