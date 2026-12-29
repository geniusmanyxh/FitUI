import { computed, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitButton } from '../../button'
import FitPopover from '../popover.vue'

function root(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-popover')
  expect(el).not.toBeNull()
  return el!
}

function content(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-popover__content')
  expect(el).not.toBeNull()
  return el!
}

function trigger(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-popover__trigger')
  expect(el).not.toBeNull()
  return el!
}

function mouse(el: HTMLElement, type: 'mouseenter' | 'mouseleave'): void {
  el.dispatchEvent(new MouseEvent(type))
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

afterEach(() => {
  vi.useRealTimers()
  document.querySelectorAll('.fit-popover').forEach((el) => el.remove())
})

describe('FitPopover', () => {
  it('打开渲染：Teleport body + role=dialog 非模态 + aria-labelledby + 主题继承（旧用例1/2 对照，visible→v-model:open）', async () => {
    const h = mountVapor(FitPopover, {
      props: { open: true, title: '标题', content: '弹出内容' },
      provide: darkConfig(),
    })
    await nextTick()
    const el = root()
    expect(document.body.contains(el)).toBe(true)
    expect(h.container.contains(el)).toBe(false)
    expect(el.getAttribute('data-fit-theme')).toBe('dark')
    expect(el.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    expect(Number(el.style.zIndex)).toBeGreaterThanOrEqual(2001)
    const panel = content()
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.hasAttribute('aria-modal')).toBe(false)
    const titleEl = panel.querySelector('.fit-popover__title')
    expect(titleEl?.textContent).toBe('标题')
    expect(panel.getAttribute('aria-labelledby')).toBe(titleEl?.id)
    expect(panel.querySelector('.fit-popover__body')?.textContent).toBe('弹出内容')
    expect(h.emitted().open).toEqual([[]])
    // 关闭态 v-show 隐藏
    await h.setProps({ open: false })
    expect(root().style.display).toBe('none')
    expect(h.emitted()['update:open']).toBeUndefined()
    h.unmount()
  })

  it('width：默认 180px，数字为 px、字符串原样（旧用例5 对照）', async () => {
    const h = mountVapor(FitPopover, { props: { open: true, content: '内容' } })
    await nextTick()
    expect(content().style.width).toBe('180px')
    await h.setProps({ width: 300 })
    expect(content().style.width).toBe('300px')
    await h.setProps({ width: '24rem' })
    expect(content().style.width).toBe('24rem')
    h.unmount()
  })

  it('placement 可配置并标注实际方位（旧用例4 对照）', async () => {
    const h = mountVapor(FitPopover, { props: { open: true, content: '内容', placement: 'top' } })
    await nextTick()
    expect(root().hasAttribute('data-placement')).toBe(true)
    h.unmount()
  })

  it('showArrow：默认显示箭头，false 移除（旧用例6 对照）', async () => {
    const h = mountVapor(FitPopover, { props: { open: true, content: '内容' } })
    await nextTick()
    expect(root().querySelector('.fit-popover__arrow')).not.toBeNull()
    await h.setProps({ showArrow: false })
    expect(root().querySelector('.fit-popover__arrow')).toBeNull()
    h.unmount()
  })

  it('default 插槽渲染于触发器 wrapper 内（旧用例3/8 对照）', async () => {
    const h = mountVapor(FitPopover, {
      props: { content: '内容' },
      slots: { default: FitButton },
    })
    await nextTick()
    expect(trigger(h).querySelector('button.fit-button')).not.toBeNull()
    h.unmount()
  })

  it('title/content 插槽优先于 prop（旧用例9 对照）', async () => {
    const h = mountVapor(FitPopover, {
      props: { open: true, title: 'prop 标题', content: 'prop 内容' },
      slots: { title: '插槽标题', content: '插槽内容' },
    })
    await nextTick()
    expect(content().querySelector('.fit-popover__title')?.textContent).toBe('插槽标题')
    expect(content().querySelector('.fit-popover__body')?.textContent).toBe('插槽内容')
    h.unmount()
  })

  it('disabled：触发无效；打开中置 disabled 立即关闭（旧用例7 对照）', async () => {
    const h = mountVapor(FitPopover, { props: { content: '内容', disabled: true } })
    trigger(h).click()
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().open).toBeUndefined()
    h.unmount()
    const h2 = mountVapor(FitPopover, { props: { content: '内容' } })
    trigger(h2).click()
    await nextTick()
    expect(root().style.display).not.toBe('none')
    await h2.setProps({ disabled: true })
    expect(root().style.display).toBe('none')
    h2.unmount()
  })

  it('click 触发：再点触发器 close(trigger)；浮层内点击不关；外部点击 close(outside)', async () => {
    const h = mountVapor(FitPopover, { props: { content: '内容' } })
    trigger(h).click()
    await nextTick()
    expect(root().style.display).not.toBe('none')
    expect(h.emitted().open).toEqual([[]])
    content().click()
    await nextTick()
    expect(root().style.display).not.toBe('none')
    trigger(h).click()
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger']])
    trigger(h).click()
    await nextTick()
    document.body.click()
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger'], ['outside']])
    h.unmount()
  })

  it('hover 触发：mouseenter 开 / mouseleave 延时关；浮层 mouseenter 取消隐藏', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitPopover, { props: { content: '内容', trigger: 'hover' } })
    mouse(trigger(h), 'mouseenter')
    await nextTick()
    expect(root().style.display).not.toBe('none')
    mouse(trigger(h), 'mouseleave')
    vi.advanceTimersByTime(100)
    mouse(root(), 'mouseenter')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(root().style.display).not.toBe('none')
    mouse(root(), 'mouseleave')
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger']])
    h.unmount()
  })

  it('focus 触发：focusin 开 / focusout 延时关', async () => {
    const h = mountVapor(FitPopover, {
      props: { content: '内容', trigger: 'focus', hideDelay: 0 },
    })
    trigger(h).dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await nextTick()
    expect(root().style.display).not.toBe('none')
    trigger(h).dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['trigger']])
    h.unmount()
  })

  it('manual 触发：点击不打开，仅 v-model:open 控制', async () => {
    const h = mountVapor(FitPopover, { props: { content: '内容', trigger: 'manual', open: false } })
    trigger(h).click()
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted()['update:open']).toBeUndefined()
    await h.setProps({ open: true })
    expect(root().style.display).not.toBe('none')
    // manual 豁免外部点击 / ESC 自动关闭：外部 toggle 打开的同一次 click 不得立即关闭
    document.body.click()
    pressEscape()
    await nextTick()
    expect(root().style.display).not.toBe('none')
    expect(h.emitted().close).toBeUndefined()
    await h.setProps({ open: false })
    expect(root().style.display).toBe('none')
    h.unmount()
  })

  it('Esc 仅关最顶层，嵌套 z-index 递增；关闭后焦点还原；非模态不锁滚动', async () => {
    const a = mountVapor(FitPopover, { props: { content: '外层' }, slots: { default: FitButton } })
    const buttonA = trigger(a).querySelector('button')!
    buttonA.focus()
    trigger(a).click()
    await nextTick()
    const zA = Number(root().style.zIndex)
    const b = mountVapor(FitPopover, { props: { content: '内层' }, slots: { default: FitButton } })
    trigger(b).click()
    await nextTick()
    const roots = document.querySelectorAll<HTMLElement>('.fit-popover')
    const zB = Number(roots[1]!.style.zIndex)
    expect(zB).toBeGreaterThan(zA)
    expect(document.body.style.overflow).toBe('')
    pressEscape()
    await nextTick()
    expect(roots[0]!.style.display).not.toBe('none')
    expect(roots[1]!.style.display).toBe('none')
    expect(b.emitted().close).toEqual([['escape']])
    expect(a.emitted().close).toBeUndefined()
    pressEscape()
    await nextTick()
    expect(roots[0]!.style.display).toBe('none')
    expect(a.emitted().close).toEqual([['escape']])
    // 打开前焦点在触发按钮：关闭后还原
    expect(document.activeElement).toBe(buttonA)
    expect(document.body.style.overflow).toBe('')
    b.unmount()
    a.unmount()
  })

  it('teleport=false 内联渲染；卸载清理浮层与全局监听', async () => {
    const h = mountVapor(FitPopover, { props: { open: true, content: '内容', teleport: false } })
    await nextTick()
    expect(h.container.contains(root())).toBe(true)
    expect(root().style.position).toBe('absolute')
    expect(root().classList.contains('is-inline')).toBe(true)
    h.unmount()
    expect(document.querySelector('.fit-popover')).toBeNull()
    expect(() => pressEscape()).not.toThrow()
    expect(() => document.body.click()).not.toThrow()
  })

  it('hover delay 延迟打开：未到点不显示，提前离开取消计时，再到点开', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitPopover, { props: { content: '内容', trigger: 'hover', delay: 300 } })
    mouse(trigger(h), 'mouseenter')
    vi.advanceTimersByTime(299)
    await nextTick()
    expect(root().style.display).toBe('none')
    mouse(trigger(h), 'mouseleave')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(root().style.display).toBe('none')
    mouse(trigger(h), 'mouseenter')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(root().style.display).not.toBe('none')
    h.unmount()
  })

  it('焦点在浮层内时 Esc 还原触发器；click 模式浮层 mouseenter/leave 无副作用', async () => {
    const h = mountVapor(FitPopover, {
      props: { content: '内容' },
      slots: { default: FitButton, content: FitButton },
    })
    const triggerBtn = trigger(h).querySelector('button')!
    triggerBtn.focus()
    trigger(h).click()
    await nextTick()
    // click 模式：浮层 mouseenter/mouseleave 不改变显隐
    mouse(root(), 'mouseenter')
    mouse(root(), 'mouseleave')
    await nextTick()
    expect(root().style.display).not.toBe('none')
    // 焦点移入浮层内按钮，Esc 关闭后还原到触发按钮（root.contains(active) 分支）
    const panelBtn = content().querySelector('button')!
    panelBtn.focus()
    pressEscape()
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(document.activeElement).toBe(triggerBtn)
    h.unmount()
  })
})

