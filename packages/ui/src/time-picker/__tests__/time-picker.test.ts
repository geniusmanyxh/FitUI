import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computed, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import type { FitFormRule } from '../../form/types'
import FitTimePicker from '../time-picker.vue'
import ExposeHost from './time-picker-expose-host.vue'
import FormHost from './time-picker-form-host.vue'

type Host = { container: HTMLElement }
type Unit = 'hour' | 'minute' | 'second'

function trigger(h: Host): HTMLButtonElement {
  const el = h.container.querySelector<HTMLButtonElement>('.fit-time-picker__trigger')
  expect(el).not.toBeNull()
  return el!
}

function panelOf(h: Host): HTMLElement {
  const id = trigger(h).getAttribute('aria-controls')
  const el = id ? document.getElementById(id) : null
  expect(el, '缺少浮层面板').not.toBeNull()
  return el as HTMLElement
}

function isOpen(h: Host): boolean {
  return panelOf(h).style.display !== 'none'
}

function listbox(h: Host, unit: Unit): HTMLElement {
  const el = panelOf(h).querySelector<HTMLElement>(`.fit-time-picker__list[data-unit="${unit}"]`)
  expect(el, `缺少 ${unit} 列`).not.toBeNull()
  return el!
}

function optionEl(h: Host, unit: Unit, value: number): HTMLButtonElement {
  const el = panelOf(h).querySelector<HTMLButtonElement>(
    `.fit-time-picker__option[data-unit="${unit}"][data-value="${value}"]`,
  )
  expect(el, `缺少 ${unit} 选项 ${value}`).not.toBeNull()
  return el!
}

function optionEls(h: Host, unit: Unit): HTMLButtonElement[] {
  return Array.from(
    panelOf(h).querySelectorAll<HTMLButtonElement>(`.fit-time-picker__option[data-unit="${unit}"]`),
  )
}

function optionValues(h: Host, unit: Unit): number[] {
  return optionEls(h, unit).map((el) => Number(el.getAttribute('data-value')))
}

function selectedOptions(h: Host, unit: Unit): HTMLButtonElement[] {
  return Array.from(
    panelOf(h).querySelectorAll<HTMLButtonElement>(
      `.fit-time-picker__option[data-unit="${unit}"][aria-selected="true"]`,
    ),
  )
}

function activeOption(h: Host, unit: Unit): HTMLButtonElement {
  const el = panelOf(h).querySelector<HTMLButtonElement>(
    `.fit-time-picker__option[data-unit="${unit}"][tabindex="0"]`,
  )
  expect(el, `缺少 ${unit} 活动选项`).not.toBeNull()
  return el!
}

function click(el: Element | null): void {
  ;(el as HTMLElement).click()
}

function key(el: Element | Document, k: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

function pressEscape(): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
}

function setNow(date: Date): void {
  vi.useFakeTimers()
  vi.setSystemTime(date)
}

function darkConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => 'md' as const),
      locale: computed(() => 'zh-CN'),
      teleportProps: computed(() => ({
        'data-fit-theme': 'dark' as const,
        style: { '--fit-color-primary': '#123456' },
      })),
    },
  }
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'fit-form-item-error-test',
    describedBy: computed(() => 'fit-form-item-error-test'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  vi.useRealTimers()
  document.querySelectorAll('.fit-time-picker__panel').forEach((el) => el.remove())
})

