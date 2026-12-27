import { computed, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitButton } from '../../button'
import FitTooltip from '../tooltip.vue'

function popper(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-tooltip__popper')
  expect(el).not.toBeNull()
  return el!
}

function wrapper(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-tooltip')
  expect(el).not.toBeNull()
  return el!
}

function mouse(el: HTMLElement, type: 'mouseenter' | 'mouseleave'): void {
  el.dispatchEvent(new MouseEvent(type))
}

function focus(el: HTMLElement, type: 'focusin' | 'focusout'): void {
  el.dispatchEvent(new FocusEvent(type, { bubbles: true }))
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
  vi.restoreAllMocks()
  document.querySelectorAll('.fit-tooltip__popper').forEach((el) => el.remove())
})

describe('FitTooltip', () => {
  it('打开渲染：content + role=tooltip + aria-describedby + Teleport body + 主题继承（旧用例1/3 对照与替代）', async () => {
    const h = mountVapor(FitTooltip, {
      props: { open: true, content: '提示文本' },
      slots: { default: '悬停我' },
      provide: darkConfig(),
    })
    await nextTick()
    const tip = popper()
    expect(document.body.contains(tip)).toBe(true)
    expect(h.container.contains(tip)).toBe(false)
    expect(tip.getAttribute('role')).toBe('tooltip')
    expect(tip.textContent).toBe('提示文本')
    // 旧 mode dark/light/custom 移除：主题经 teleportProps 继承，视觉由语义 token 明暗自适应
    expect(tip.getAttribute('data-fit-theme')).toBe('dark')
    expect(tip.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    const trigger = wrapper(h)
    expect(trigger.textContent).toContain('悬停我')
    expect(trigger.getAttribute('aria-describedby')).toBe(tip.id)
    expect(h.emitted().open).toEqual([[]])
    h.unmount()
  })

  it('关闭态 v-show 隐藏且无 aria-describedby；z-index 经 nextZIndex 分配递增（旧用例4 替代）', async () => {
    const a = mountVapor(FitTooltip, { props: { open: false, content: '提示' } })
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(wrapper(a).hasAttribute('aria-describedby')).toBe(false)
    await a.setProps({ open: true })
    const z1 = Number(popper().style.zIndex)
    expect(z1).toBeGreaterThanOrEqual(2001)
    const b = mountVapor(FitTooltip, { props: { open: true, content: '提示' } })
    await nextTick()
    const tips = document.querySelectorAll<HTMLElement>('.fit-tooltip__popper')
    const z2 = Number(tips[tips.length - 1]!.style.zIndex)
    expect(z2).toBeGreaterThan(z1)
    await a.setProps({ open: false })
    await a.setProps({ open: true })
    expect(Number(popper().style.zIndex)).toBeGreaterThan(z2)
    b.unmount()
    a.unmount()
  })

  it('四主侧 placement 均可渲染并标注实际方位（旧用例2 对照）', async () => {
    for (const placement of ['top', 'bottom', 'left', 'right'] as const) {
      const h = mountVapor(FitTooltip, { props: { open: true, content: '提示', placement } })
      await nextTick()
      expect(popper().hasAttribute('data-placement')).toBe(true)
      h.unmount()
    }
  })

  it('default 插槽触发器渲染于 wrapper 内（旧用例5 对照）', async () => {
    const h = mountVapor(FitTooltip, {
      props: { content: '工具提示' },
      slots: { default: FitButton },
    })
    await nextTick()
    expect(wrapper(h).querySelector('button.fit-button')).not.toBeNull()
    h.unmount()
  })

  it('hover 触发：mouseenter 即开，mouseleave 经 hideDelay 关闭 close(leave)', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitTooltip, { props: { content: '提示' } })
    const trigger = wrapper(h)
    mouse(trigger, 'mouseenter')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    expect(h.emitted().open).toEqual([[]])
    mouse(trigger, 'mouseleave')
    vi.advanceTimersByTime(199)
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['leave']])
    h.unmount()
  })

  it('delay 延迟打开：未到点不显示，提前离开取消计时', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitTooltip, { props: { content: '提示', delay: 300 } })
    const trigger = wrapper(h)
    mouse(trigger, 'mouseenter')
    vi.advanceTimersByTime(299)
    await nextTick()
    expect(popper().style.display).toBe('none')
    mouse(trigger, 'mouseleave')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(popper().style.display).toBe('none')
    mouse(trigger, 'mouseenter')
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    h.unmount()
  })

  it('浮层 mouseenter 取消隐藏计时，mouseleave 重新计时', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitTooltip, { props: { content: '提示' } })
    mouse(wrapper(h), 'mouseenter')
    await nextTick()
    mouse(wrapper(h), 'mouseleave')
    vi.advanceTimersByTime(100)
    mouse(popper(), 'mouseenter')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    mouse(popper(), 'mouseleave')
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['leave']])
    h.unmount()
  })

  it('focus 触发：focusin 开 / focusout 关 close(blur)；hover 模式兼 focus；focus 模式不响应 hover', async () => {
    const h = mountVapor(FitTooltip, { props: { content: '提示', trigger: 'focus', hideDelay: 0 } })
    const trigger = wrapper(h)
    mouse(trigger, 'mouseenter')
    await nextTick()
    expect(popper().style.display).toBe('none')
    focus(trigger, 'focusin')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    focus(trigger, 'focusout')
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(h.emitted().close).toEqual([['blur']])
    h.unmount()
    // 默认 hover 模式键盘焦点同样触发（可达性）
    const h2 = mountVapor(FitTooltip, { props: { content: '提示' } })
    focus(wrapper(h2), 'focusin')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    h2.unmount()
  })

  it('manual 触发：不响应 hover/focus，仅 v-model:open 控制', async () => {
    const h = mountVapor(FitTooltip, { props: { content: '提示', trigger: 'manual', open: false } })
    const trigger = wrapper(h)
    mouse(trigger, 'mouseenter')
    focus(trigger, 'focusin')
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(h.emitted()['update:open']).toBeUndefined()
    await h.setProps({ open: true })
    expect(popper().style.display).not.toBe('none')
    h.unmount()
  })

  it('disabled：不响应触发；打开中置 disabled 立即关闭并清空计时器', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitTooltip, { props: { content: '提示', disabled: true } })
    mouse(wrapper(h), 'mouseenter')
    await nextTick()
    expect(popper().style.display).toBe('none')
    h.unmount()
    const h2 = mountVapor(FitTooltip, { props: { content: '提示' } })
    mouse(wrapper(h2), 'mouseenter')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    await h2.setProps({ disabled: true })
    expect(popper().style.display).toBe('none')
    h2.unmount()
    // 待开计时器被 disabled 清空
    const h3 = mountVapor(FitTooltip, { props: { content: '提示', delay: 300 } })
    mouse(wrapper(h3), 'mouseenter')
    await h3.setProps({ disabled: true })
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(popper().style.display).toBe('none')
    h3.unmount()
  })

  it('Esc 关闭 close(escape)，仅最顶层响应；非模态不锁滚动', async () => {
    const a = mountVapor(FitTooltip, { props: { content: '外层' } })
    mouse(wrapper(a), 'mouseenter')
    await nextTick()
    const b = mountVapor(FitTooltip, { props: { content: '内层' } })
    mouse(wrapper(b), 'mouseenter')
    await nextTick()
    expect(document.body.style.overflow).toBe('')
    pressEscape()
    await nextTick()
    const tips = document.querySelectorAll<HTMLElement>('.fit-tooltip__popper')
    expect(tips[0]!.style.display).not.toBe('none')
    expect(tips[1]!.style.display).toBe('none')
    expect(b.emitted().close).toEqual([['escape']])
    expect(a.emitted().close).toBeUndefined()
    pressEscape()
    await nextTick()
    expect(tips[0]!.style.display).toBe('none')
    expect(a.emitted().close).toEqual([['escape']])
    expect(document.body.style.overflow).toBe('')
    b.unmount()
    a.unmount()
  })

  it('teleport=false 内联渲染于容器；卸载清理浮层与全局监听', async () => {
    const h = mountVapor(FitTooltip, { props: { open: true, content: '提示', teleport: false } })
    await nextTick()
    const tip = popper()
    expect(h.container.contains(tip)).toBe(true)
    expect(tip.style.position).toBe('absolute')
    expect(wrapper(h).classList.contains('is-inline')).toBe(true)
    h.unmount()
    expect(document.querySelector('.fit-tooltip__popper')).toBeNull()
    expect(() => pressEscape()).not.toThrow()
  })

  it('teleport=false 锚在折叠线下方：inline 相对坐标保持小量（不受视口夹取，浮层紧贴锚）', async () => {
    // 复现整页画廊缺陷：视口 1440x900，锚 top=9081 远超视口高；
    // 修复前 computePosition 先把 y 夹进视口再减锚原点，得到巨大负 top（浮层飞页顶）。
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1440)
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900)
    const h = mountVapor(FitTooltip, {
      props: { open: true, content: '提示', teleport: false, placement: 'top', offset: 4 },
    })
    await nextTick()
    const trigger = wrapper(h)
    const tip = popper()
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 9081,
      width: 60,
      height: 28,
      right: 160,
      bottom: 9109,
      x: 100,
      y: 9081,
      toJSON: () => ({}),
    } as DOMRect)
    Object.defineProperty(tip, 'offsetWidth', { value: 40, configurable: true })
    Object.defineProperty(tip, 'offsetHeight', { value: 30, configurable: true })
    // 打开态已挂 resize 监听，派发事件触发重算
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    // top 方位：相对 top = -(浮层高 + offset) = -34；left 居中 = (60 - 40) / 2 = 10
    expect(tip.style.top).toBe('-34px')
    expect(tip.style.left).toBe('10px')
    expect(tip.getAttribute('data-placement')).toBe('top')
    h.unmount()
  })

  it('focus 模式不响应 mouseleave；焦点移到 wrapper 内子元素不关闭', async () => {
    const h = mountVapor(FitTooltip, {
      props: { content: '提示', trigger: 'focus', hideDelay: 0 },
      slots: { default: FitButton },
    })
    const trigger = wrapper(h)
    const btn = trigger.querySelector('button')!
    btn.focus()
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    // focus 模式：mouseleave 不触发关闭
    mouse(trigger, 'mouseleave')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    // 焦点在 wrapper 内子元素间移动：focusout 的 relatedTarget 仍在 wrapper 内 → 不关闭
    const second = document.createElement('button')
    trigger.appendChild(second)
    second.focus()
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    h.unmount()
  })
})