describe('FitPopover 边界补充（E02）', () => {
  it('初始关闭时置 disabled 不产生多余 close；hover 禁用不排程打开，恢复后可打开', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitPopover, {
      props: { trigger: 'hover', disabled: true },
      slots: { default: '触发', content: '内容' },
    })
    await h.setProps({ disabled: true })
    expect(h.emitted().close).toBeUndefined()
    mouse(trigger(h), 'mouseenter')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(root().style.display).toBe('none')
    await h.setProps({ disabled: false })
    mouse(trigger(h), 'mouseenter')
    await nextTick()
    expect(root().style.display).not.toBe('none')
    expect(h.emitted().open).toHaveLength(1)
    h.unmount()
  })

  it('click 模式触发器 mouseenter/mouseleave 不改变显隐', async () => {
    const h = mountVapor(FitPopover, {
      props: { trigger: 'click' },
      slots: { default: '触发', content: '内容' },
    })
    mouse(trigger(h), 'mouseenter')
    mouse(trigger(h), 'mouseleave')
    await nextTick()
    expect(root().style.display).toBe('none')
    expect(h.emitted().open).toBeUndefined()
    h.unmount()
  })

  it('rememberFocus：activeElement 非 HTMLElement 时不记录还原目标', async () => {
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get: () => ({ tagName: 'FAKE' }),
    })
    try {
      const h = mountVapor(FitPopover, {
        props: { trigger: 'click' },
        slots: { default: '触发', content: '内容' },
      })
      trigger(h).click()
      await nextTick()
      expect(root().style.display).not.toBe('none')
      pressEscape()
      await nextTick()
      expect(root().style.display).toBe('none')
      h.unmount()
    } finally {
      Reflect.deleteProperty(document, 'activeElement')
    }
  })
})