describe('FitTimePicker 基础渲染与受控值', () => {
  it('默认渲染：根节点 + md 尺寸 + 占位 + dialog/三列 listbox 语义 + 浮层默认隐藏', () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: null } })
    const root = h.container.querySelector('.fit-time-picker')
    expect(root).not.toBeNull()
    expect(root!.classList.contains('fit-time-picker--md')).toBe(true)
    const btn = trigger(h)
    expect(btn.type).toBe('button')
    expect(btn.getAttribute('aria-haspopup')).toBe('dialog')
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(btn.querySelector('.fit-time-picker__value')?.textContent).toBe('请选择时间')
    expect(btn.querySelector('.fit-time-picker__value')?.classList.contains('is-placeholder')).toBe(
      true,
    )
    const panel = panelOf(h)
    expect(document.body.contains(panel)).toBe(true)
    expect(h.container.contains(panel)).toBe(false)
    expect(panel.style.display).toBe('none')
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.getAttribute('aria-label')).toBe('选择时间')
    const lists = Array.from(panel.querySelectorAll<HTMLElement>('.fit-time-picker__list'))
    expect(lists).toHaveLength(3)
    expect(lists.map((el) => el.getAttribute('role'))).toEqual(['listbox', 'listbox', 'listbox'])
    expect(lists.map((el) => el.getAttribute('aria-label'))).toEqual(['时', '分', '秒'])
    expect(optionEls(h, 'hour')).toHaveLength(24)
    expect(optionEls(h, 'minute')).toHaveLength(60)
    expect(optionEls(h, 'second')).toHaveLength(60)
    expect(btn.getAttribute('aria-controls')).toBe(panel.id)
    expect(btn.id).toMatch(/^fit-time-picker-\d+$/)
    expect(panel.id).toMatch(/^fit-time-picker-panel-\d+$/)
    h.unmount()
  })

  it('三列列表容器 tabindex="-1"：保留 listbox 语义与可编程聚焦，不进入 Tab 序列（Firefox 兼容）', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    click(trigger(h))
    await nextTick()
    const lists = Array.from(panelOf(h).querySelectorAll<HTMLElement>('.fit-time-picker__list'))
    expect(lists).toHaveLength(3)
    expect(lists.map((el) => el.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1'])
    expect(lists.map((el) => el.getAttribute('role'))).toEqual(['listbox', 'listbox', 'listbox'])
    // 可编程聚焦保留；显式 -1 仅把可滚动容器移出 Firefox 的原生顺序导航
    lists[1]!.focus()
    expect(document.activeElement).toBe(lists[1])
    // 列内 roving tabindex 不变：每列仅活动项 tabindex=0
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 9))
    expect(activeOption(h, 'minute')).toBe(optionEl(h, 'minute', 5))
    expect(activeOption(h, 'second')).toBe(optionEl(h, 'second', 7))
    h.unmount()
  })

  it('按绑定值高亮选中项并聚焦活动项（时/分/秒三列）', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    expect(trigger(h).textContent).toContain('09:05:07')
    expect(
      trigger(h).querySelector('.fit-time-picker__value')?.classList.contains('is-placeholder'),
    ).toBe(false)
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(selectedOptions(h, 'hour').map((el) => el.getAttribute('data-value'))).toEqual(['9'])
    expect(selectedOptions(h, 'minute').map((el) => el.getAttribute('data-value'))).toEqual(['5'])
    expect(selectedOptions(h, 'second').map((el) => el.getAttribute('data-value'))).toEqual(['7'])
    expect(optionEl(h, 'hour', 9).classList.contains('is-selected')).toBe(true)
    expect(optionEl(h, 'hour', 9).getAttribute('aria-selected')).toBe('true')
    expect(optionEl(h, 'hour', 10).getAttribute('aria-selected')).toBe('false')
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 9))
    expect(activeOption(h, 'minute')).toBe(optionEl(h, 'minute', 5))
    expect(activeOption(h, 'second')).toBe(optionEl(h, 'second', 7))
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    h.unmount()
  })

  it('v-model 选择：点击列选项即时发出 update:modelValue/change 并保持浮层展开', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    click(trigger(h))
    await nextTick()
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toEqual([['10:05:07']])
    expect(h.emitted().change).toEqual([['10:05:07']])
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(selectedOptions(h, 'hour').map((el) => el.getAttribute('data-value'))).toEqual(['10'])
    click(optionEl(h, 'minute', 30))
    expect(h.emitted()['update:modelValue']).toEqual([['10:05:07'], ['10:30:07']])
    expect(h.emitted().change).toEqual([['10:05:07'], ['10:30:07']])
    click(optionEl(h, 'second', 45))
    expect(h.emitted()['update:modelValue']).toEqual([['10:05:07'], ['10:30:07'], ['10:30:45']])
    expect(h.emitted().change).toEqual([['10:05:07'], ['10:30:07'], ['10:30:45']])
    // 点击已选中的选项不重复发出 change
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toHaveLength(3)
    expect(h.emitted().change).toHaveLength(3)
    await h.setProps({ modelValue: '10:30:45' })
    expect(trigger(h).textContent).toContain('10:30:45')
    h.unmount()
  })

  it('空值打开：无选中项，活动项定位到当前本地时间（对齐步长）', async () => {
    setNow(new Date(2024, 0, 1, 14, 20, 35))
    const h = mountVapor(FitTimePicker, { props: { modelValue: null } })
    click(trigger(h))
    await nextTick()
    expect(panelOf(h).querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 14))
    expect(activeOption(h, 'minute')).toBe(optionEl(h, 'minute', 20))
    expect(activeOption(h, 'second')).toBe(optionEl(h, 'second', 35))
    expect(document.activeElement).toBe(optionEl(h, 'hour', 14))
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:35']])
    h.unmount()
  })

  it('非法 modelValue 按空值展示；选择合法时间后正常发出', async () => {
    setNow(new Date(2024, 0, 1, 14, 20, 35))
    const h = mountVapor(FitTimePicker, { props: { modelValue: 'bad-time' } })
    expect(trigger(h).querySelector('.fit-time-picker__value')?.textContent).toBe('请选择时间')
    expect(
      trigger(h).querySelector('.fit-time-picker__value')?.classList.contains('is-placeholder'),
    ).toBe(true)
    click(trigger(h))
    await nextTick()
    expect(panelOf(h).querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 14))
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:35']])
    h.unmount()

    const h2 = mountVapor(FitTimePicker, { props: { modelValue: '10:20:30', step: 60 } })
    expect(trigger(h2).querySelector('.fit-time-picker__value')?.textContent).toBe('请选择时间')
    await h2.setProps({ modelValue: '10:20:00' })
    expect(trigger(h2).textContent).toContain('10:20:00')
    await h2.setProps({ modelValue: '24:00:00' })
    expect(trigger(h2).querySelector('.fit-time-picker__value')?.textContent).toBe('请选择时间')
    h2.unmount()
  })

  it('自定义 placeholder 与 label/required/describedBy/id 透传', () => {
    const h = mountVapor(FitTimePicker, {
      props: {
        modelValue: null,
        placeholder: '选择打卡时间',
        label: '打卡时间',
        required: true,
        describedBy: 'hint-1',
        id: 'custom-time',
      },
    })
    const btn = trigger(h)
    expect(btn.querySelector('.fit-time-picker__value')?.textContent).toBe('选择打卡时间')
    expect(btn.getAttribute('aria-label')).toBe('打卡时间 选择打卡时间')
    expect(btn.getAttribute('aria-required')).toBe('true')
    expect(btn.getAttribute('aria-describedby')).toBe('hint-1')
    expect(btn.id).toBe('custom-time')
    h.unmount()
  })

  it('name 渲染 hidden input 承载规范化后的当前值', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', name: 'alarm' },
    })
    const hidden = h.container.querySelector<HTMLInputElement>('input[type="hidden"]')!
    expect(hidden.name).toBe('alarm')
    expect(hidden.value).toBe('09:05:07')
    await h.setProps({ modelValue: null })
    expect(hidden.value).toBe('')
    await h.setProps({ modelValue: 'bad' })
    expect(hidden.value).toBe('')
    h.unmount()
  })
})