describe('FitTooltip 边界补充（E02）', () => {
  it('manual 模式 focusout 不排程关闭；非 hover 模式浮层 mouseenter/leave 无副作用', async () => {
    vi.useFakeTimers()
    const manual = mountVapor(FitTooltip, {
      props: { trigger: 'manual', content: '提示' },
      slots: { default: '触发' },
    })
    focus(wrapper(manual), 'focusout')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(popper().style.display).toBe('none')
    expect(manual.emitted().close).toBeUndefined()
    manual.unmount()

    const click = mountVapor(FitTooltip, {
      props: { trigger: 'click', content: '提示' },
      slots: { default: '触发' },
    })
    await click.setProps({ open: true })
    mouse(popper(), 'mouseenter')
    mouse(popper(), 'mouseleave')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    expect(click.emitted().close).toBeUndefined()
    click.unmount()
  })

  it('初始关闭时置 disabled 不产生多余 close；恢复 enabled 后可打开', async () => {
    const h = mountVapor(FitTooltip, {
      props: { content: '提示' },
      slots: { default: '触发' },
    })
    await h.setProps({ disabled: true })
    expect(h.emitted().close).toBeUndefined()
    await h.setProps({ disabled: false })
    mouse(wrapper(h), 'mouseenter')
    await nextTick()
    expect(popper().style.display).not.toBe('none')
    expect(h.emitted().open).toHaveLength(1)
    h.unmount()
  })
})