describe('FitTimePicker v-model:open 与浮层行为', () => {
  it('v-model:open 受控：点击触发器发出 update:open，外部回流后展开/收起', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: null, open: false } })
    click(trigger(h))
    expect(h.emitted()['update:open']).toEqual([[true]])
    expect(isOpen(h)).toBe(false)
    await h.setProps({ open: true })
    expect(isOpen(h)).toBe(true)
    expect(trigger(h).getAttribute('aria-expanded')).toBe('true')
    expect(h.container.querySelector('.fit-time-picker')?.classList.contains('is-open')).toBe(true)
    click(trigger(h))
    expect(h.emitted()['update:open']).toEqual([[true], [false]])
    await h.setProps({ open: false })
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('非受控 open：点击触发器本地展开，Escape 关闭', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    pressEscape()
    await nextTick()
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('外部点击关闭；焦点在浮层内/body 时还原触发器，焦点在他处时不抢占', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    trigger(h).focus()
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    click(document.body)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(document.activeElement).toBe(trigger(h))

    const foreign = document.createElement('input')
    document.body.appendChild(foreign)
    click(trigger(h))
    await nextTick()
    foreign.focus()
    click(document.body)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(document.activeElement).toBe(foreign)
    foreign.remove()
    h.unmount()
  })

  it('Escape 仅关闭最顶层浮层；关闭后焦点还原', async () => {
    const a = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    const b = mountVapor(FitTimePicker, { props: { modelValue: '10:15:20' } })
    trigger(a).focus()
    click(trigger(a))
    await nextTick()
    click(trigger(b))
    await nextTick()
    expect(isOpen(a)).toBe(true)
    expect(isOpen(b)).toBe(true)
    pressEscape()
    await nextTick()
    expect(isOpen(b)).toBe(false)
    expect(isOpen(a)).toBe(true)
    pressEscape()
    await nextTick()
    expect(isOpen(a)).toBe(false)
    expect(document.activeElement).toBe(trigger(a))
    b.unmount()
    a.unmount()
  })

  it('初始 open=true：挂载后聚焦活动项，关闭时回退聚焦触发器', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07', open: true } })
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    pressEscape()
    await nextTick()
    expect(h.emitted()['update:open']).toEqual([[false]])
    await h.setProps({ open: false })
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })

  it('Tab 焦点圈定在浮层内循环（首尾互跳）', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    click(trigger(h))
    await nextTick()
    const first = optionEl(h, 'hour', 9)
    const last = optionEl(h, 'second', 7)
    last.focus()
    const tab = key(last, 'Tab')
    expect(tab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    const shiftTab = key(first, 'Tab', { shiftKey: true })
    expect(shiftTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
    h.unmount()
  })

  it('Teleport 浮层继承局部主题与定位样式；z-index 递增', async () => {
    const a = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07' },
      provide: darkConfig(),
    })
    click(trigger(a))
    await nextTick()
    const panelA = panelOf(a)
    expect(panelA.getAttribute('data-fit-theme')).toBe('dark')
    expect(panelA.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    expect(panelA.style.position).toBe('fixed')
    const zA = Number(panelA.style.zIndex)
    expect(zA).toBeGreaterThanOrEqual(2001)
    const b = mountVapor(FitTimePicker, { props: { modelValue: '10:15:20' } })
    click(trigger(b))
    await nextTick()
    const zB = Number(panelOf(b).style.zIndex)
    expect(zB).toBeGreaterThan(zA)
    b.unmount()
    a.unmount()
  })

  it('teleport=false 内联渲染：absolute 定位且不绑主题属性', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', teleport: false },
      provide: darkConfig(),
    })
    click(trigger(h))
    await nextTick()
    const panel = panelOf(h)
    expect(h.container.contains(panel)).toBe(true)
    expect(panel.style.position).toBe('absolute')
    expect(panel.classList.contains('is-inline')).toBe(true)
    expect(panel.getAttribute('data-fit-theme')).toBeNull()
    h.unmount()
  })

  it('placement：按指定方位定位并标注 data-placement', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', open: true, teleport: false, placement: 'top-end' },
    })
    await nextTick()
    const root = h.container.querySelector<HTMLElement>('.fit-time-picker')!
    const panel = panelOf(h)
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 200,
      width: 200,
      height: 36,
      right: 300,
      bottom: 236,
      x: 100,
      y: 200,
      toJSON: () => ({}),
    } as DOMRect)
    Object.defineProperty(panel, 'offsetWidth', { value: 250, configurable: true })
    Object.defineProperty(panel, 'offsetHeight', { value: 280, configurable: true })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(panel.style.top).toBe('-284px')
    expect(panel.style.left).toBe('-50px')
    expect(panel.getAttribute('data-placement')).toBe('top-end')
    h.unmount()
  })

  it('卸载清理浮层与全局监听', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    click(trigger(h))
    await nextTick()
    h.unmount()
    expect(document.querySelector('.fit-time-picker__panel')).toBeNull()
    expect(() => pressEscape()).not.toThrow()
    expect(() => document.body.click()).not.toThrow()
  })

  it('打开后立即关闭：nextTick 不再抢焦点', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    trigger(h).focus()
    click(trigger(h))
    pressEscape()
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })
})

describe('FitTimePicker 禁用/只读/尺寸/状态/清空', () => {
  it('disabled：is-disabled + 原生禁用 + aria-disabled，点击/键盘不展开', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', disabled: true },
    })
    expect(h.container.querySelector('.fit-time-picker.is-disabled')).not.toBeNull()
    const btn = trigger(h)
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('aria-disabled')).toBe('true')
    btn.click()
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    const down = key(btn, 'ArrowDown')
    expect(down.defaultPrevented).toBe(false)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(h.emitted()['update:open']).toBeUndefined()
    h.unmount()
  })

  it('readonly：is-readonly，可聚焦但点击/键盘不展开', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', readonly: true },
    })
    expect(h.container.querySelector('.fit-time-picker.is-readonly')).not.toBeNull()
    const btn = trigger(h)
    expect(btn.disabled).toBe(false)
    btn.focus()
    expect(document.activeElement).toBe(btn)
    click(btn)
    const enter = key(btn, 'Enter')
    expect(enter.defaultPrevented).toBe(false)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(h.emitted()['update:open']).toBeUndefined()
    h.unmount()
  })

  it('打开中置 disabled/readonly 立即关闭', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', open: false },
    })
    click(trigger(h))
    await h.setProps({ open: true })
    expect(isOpen(h)).toBe(true)
    await h.setProps({ disabled: true })
    expect(h.emitted()['update:open']).toEqual([[true], [false]])
    await h.setProps({ open: false, disabled: false })
    click(trigger(h))
    await h.setProps({ open: true })
    expect(isOpen(h)).toBe(true)
    await h.setProps({ readonly: true })
    expect(h.emitted()['update:open']).toEqual([[true], [false], [true], [false]])
    h.unmount()
  })

  it('挂载即 open=true 且 disabled：立即请求关闭，键盘/点击守卫安全', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', open: true, disabled: true },
    })
    await nextTick()
    expect(h.emitted()['update:open']).toEqual([[false]])
    const arrow = key(listbox(h, 'hour'), 'ArrowDown')
    expect(arrow.defaultPrevented).toBe(false)
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('size：sm/md/lg 修饰类', () => {
    const sm = mountVapor(FitTimePicker, { props: { modelValue: null, size: 'sm' } })
    expect(sm.container.querySelector('.fit-time-picker--sm')).not.toBeNull()
    sm.unmount()
    const md = mountVapor(FitTimePicker, { props: { modelValue: null, size: 'md' } })
    expect(md.container.querySelector('.fit-time-picker--md')).not.toBeNull()
    md.unmount()
    const lg = mountVapor(FitTimePicker, { props: { modelValue: null, size: 'lg' } })
    expect(lg.container.querySelector('.fit-time-picker--lg')).not.toBeNull()
    lg.unmount()
  })

  it('status：error/success/warning 状态类与 aria-invalid', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: null, status: 'error' },
    })
    expect(h.container.querySelector('.fit-time-picker.is-error')).not.toBeNull()
    expect(trigger(h).getAttribute('aria-invalid')).toBe('true')
    await h.setProps({ status: 'success' })
    expect(h.container.querySelector('.fit-time-picker.is-success')).not.toBeNull()
    expect(trigger(h).getAttribute('aria-invalid')).toBeNull()
    await h.setProps({ status: 'warning' })
    expect(h.container.querySelector('.fit-time-picker.is-warning')).not.toBeNull()
    h.unmount()
  })

  it('clearable：有值且悬停/聚焦时显示清空按钮，点击清空为 null 并发出事件', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-time-picker')!
    expect(root.querySelector('.fit-time-picker__clear')).toBeNull()
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    const clearBtn = root.querySelector<HTMLButtonElement>('.fit-time-picker__clear')
    expect(clearBtn).not.toBeNull()
    expect(clearBtn!.getAttribute('aria-label')).toBe('清空')
    click(clearBtn)
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    expect(h.emitted().change).toEqual([[null]])
    expect(h.emitted().clear).toEqual([[]])
    expect(isOpen(h)).toBe(false)
    await h.setProps({ modelValue: null })
    root.dispatchEvent(new MouseEvent('mouseleave'))
    await nextTick()
    expect(root.querySelector('.fit-time-picker__clear')).toBeNull()
    h.unmount()
  })

  it('clearable：聚焦时显示；禁用/只读/空值不显示', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true },
    })
    trigger(h).dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    expect(h.container.querySelector('.fit-time-picker__clear')).not.toBeNull()
    h.unmount()
    const disabled = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true, disabled: true },
    })
    disabled.container
      .querySelector('.fit-time-picker')!
      .dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(disabled.container.querySelector('.fit-time-picker__clear')).toBeNull()
    disabled.unmount()
    const readonly = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true, readonly: true },
    })
    readonly.container
      .querySelector('.fit-time-picker')!
      .dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(readonly.container.querySelector('.fit-time-picker__clear')).toBeNull()
    readonly.unmount()
    const empty = mountVapor(FitTimePicker, {
      props: { modelValue: null, clearable: true },
    })
    empty.container.querySelector('.fit-time-picker')!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(empty.container.querySelector('.fit-time-picker__clear')).toBeNull()
    empty.unmount()
  })

  it('打开浮层时清空按钮保持可见；清空不关闭浮层且聚焦触发器', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true },
    })
    click(trigger(h))
    await nextTick()
    const clearBtn = h.container.querySelector<HTMLButtonElement>('.fit-time-picker__clear')
    expect(clearBtn).not.toBeNull()
    click(clearBtn)
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    expect(isOpen(h)).toBe(true)
    await nextTick()
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })
})

describe('FitTimePicker 步长、min/max 与 disabledTime', () => {
  it('step=60：秒列仅 00，分钟列 60 项；非步长值拒绝', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '10:20:00', step: 60 },
    })
    click(trigger(h))
    await nextTick()
    expect(optionValues(h, 'second')).toEqual([0])
    expect(optionEls(h, 'minute')).toHaveLength(60)
    expect(selectedOptions(h, 'hour').map((el) => el.getAttribute('data-value'))).toEqual(['10'])
    expect(selectedOptions(h, 'minute').map((el) => el.getAttribute('data-value'))).toEqual(['20'])
    expect(selectedOptions(h, 'second').map((el) => el.getAttribute('data-value'))).toEqual(['0'])
    click(optionEl(h, 'hour', 11))
    expect(h.emitted()['update:modelValue']).toEqual([['11:20:00']])
    h.unmount()
  })

  it('step=300：分钟列按 5 分钟步进，秒列仅 00', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '10:20:00', step: 300 },
    })
    click(trigger(h))
    await nextTick()
    expect(optionValues(h, 'minute')).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
    expect(optionValues(h, 'second')).toEqual([0])
    expect(selectedOptions(h, 'minute').map((el) => el.getAttribute('data-value'))).toEqual(['20'])
    click(optionEl(h, 'minute', 35))
    expect(h.emitted()['update:modelValue']).toEqual([['10:35:00']])
    h.unmount()

    const invalid = mountVapor(FitTimePicker, {
      props: { modelValue: '10:22:00', step: 300 },
    })
    expect(trigger(invalid).querySelector('.fit-time-picker__value')?.textContent).toBe(
      '请选择时间',
    )
    invalid.unmount()
  })

  it('step=15：秒列按 15 秒步进；非步长秒拒绝', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '10:20:15', step: 15 },
    })
    click(trigger(h))
    await nextTick()
    expect(optionValues(h, 'second')).toEqual([0, 15, 30, 45])
    expect(selectedOptions(h, 'second').map((el) => el.getAttribute('data-value'))).toEqual(['15'])
    click(optionEl(h, 'second', 45))
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:45']])
    h.unmount()

    const invalid = mountVapor(FitTimePicker, {
      props: { modelValue: '10:20:16', step: 15 },
    })
    expect(trigger(invalid).querySelector('.fit-time-picker__value')?.textContent).toBe(
      '请选择时间',
    )
    invalid.unmount()
  })

  it('step=3600：分钟/秒列仅 00；非整点值拒绝', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '10:00:00', step: 3600 },
    })
    click(trigger(h))
    await nextTick()
    expect(optionValues(h, 'minute')).toEqual([0])
    expect(optionValues(h, 'second')).toEqual([0])
    click(optionEl(h, 'hour', 11))
    expect(h.emitted()['update:modelValue']).toEqual([['11:00:00']])
    h.unmount()

    const invalid = mountVapor(FitTimePicker, {
      props: { modelValue: '10:30:00', step: 3600 },
    })
    expect(trigger(invalid).querySelector('.fit-time-picker__value')?.textContent).toBe(
      '请选择时间',
    )
    invalid.unmount()
  })

  it('非法 step 回退为 1（任意秒可选）', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '10:20:31', step: 7 },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEls(h, 'second')).toHaveLength(60)
    expect(selectedOptions(h, 'second').map((el) => el.getAttribute('data-value'))).toEqual(['31'])
    click(optionEl(h, 'second', 32))
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:32']])
    h.unmount()
  })

  it('min/max：越界选项禁用，选择边界小时自动钳制分秒', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '14:20:00', min: '09:30:00', max: '18:00:00' },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 0).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 8).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 9).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 18).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 19).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 23).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'minute', 15).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(h, 'hour', 8))
    click(optionEl(h, 'hour', 19))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    click(optionEl(h, 'hour', 9))
    expect(h.emitted()['update:modelValue']).toEqual([['09:30:00']])
    await nextTick()
    expect(selectedOptions(h, 'minute').map((el) => el.getAttribute('data-value'))).toEqual(['30'])
    expect(optionEl(h, 'minute', 15).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'minute', 30).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'minute', 45).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(h, 'minute', 15))
    expect(h.emitted()['update:modelValue']).toHaveLength(1)
    click(optionEl(h, 'minute', 45))
    expect(h.emitted()['update:modelValue']).toEqual([['09:30:00'], ['09:45:00']])
    click(optionEl(h, 'hour', 18))
    expect(h.emitted()['update:modelValue']).toEqual([['09:30:00'], ['09:45:00'], ['18:00:00']])
    await nextTick()
    expect(optionEl(h, 'minute', 15).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'minute', 0).getAttribute('aria-disabled')).toBeNull()
    h.unmount()
  })

  it('min/max 秒级边界：秒列按候选时间钳制判定', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:30:00', min: '09:30:15', max: '09:30:45' },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'second', 0).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'second', 10).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'second', 15).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'second', 45).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'second', 46).getAttribute('aria-disabled')).toBe('true')
    click(optionEl(h, 'second', 10))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    click(optionEl(h, 'second', 15))
    expect(h.emitted()['update:modelValue']).toEqual([['09:30:15']])
    h.unmount()
  })

  it('min/max 与 step 组合：边界向上/向下对齐到步长网格', async () => {
    const h = mountVapor(FitTimePicker, {
      props: {
        modelValue: '14:20:00',
        step: 60,
        min: '09:30:15',
        max: '18:00:00',
      },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 8).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 9).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 18).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 19).getAttribute('aria-disabled')).toBe('true')
    click(optionEl(h, 'hour', 9))
    expect(h.emitted()['update:modelValue']).toEqual([['09:31:00']])
    h.unmount()
  })

  it('min 晚于 max：空区间全部禁用，受控值按空值展示', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '12:00:00', min: '18:00:00', max: '09:00:00' },
    })
    expect(trigger(h).querySelector('.fit-time-picker__value')?.textContent).toBe('请选择时间')
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 0).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 12).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 23).getAttribute('aria-disabled')).toBe('true')
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 0))
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    const arrow = key(listbox(h, 'hour'), 'ArrowDown')
    expect(arrow.defaultPrevented).toBe(true)
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 0))
    h.unmount()
  })

  it('非法 min/max 视为无界', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '12:00:00', min: 'bad', max: 'also-bad' },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 0).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 23).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toEqual([['10:00:00']])
    h.unmount()
  })

  it('disabledTime：按候选时间禁用小时/分钟选项，点击不生效', async () => {
    const h = mountVapor(FitTimePicker, {
      props: {
        modelValue: '11:20:00',
        disabledTime: (time: string) => time >= '12:00:00' && time < '13:00:00',
      },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 11).getAttribute('aria-disabled')).toBeNull()
    expect(optionEl(h, 'hour', 12).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 13).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(h, 'hour', 12))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    click(optionEl(h, 'hour', 13))
    expect(h.emitted()['update:modelValue']).toEqual([['13:20:00']])
    h.unmount()

    const minuteDisabled = mountVapor(FitTimePicker, {
      props: {
        modelValue: '10:20:00',
        disabledTime: (time: string) => time === '10:30:00',
      },
    })
    click(trigger(minuteDisabled))
    await nextTick()
    expect(optionEl(minuteDisabled, 'minute', 30).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(minuteDisabled, 'minute', 31).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(minuteDisabled, 'minute', 30))
    expect(minuteDisabled.emitted()['update:modelValue']).toBeUndefined()
    click(optionEl(minuteDisabled, 'minute', 31))
    expect(minuteDisabled.emitted()['update:modelValue']).toEqual([['10:31:00']])
    minuteDisabled.unmount()
  })

  it('disabledTime 与 min/max 叠加：钳制后的候选时间仍受禁用判定', async () => {
    const h = mountVapor(FitTimePicker, {
      props: {
        modelValue: '14:20:00',
        min: '09:30:00',
        max: '18:00:00',
        disabledTime: (time: string) => time === '09:30:00',
      },
    })
    click(trigger(h))
    await nextTick()
    expect(optionEl(h, 'hour', 9).getAttribute('aria-disabled')).toBe('true')
    expect(optionEl(h, 'hour', 10).getAttribute('aria-disabled')).toBeNull()
    click(optionEl(h, 'hour', 9))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('全部时间禁用：活动项回退基准时间，Enter/点击不生效', async () => {
    setNow(new Date(2024, 0, 1, 14, 20, 35))
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: null, disabledTime: () => true },
    })
    click(trigger(h))
    await nextTick()
    expect(activeOption(h, 'hour')).toBe(optionEl(h, 'hour', 14))
    expect(activeOption(h, 'minute')).toBe(optionEl(h, 'minute', 20))
    expect(activeOption(h, 'second')).toBe(optionEl(h, 'second', 35))
    expect(optionEl(h, 'hour', 14).getAttribute('aria-disabled')).toBe('true')
    const enter = key(listbox(h, 'hour'), 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    click(optionEl(h, 'hour', 10))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('空值基准时间：按当前时间对齐步长并钳制到 min/max', async () => {
    setNow(new Date(2024, 0, 1, 14, 20, 35))
    const clampedMin = mountVapor(FitTimePicker, {
      props: { modelValue: null, min: '16:00:00' },
    })
    click(trigger(clampedMin))
    await nextTick()
    expect(activeOption(clampedMin, 'hour')).toBe(optionEl(clampedMin, 'hour', 16))
    expect(activeOption(clampedMin, 'minute')).toBe(optionEl(clampedMin, 'minute', 0))
    expect(activeOption(clampedMin, 'second')).toBe(optionEl(clampedMin, 'second', 0))
    clampedMin.unmount()

    const clampedMax = mountVapor(FitTimePicker, {
      props: { modelValue: null, max: '10:00:00' },
    })
    click(trigger(clampedMax))
    await nextTick()
    expect(activeOption(clampedMax, 'hour')).toBe(optionEl(clampedMax, 'hour', 10))
    expect(activeOption(clampedMax, 'minute')).toBe(optionEl(clampedMax, 'minute', 0))
    expect(activeOption(clampedMax, 'second')).toBe(optionEl(clampedMax, 'second', 0))
    clampedMax.unmount()

    const stepped = mountVapor(FitTimePicker, {
      props: { modelValue: null, step: 60 },
    })
    click(trigger(stepped))
    await nextTick()
    expect(activeOption(stepped, 'hour')).toBe(optionEl(stepped, 'hour', 14))
    expect(activeOption(stepped, 'minute')).toBe(optionEl(stepped, 'minute', 20))
    expect(activeOption(stepped, 'second')).toBe(optionEl(stepped, 'second', 0))
    stepped.unmount()
  })

  it('空值基准时间：当前时间被禁用时向后/向前搜索可用时间', async () => {
    setNow(new Date(2024, 0, 1, 14, 20, 35))
    const forward = mountVapor(FitTimePicker, {
      props: {
        modelValue: null,
        disabledTime: (time: string) => time === '14:20:35',
      },
    })
    click(trigger(forward))
    await nextTick()
    expect(activeOption(forward, 'hour')).toBe(optionEl(forward, 'hour', 14))
    expect(activeOption(forward, 'minute')).toBe(optionEl(forward, 'minute', 20))
    expect(activeOption(forward, 'second')).toBe(optionEl(forward, 'second', 36))
    forward.unmount()

    const backward = mountVapor(FitTimePicker, {
      props: {
        modelValue: null,
        disabledTime: (time: string) => time >= '14:20:35',
      },
    })
    click(trigger(backward))
    await nextTick()
    expect(activeOption(backward, 'hour')).toBe(optionEl(backward, 'hour', 14))
    expect(activeOption(backward, 'minute')).toBe(optionEl(backward, 'minute', 20))
    expect(activeOption(backward, 'second')).toBe(optionEl(backward, 'second', 34))
    backward.unmount()
  })
})

describe('FitTimePicker 键盘操作', () => {
  it('触发器键盘：ArrowDown/ArrowUp/Enter/Space 展开；展开态 Enter/Space 关闭', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    const btn = trigger(h)
    btn.focus()
    const down = key(btn, 'ArrowDown')
    expect(down.defaultPrevented).toBe(true)
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    btn.focus()
    const arrow = key(btn, 'ArrowDown')
    expect(arrow.defaultPrevented).toBe(true)
    expect(isOpen(h)).toBe(true)
    const enter = key(btn, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    btn.focus()
    const space = key(btn, ' ')
    expect(space.defaultPrevented).toBe(true)
    await nextTick()
    expect(isOpen(h)).toBe(true)
    btn.focus()
    key(btn, ' ')
    await nextTick()
    expect(isOpen(h)).toBe(false)
    btn.focus()
    key(btn, 'ArrowUp')
    await nextTick()
    expect(isOpen(h)).toBe(true)
    h.unmount()
  })

  it('列键盘：上下移动、Home/End、左右切换列、Enter/Space 选中并保持展开', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '10:20:30' } })
    click(trigger(h))
    await nextTick()
    const hourList = listbox(h, 'hour')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 10))
    key(hourList, 'ArrowDown')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 11))
    await nextTick()
    expect(optionEl(h, 'hour', 11).getAttribute('tabindex')).toBe('0')
    expect(optionEl(h, 'hour', 10).getAttribute('tabindex')).toBe('-1')
    key(hourList, 'ArrowUp')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 10))
    key(hourList, 'Home')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 0))
    key(hourList, 'End')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 23))
    key(hourList, 'ArrowLeft')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 23))
    key(hourList, 'ArrowRight')
    expect(document.activeElement).toBe(optionEl(h, 'minute', 20))
    const minuteList = listbox(h, 'minute')
    key(minuteList, 'ArrowDown')
    expect(document.activeElement).toBe(optionEl(h, 'minute', 21))
    key(minuteList, 'ArrowLeft')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 23))
    key(listbox(h, 'hour'), 'ArrowRight')
    key(listbox(h, 'minute'), 'ArrowRight')
    expect(document.activeElement).toBe(optionEl(h, 'second', 30))
    key(listbox(h, 'second'), 'ArrowRight')
    expect(document.activeElement).toBe(optionEl(h, 'second', 30))
    key(listbox(h, 'second'), 'ArrowDown')
    expect(document.activeElement).toBe(optionEl(h, 'second', 31))
    const enter = key(listbox(h, 'second'), 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:31']])
    expect(isOpen(h)).toBe(true)
    key(listbox(h, 'second'), 'ArrowDown')
    const space = key(listbox(h, 'second'), ' ')
    expect(space.defaultPrevented).toBe(true)
    expect(h.emitted()['update:modelValue']).toEqual([['10:20:31'], ['10:20:32']])
    const unknown = key(listbox(h, 'second'), 'a')
    expect(unknown.defaultPrevented).toBe(false)
    h.unmount()
  })

  it('键盘跳过禁用项并首尾循环（min/max 边界）', async () => {
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '14:20:00', min: '09:30:00', max: '18:00:00' },
    })
    click(trigger(h))
    await nextTick()
    const hourList = listbox(h, 'hour')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 14))
    key(hourList, 'Home')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    key(hourList, 'ArrowUp')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 18))
    key(hourList, 'ArrowDown')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    key(hourList, 'End')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 18))
    h.unmount()
  })

  it('活动项被禁用时：Enter 不选中，方向键移动到相邻可用项', async () => {
    const h = mountVapor(FitTimePicker, {
      props: {
        modelValue: '12:20:00',
        disabledTime: (time: string) => time.startsWith('12:'),
      },
    })
    click(trigger(h))
    await nextTick()
    const hourList = listbox(h, 'hour')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 12))
    expect(optionEl(h, 'hour', 12).getAttribute('aria-disabled')).toBe('true')
    key(hourList, 'Enter')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    key(hourList, 'ArrowDown')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 13))
    key(hourList, 'ArrowUp')
    expect(document.activeElement).toBe(optionEl(h, 'hour', 11))
    h.unmount()
  })

  it('选项 focus 同步活动项（roving tabindex）；点击选项后聚焦该选项', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '10:20:30' } })
    click(trigger(h))
    await nextTick()
    optionEl(h, 'minute', 45).focus()
    await nextTick()
    expect(optionEl(h, 'minute', 45).getAttribute('tabindex')).toBe('0')
    expect(optionEl(h, 'minute', 20).getAttribute('tabindex')).toBe('-1')
    click(optionEl(h, 'minute', 50))
    await nextTick()
    expect(document.activeElement).toBe(optionEl(h, 'minute', 50))
    expect(optionEl(h, 'minute', 50).getAttribute('tabindex')).toBe('0')
    h.unmount()
  })

  it('打开时滚动列使活动项可见（向下/向上滚动分支）', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:30:00' } })
    const minuteOption = optionEl(h, 'minute', 30)
    const minuteList = listbox(h, 'minute')
    Object.defineProperty(minuteOption, 'offsetTop', { value: 300, configurable: true })
    Object.defineProperty(minuteOption, 'offsetHeight', { value: 32, configurable: true })
    Object.defineProperty(minuteList, 'clientHeight', { value: 200, configurable: true })
    minuteList.scrollTop = 0
    click(trigger(h))
    await nextTick()
    await nextTick()
    expect(minuteList.scrollTop).toBe(132)
    h.unmount()

    const h2 = mountVapor(FitTimePicker, { props: { modelValue: '09:30:00' } })
    const hourOption = optionEl(h2, 'hour', 9)
    const hourList = listbox(h2, 'hour')
    Object.defineProperty(hourOption, 'offsetTop', { value: 100, configurable: true })
    Object.defineProperty(hourOption, 'offsetHeight', { value: 32, configurable: true })
    Object.defineProperty(hourList, 'clientHeight', { value: 200, configurable: true })
    hourList.scrollTop = 400
    click(trigger(h2))
    await nextTick()
    await nextTick()
    expect(hourList.scrollTop).toBe(100)
    h2.unmount()
  })
})

describe('FitTimePicker 表单集成与国际化', () => {
  it('FormItem 上下文：size/status/disabled/describedBy 继承与显式覆盖', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: null, describedBy: 'hint-1' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(h.container.querySelector('.fit-time-picker--lg.is-error')).not.toBeNull()
    const btn = trigger(h)
    expect(btn.getAttribute('aria-invalid')).toBe('true')
    expect(btn.getAttribute('aria-describedby')).toBe('hint-1 fit-form-item-error-test')
    h.unmount()

    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitTimePicker, {
      props: { modelValue: null },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(h2.container.querySelector('.fit-time-picker.is-disabled')).not.toBeNull()
    expect(trigger(h2).disabled).toBe(true)
    h2.unmount()

    const h3 = mountVapor(FitTimePicker, {
      props: { modelValue: null, size: 'sm', status: 'success', disabled: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(h3.container.querySelector('.fit-time-picker--sm.is-success')).not.toBeNull()
    expect(trigger(h3).disabled).toBe(false)
    h3.unmount()
  })

  it('表单校验回报：选择/清空回报 change，失焦回报 blur；validateEvent=false 关闭', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    click(trigger(h))
    await nextTick()
    click(optionEl(h, 'hour', 10))
    expect(ctx.validate).toHaveBeenCalledWith('change')
    const foreign = document.createElement('input')
    document.body.appendChild(foreign)
    foreign.focus()
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    foreign.remove()
    h.unmount()

    const ctx2 = formItemContext()
    const h2 = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx2 },
    })
    click(trigger(h2))
    await nextTick()
    click(optionEl(h2, 'hour', 10))
    const foreign2 = document.createElement('input')
    document.body.appendChild(foreign2)
    foreign2.focus()
    expect(ctx2.validate).not.toHaveBeenCalled()
    foreign2.remove()
    h2.unmount()
  })

  it('focus/blur 事件：焦点移入浮层不触发 blur，离开组件触发一次 blur', async () => {
    const h = mountVapor(FitTimePicker, { props: { modelValue: '09:05:07' } })
    const btn = trigger(h)
    btn.focus()
    expect(h.emitted().focus).toHaveLength(1)
    click(btn)
    await nextTick()
    expect(document.activeElement).toBe(optionEl(h, 'hour', 9))
    expect(h.emitted().blur).toBeUndefined()
    optionEl(h, 'minute', 5).focus()
    expect(h.emitted().blur).toBeUndefined()
    const foreign = document.createElement('input')
    document.body.appendChild(foreign)
    foreign.focus()
    expect(h.emitted().blur).toHaveLength(1)
    foreign.remove()
    h.unmount()
  })

  it('Form 集成：必填校验、自定义校验、清空重校验、重置与禁用传导', async () => {
    const rules: Record<string, FitFormRule[]> = {
      time: [
        { required: true, message: '请选择时间', trigger: 'change' },
        {
          trigger: 'change',
          validator: (_rule, value, callback) => {
            if (typeof value === 'string' && value < '09:00:00') {
              callback('时间不能早于 09:00:00')
            } else {
              callback()
            }
          },
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { rules } })
    const picker = h.container.querySelector<HTMLElement>('[data-testid="tp-form-time"]')!
    const triggerBtn = picker.querySelector<HTMLButtonElement>('.fit-time-picker__trigger')!
    click(h.container.querySelector('.validate-trigger'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('false'),
    )
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请选择时间')
    expect(triggerBtn.getAttribute('aria-invalid')).toBe('true')
    expect(triggerBtn.getAttribute('aria-describedby')).toMatch(/fit-form-item-error-/)
    // 选择 10:30:00：change 触发校验通过，错误清除
    click(triggerBtn)
    await nextTick()
    click(optionEl(h, 'hour', 10))
    click(optionEl(h, 'minute', 30))
    click(optionEl(h, 'second', 0))
    await vi.waitFor(() => expect(h.container.querySelector('.fit-form-item__error')).toBeNull())
    expect(h.container.querySelector('.form-value')?.textContent).toBe('10:30:00')
    // 自定义校验：选择 08:00:00（早于 09:00:00）报错
    click(optionEl(h, 'hour', 8))
    click(optionEl(h, 'minute', 0))
    click(optionEl(h, 'second', 0))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe(
        '时间不能早于 09:00:00',
      ),
    )
    // 清空：回到必填错误
    picker.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    click(picker.querySelector('.fit-time-picker__clear'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请选择时间'),
    )
    expect(h.container.querySelector('.form-value')?.textContent).toBe('空')
    // clearValidate 清除错误；resetFields 恢复初始值
    click(h.container.querySelector('.clear-validate-trigger'))
    await nextTick()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    click(h.container.querySelector('.reset-trigger'))
    await nextTick()
    expect(h.container.querySelector('.form-value')?.textContent).toBe('空')
    h.unmount()
  })

  it('Form disabled 传导到时间选择器', () => {
    const h = mountVapor(FormHost, { props: { disabled: true } })
    const picker = h.container.querySelector<HTMLElement>('[data-testid="tp-form-time"]')!
    expect(picker.matches('.fit-time-picker.is-disabled')).toBe(true)
    expect(picker.querySelector<HTMLButtonElement>('.fit-time-picker__trigger')!.disabled).toBe(
      true,
    )
    h.unmount()
  })

  it('国际化：en-US 文案与运行时切换', async () => {
    const locale = ref('zh-CN')
    const provide = {
      [CONFIG_CONTEXT_KEY]: {
        size: computed(() => 'md' as const),
        locale,
        teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
      },
    }
    const h = mountVapor(FitTimePicker, {
      props: { modelValue: '09:05:07', clearable: true },
      provide,
    })
    expect(trigger(h).querySelector('.fit-time-picker__value')?.textContent).toBe('09:05:07')
    locale.value = 'en-US'
    await nextTick()
    click(trigger(h))
    await nextTick()
    const panel = panelOf(h)
    expect(panel.getAttribute('aria-label')).toBe('Choose time')
    expect(
      Array.from(panel.querySelectorAll('.fit-time-picker__list')).map((el) =>
        el.getAttribute('aria-label'),
      ),
    ).toEqual(['Hour', 'Minute', 'Second'])
    expect(h.container.querySelector('.fit-time-picker__clear')?.getAttribute('aria-label')).toBe(
      'Clear',
    )
    h.unmount()

    const empty = mountVapor(FitTimePicker, {
      props: { modelValue: null, clearable: true },
      provide,
    })
    expect(trigger(empty).querySelector('.fit-time-picker__value')?.textContent).toBe('Select time')
    empty.unmount()
  })
})

describe('FitTimePicker defineExpose 与样式纪律', () => {
  it('expose：focus/blur/clear/open/close 驱动组件状态', async () => {
    const h = mountVapor(ExposeHost, { props: { modelValue: '09:05:07' } })
    const triggerBtn = trigger(h)
    click(h.container.querySelector('.focus-trigger'))
    expect(document.activeElement).toBe(triggerBtn)
    click(h.container.querySelector('.blur-trigger'))
    expect(document.activeElement).not.toBe(triggerBtn)
    click(h.container.querySelector('.open-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-open')?.textContent).toBe('开')
    expect(isOpen(h)).toBe(true)
    click(h.container.querySelector('.close-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-open')?.textContent).toBe('关')
    expect(isOpen(h)).toBe(false)
    click(h.container.querySelector('.clear-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-value')?.textContent).toBe('空')
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    expect(h.emitted().change).toEqual([[null]])
    expect(h.emitted().clear).toEqual([[]])
    // 已为空时再次 clear 不重复发出事件
    click(h.container.querySelector('.clear-trigger'))
    await nextTick()
    expect(h.emitted().clear).toEqual([[]])
    h.unmount()
  })

  it('expose：禁用/只读时 clear/open 守卫不生效', async () => {
    const disabled = mountVapor(ExposeHost, {
      props: { modelValue: '09:05:07', disabled: true },
    })
    click(disabled.container.querySelector('.clear-trigger'))
    click(disabled.container.querySelector('.open-trigger'))
    await nextTick()
    expect(disabled.emitted()['update:modelValue']).toBeUndefined()
    expect(disabled.container.querySelector('.host-open')?.textContent).toBe('关')
    disabled.unmount()

    const readonly = mountVapor(ExposeHost, {
      props: { modelValue: '09:05:07', readonly: true },
    })
    click(readonly.container.querySelector('.clear-trigger'))
    click(readonly.container.querySelector('.open-trigger'))
    await nextTick()
    expect(readonly.emitted()['update:modelValue']).toBeUndefined()
    expect(readonly.container.querySelector('.host-open')?.textContent).toBe('关')
    readonly.unmount()
  })

  it('样式纪律：仅引用设计令牌、无硬编码色值、含 reduced-motion 降级', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const raw = readFileSync(resolve(here, '../style/index.css'), 'utf-8')
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toContain('.fit-time-picker')
    expect(css).toContain('var(--fit-')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\(/)
    expect(css).not.toContain('data-fit-theme')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/animation:\s*none|transition:\s*none/)
    expect(css).toContain('var(--fit-shadow-sm)')
    expect(css).toContain('var(--fit-motion-duration-fast)')
  })
})
