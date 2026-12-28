import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computed, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { addMonths, parseDate, todayString } from '../../date'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import type { FitFormRule } from '../../form/types'
import FitDatePicker from '../date-picker.vue'
import type { FitDatePreset } from '../types'
import ExposeHost from './date-picker-expose-host.vue'
import FormHost from './date-picker-form-host.vue'

type Host = { container: HTMLElement }

function trigger(h: Host): HTMLButtonElement {
  const el = h.container.querySelector<HTMLButtonElement>('.fit-date-picker__trigger')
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

function dayEl(h: Host, date: string): HTMLButtonElement {
  const el = panelOf(h).querySelector<HTMLButtonElement>(
    `.fit-date-picker__day[data-date="${date}"]`,
  )
  expect(el, `缺少日期格 ${date}`).not.toBeNull()
  return el!
}

function dayEls(h: Host): HTMLButtonElement[] {
  return Array.from(panelOf(h).querySelectorAll<HTMLButtonElement>('.fit-date-picker__day'))
}

function monthLabel(h: Host): string {
  return panelOf(h).querySelector('.fit-date-picker__month')?.textContent?.trim() ?? ''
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
  document.querySelectorAll('.fit-date-picker__panel').forEach((el) => el.remove())
})

describe('FitDatePicker 基础渲染与受控值', () => {
  it('默认渲染：根节点 + md 尺寸 + 占位 + dialog/grid 语义 + 浮层默认隐藏', () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: null } })
    const root = h.container.querySelector('.fit-date-picker')
    expect(root).not.toBeNull()
    expect(root!.classList.contains('fit-date-picker--md')).toBe(true)
    const btn = trigger(h)
    expect(btn.type).toBe('button')
    expect(btn.getAttribute('aria-haspopup')).toBe('dialog')
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(btn.querySelector('.fit-date-picker__value')?.textContent).toBe('请选择日期')
    expect(btn.querySelector('.fit-date-picker__value')?.classList.contains('is-placeholder')).toBe(
      true,
    )
    const panel = panelOf(h)
    expect(document.body.contains(panel)).toBe(true)
    expect(h.container.contains(panel)).toBe(false)
    expect(panel.style.display).toBe('none')
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.getAttribute('aria-label')).toBe('选择日期')
    expect(panel.querySelector('[role="grid"]')).not.toBeNull()
    expect(panel.querySelectorAll('.fit-date-picker__weekday')).toHaveLength(7)
    expect(btn.getAttribute('aria-controls')).toBe(panel.id)
    expect(btn.id).toMatch(/^fit-date-picker-\d+$/)
    expect(panel.id).toMatch(/^fit-date-picker-panel-\d+$/)
    h.unmount()
  })

  it('按绑定值定位月份并渲染 6×7 日历（闰年二月含 29 日）', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    expect(trigger(h).textContent).toContain('2024-02-15')
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(monthLabel(h)).toBe('2024年2月')
    expect(dayEls(h)).toHaveLength(42)
    expect(dayEl(h, '2024-02-29')).not.toBeNull()
    expect(dayEl(h, '2024-01-29').classList.contains('is-outside')).toBe(true)
    expect(dayEl(h, '2024-02-15').classList.contains('is-selected')).toBe(true)
    const cell = dayEl(h, '2024-02-15').closest('td')
    expect(cell?.getAttribute('aria-selected')).toBe('true')
    expect(dayEl(h, '2024-02-16').closest('td')?.getAttribute('aria-selected')).toBe('false')
    expect(dayEl(h, '2024-02-15').getAttribute('aria-label')).toBe('2024年2月15日')
    h.unmount()
  })

  it('v-model 选择：点击日期发出 update:modelValue/change 并关闭，回流后回显', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    click(dayEl(h, '2024-02-20'))
    expect(h.emitted()['update:modelValue']).toEqual([['2024-02-20']])
    expect(h.emitted().change).toEqual([['2024-02-20']])
    await nextTick()
    expect(isOpen(h)).toBe(false)
    await h.setProps({ modelValue: '2024-02-20' })
    expect(trigger(h).textContent).toContain('2024-02-20')
    expect(
      trigger(h).querySelector('.fit-date-picker__value')?.classList.contains('is-placeholder'),
    ).toBe(false)
    h.unmount()
  })

  it('点击已选日期：不重复发出 change，仅关闭浮层', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    click(dayEl(h, '2024-02-15'))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().change).toBeUndefined()
    await nextTick()
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('点击跨月补齐日期：选中该日期并关闭', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    click(dayEl(h, '2024-01-29'))
    expect(h.emitted()['update:modelValue']).toEqual([['2024-01-29']])
    expect(h.emitted().change).toEqual([['2024-01-29']])
    h.unmount()
  })

  it('非法 modelValue 按空值展示；选择合法日期后正常发出', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: 'bad-date' } })
    expect(trigger(h).querySelector('.fit-date-picker__value')?.textContent).toBe('请选择日期')
    expect(
      trigger(h).querySelector('.fit-date-picker__value')?.classList.contains('is-placeholder'),
    ).toBe(true)
    click(trigger(h))
    await nextTick()
    const today = todayString()
    expect(monthLabel(h)).toBe(`${today.slice(0, 4)}年${Number(today.slice(5, 7))}月`)
    click(dayEl(h, today))
    expect(h.emitted()['update:modelValue']).toEqual([[today]])
    h.unmount()
  })

  it('自定义 placeholder 与 label/required/describedBy/id 透传', () => {
    const h = mountVapor(FitDatePicker, {
      props: {
        modelValue: null,
        placeholder: '选择入职日期',
        label: '入职日期',
        required: true,
        describedBy: 'hint-1',
        id: 'custom-date',
      },
    })
    const btn = trigger(h)
    expect(btn.querySelector('.fit-date-picker__value')?.textContent).toBe('选择入职日期')
    expect(btn.getAttribute('aria-label')).toBe('入职日期 选择入职日期')
    expect(btn.getAttribute('aria-required')).toBe('true')
    expect(btn.getAttribute('aria-describedby')).toBe('hint-1')
    expect(btn.id).toBe('custom-date')
    h.unmount()
  })

  it('name 渲染 hidden input 承载当前值', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', name: 'birthday' },
    })
    const hidden = h.container.querySelector<HTMLInputElement>('input[type="hidden"]')!
    expect(hidden.name).toBe('birthday')
    expect(hidden.value).toBe('2024-02-15')
    await h.setProps({ modelValue: null })
    expect(hidden.value).toBe('')
    h.unmount()
  })
})

describe('FitDatePicker v-model:open 与浮层行为', () => {
  it('v-model:open 受控：点击触发器发出 update:open，外部回流后展开/收起', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: null, open: false } })
    click(trigger(h))
    expect(h.emitted()['update:open']).toEqual([[true]])
    expect(isOpen(h)).toBe(false)
    await h.setProps({ open: true })
    expect(isOpen(h)).toBe(true)
    expect(trigger(h).getAttribute('aria-expanded')).toBe('true')
    expect(h.container.querySelector('.fit-date-picker')?.classList.contains('is-open')).toBe(true)
    // 点击触发器再次关闭
    click(trigger(h))
    expect(h.emitted()['update:open']).toEqual([[true], [false]])
    await h.setProps({ open: false })
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('非受控 open：点击触发器本地展开，Escape 关闭', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    pressEscape()
    await nextTick()
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('外部点击关闭；焦点在浮层内/body 时还原触发器，焦点在他处时不抢占', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    trigger(h).focus()
    click(trigger(h))
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    click(document.body)
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(document.activeElement).toBe(trigger(h))

    // 焦点在外部输入框时外部点击关闭不抢占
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
    const a = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    const b = mountVapor(FitDatePicker, { props: { modelValue: '2024-03-10' } })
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

  it('初始 open=true：挂载后聚焦活动日期，关闭时回退聚焦触发器', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15', open: true } })
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    pressEscape()
    await nextTick()
    expect(h.emitted()['update:open']).toEqual([[false]])
    await h.setProps({ open: false })
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })

  it('Tab 焦点圈定在浮层内循环（首尾互跳）', async () => {
    const presets: FitDatePreset[] = [{ label: '今天', value: '2024-02-15' }]
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', presets },
    })
    click(trigger(h))
    await nextTick()
    const panel = panelOf(h)
    const prev = panel.querySelector<HTMLButtonElement>('.fit-date-picker__nav')!
    const preset = panel.querySelector<HTMLButtonElement>('.fit-date-picker__preset')!
    preset.focus()
    const tab = key(preset, 'Tab')
    expect(tab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(prev)
    const shiftTab = key(prev, 'Tab', { shiftKey: true })
    expect(shiftTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(preset)
    h.unmount()
  })

  it('Teleport 浮层继承局部主题与定位样式；z-index 递增', async () => {
    const a = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15' },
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
    const b = mountVapor(FitDatePicker, { props: { modelValue: '2024-03-10' } })
    click(trigger(b))
    await nextTick()
    const zB = Number(panelOf(b).style.zIndex)
    expect(zB).toBeGreaterThan(zA)
    b.unmount()
    a.unmount()
  })

  it('teleport=false 内联渲染：absolute 定位且不绑主题属性', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', teleport: false },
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
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', open: true, teleport: false, placement: 'top-end' },
    })
    await nextTick()
    const root = h.container.querySelector<HTMLElement>('.fit-date-picker')!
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
    // inline 相对锚点：top-end → top = -(280 + 4) = -284；left = 200 - 250 = -50
    expect(panel.style.top).toBe('-284px')
    expect(panel.style.left).toBe('-50px')
    expect(panel.getAttribute('data-placement')).toBe('top-end')
    h.unmount()
  })

  it('卸载清理浮层与全局监听', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    h.unmount()
    expect(document.querySelector('.fit-date-picker__panel')).toBeNull()
    expect(() => pressEscape()).not.toThrow()
    expect(() => document.body.click()).not.toThrow()
  })

  it('打开后立即关闭：nextTick 不再抢焦点', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    trigger(h).focus()
    click(trigger(h))
    pressEscape()
    await nextTick()
    expect(isOpen(h)).toBe(false)
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })
})

describe('FitDatePicker 禁用/只读/尺寸/状态/清空', () => {
  it('disabled：is-disabled + 原生禁用 + aria-disabled，点击/键盘不展开', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', disabled: true },
    })
    expect(h.container.querySelector('.fit-date-picker.is-disabled')).not.toBeNull()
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
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', readonly: true },
    })
    expect(h.container.querySelector('.fit-date-picker.is-readonly')).not.toBeNull()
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
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', open: false },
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
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', open: true, disabled: true },
    })
    await nextTick()
    expect(h.emitted()['update:open']).toEqual([[false]])
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    const arrow = key(grid, 'ArrowRight')
    expect(arrow.defaultPrevented).toBe(false)
    click(dayEl(h, '2024-02-16'))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('size：sm/md/lg 修饰类', () => {
    const sm = mountVapor(FitDatePicker, { props: { modelValue: null, size: 'sm' } })
    expect(sm.container.querySelector('.fit-date-picker--sm')).not.toBeNull()
    sm.unmount()
    const md = mountVapor(FitDatePicker, { props: { modelValue: null, size: 'md' } })
    expect(md.container.querySelector('.fit-date-picker--md')).not.toBeNull()
    md.unmount()
    const lg = mountVapor(FitDatePicker, { props: { modelValue: null, size: 'lg' } })
    expect(lg.container.querySelector('.fit-date-picker--lg')).not.toBeNull()
    lg.unmount()
  })

  it('status：error/success/warning 状态类与 aria-invalid', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: null, status: 'error' },
    })
    expect(h.container.querySelector('.fit-date-picker.is-error')).not.toBeNull()
    expect(trigger(h).getAttribute('aria-invalid')).toBe('true')
    await h.setProps({ status: 'success' })
    expect(h.container.querySelector('.fit-date-picker.is-success')).not.toBeNull()
    expect(trigger(h).getAttribute('aria-invalid')).toBeNull()
    await h.setProps({ status: 'warning' })
    expect(h.container.querySelector('.fit-date-picker.is-warning')).not.toBeNull()
    h.unmount()
  })

  it('clearable：有值且悬停/聚焦时显示清空按钮，点击清空为 null 并发出事件', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-date-picker')!
    expect(root.querySelector('.fit-date-picker__clear')).toBeNull()
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    const clearBtn = root.querySelector<HTMLButtonElement>('.fit-date-picker__clear')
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
    expect(root.querySelector('.fit-date-picker__clear')).toBeNull()
    h.unmount()
  })

  it('clearable：聚焦时显示；禁用/只读/空值不显示', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
    })
    trigger(h).dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    expect(h.container.querySelector('.fit-date-picker__clear')).not.toBeNull()
    h.unmount()
    const disabled = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true, disabled: true },
    })
    disabled.container
      .querySelector('.fit-date-picker')!
      .dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(disabled.container.querySelector('.fit-date-picker__clear')).toBeNull()
    disabled.unmount()
    const readonly = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true, readonly: true },
    })
    readonly.container
      .querySelector('.fit-date-picker')!
      .dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(readonly.container.querySelector('.fit-date-picker__clear')).toBeNull()
    readonly.unmount()
    const empty = mountVapor(FitDatePicker, {
      props: { modelValue: null, clearable: true },
    })
    empty.container.querySelector('.fit-date-picker')!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(empty.container.querySelector('.fit-date-picker__clear')).toBeNull()
    empty.unmount()
  })

  it('打开浮层时清空按钮保持可见；清空不关闭浮层且聚焦触发器', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
    })
    click(trigger(h))
    await nextTick()
    const clearBtn = h.container.querySelector<HTMLButtonElement>('.fit-date-picker__clear')
    expect(clearBtn).not.toBeNull()
    click(clearBtn)
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    expect(isOpen(h)).toBe(true)
    await nextTick()
    expect(document.activeElement).toBe(trigger(h))
    h.unmount()
  })
})

describe('FitDatePicker 禁用日期、边界与快捷选择', () => {
  it('disabledDate + min/max：禁用格 aria-disabled 且点击不生效，合法日期可选', async () => {
    const disabledDate = vi.fn((date: string) => date === '2024-02-20')
    const h = mountVapor(FitDatePicker, {
      props: {
        modelValue: '2024-02-15',
        disabledDate,
        min: '2024-02-05',
        max: '2024-02-25',
      },
    })
    click(trigger(h))
    await nextTick()
    expect(disabledDate).toHaveBeenCalledWith('2024-02-15')
    const disabled = dayEl(h, '2024-02-20')
    expect(disabled.getAttribute('aria-disabled')).toBe('true')
    expect(disabled.classList.contains('is-disabled')).toBe(true)
    expect(dayEl(h, '2024-02-04').getAttribute('aria-disabled')).toBe('true')
    expect(dayEl(h, '2024-02-26').getAttribute('aria-disabled')).toBe('true')
    expect(dayEl(h, '2024-02-05').getAttribute('aria-disabled')).toBeNull()
    expect(dayEl(h, '2024-02-25').getAttribute('aria-disabled')).toBeNull()
    click(disabled)
    click(dayEl(h, '2024-02-04'))
    click(dayEl(h, '2024-02-26'))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(isOpen(h)).toBe(true)
    click(dayEl(h, '2024-02-16'))
    expect(h.emitted()['update:modelValue']).toEqual([['2024-02-16']])
    h.unmount()
  })

  it('非法 min/max 视为无界', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', min: 'bad', max: 'also-bad' },
    })
    click(trigger(h))
    await nextTick()
    expect(dayEl(h, '2024-02-01').getAttribute('aria-disabled')).toBeNull()
    expect(dayEl(h, '2024-02-29').getAttribute('aria-disabled')).toBeNull()
    h.unmount()
  })

  it('presets：点击即选中并关闭；禁用/非法快捷项不生效；当前值高亮', async () => {
    const presets: FitDatePreset[] = [
      { label: '今天', value: '2024-02-29' },
      { label: '昨天', value: '2024-02-28' },
      { label: '禁用', value: '2024-02-20' },
      { label: '非法', value: 'bad' },
    ]
    const h = mountVapor(FitDatePicker, {
      props: {
        modelValue: '2024-02-28',
        presets,
        disabledDate: (date: string) => date === '2024-02-20',
      },
    })
    click(trigger(h))
    await nextTick()
    const buttons = Array.from(
      panelOf(h).querySelectorAll<HTMLButtonElement>('.fit-date-picker__preset'),
    )
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['今天', '昨天', '禁用', '非法'])
    expect(buttons[1]!.classList.contains('is-active')).toBe(true)
    expect(buttons[2]!.getAttribute('aria-disabled')).toBe('true')
    click(buttons[2]!)
    click(buttons[3]!)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(isOpen(h)).toBe(true)
    click(buttons[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([['2024-02-29']])
    expect(h.emitted().change).toEqual([['2024-02-29']])
    await nextTick()
    expect(isOpen(h)).toBe(false)
    h.unmount()
  })

  it('禁用态下点击快捷项守卫不生效', async () => {
    const h = mountVapor(FitDatePicker, {
      props: {
        modelValue: null,
        open: true,
        disabled: true,
        presets: [{ label: '今天', value: '2024-02-29' }],
      },
    })
    await nextTick()
    click(panelOf(h).querySelector('.fit-date-picker__preset'))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('无 presets 时不渲染快捷区', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    expect(panelOf(h).querySelector('.fit-date-picker__presets')).toBeNull()
    h.unmount()
  })
})

describe('FitDatePicker 键盘操作与月份导航', () => {
  it('触发器键盘：ArrowDown/ArrowUp/Enter/Space 展开；展开态 Enter/Space 关闭', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    const btn = trigger(h)
    btn.focus()
    const down = key(btn, 'ArrowDown')
    expect(down.defaultPrevented).toBe(true)
    await nextTick()
    expect(isOpen(h)).toBe(true)
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    // 展开态焦点在触发器时 Enter/Space 关闭，ArrowDown 不关闭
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

  it('网格键盘：方向键移动焦点日期、Home/End 周首尾、Enter/Space 选中', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    key(grid, 'ArrowRight')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-16'))
    key(grid, 'ArrowLeft')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    key(grid, 'ArrowDown')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-22'))
    key(grid, 'ArrowUp')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    key(grid, 'Home')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-12'))
    key(grid, 'End')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-18'))
    key(grid, 'ArrowRight')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-19'))
    const enter = key(grid, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(h.emitted()['update:modelValue']).toEqual([['2024-02-19']])
    await nextTick()
    expect(isOpen(h)).toBe(false)
    h.unmount()

    const h2 = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h2))
    await nextTick()
    const grid2 = panelOf(h2).querySelector<HTMLElement>('[role="grid"]')!
    key(grid2, 'ArrowRight')
    await nextTick()
    const space = key(grid2, ' ')
    expect(space.defaultPrevented).toBe(true)
    expect(h2.emitted()['update:modelValue']).toEqual([['2024-02-16']])
    h2.unmount()
  })

  it('PageUp/PageDown 切换月份并保持日号收敛；Shift 切换年份', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-01-31' } })
    click(trigger(h))
    await nextTick()
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    key(grid, 'PageDown')
    await nextTick()
    expect(monthLabel(h)).toBe('2024年2月')
    expect(document.activeElement).toBe(dayEl(h, '2024-02-29'))
    key(grid, 'PageDown')
    await nextTick()
    expect(monthLabel(h)).toBe('2024年3月')
    expect(document.activeElement).toBe(dayEl(h, '2024-03-29'))
    key(grid, 'PageUp')
    await nextTick()
    expect(monthLabel(h)).toBe('2024年2月')
    expect(document.activeElement).toBe(dayEl(h, '2024-02-29'))
    key(grid, 'PageDown', { shiftKey: true })
    await nextTick()
    expect(monthLabel(h)).toBe('2025年2月')
    expect(document.activeElement).toBe(dayEl(h, '2025-02-28'))
    key(grid, 'PageUp', { shiftKey: true })
    await nextTick()
    expect(monthLabel(h)).toBe('2024年2月')
    expect(document.activeElement).toBe(dayEl(h, '2024-02-28'))
    h.unmount()
  })

  it('跨年方向键：12-31 ArrowRight → 次年 01-01，ArrowLeft 返回', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-12-31' } })
    click(trigger(h))
    await nextTick()
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    key(grid, 'ArrowRight')
    await nextTick()
    expect(monthLabel(h)).toBe('2025年1月')
    expect(document.activeElement).toBe(dayEl(h, '2025-01-01'))
    key(grid, 'ArrowLeft')
    await nextTick()
    expect(monthLabel(h)).toBe('2024年12月')
    expect(document.activeElement).toBe(dayEl(h, '2024-12-31'))
    h.unmount()
  })

  it('禁用日期可聚焦但 Enter 不选中；未知按键不拦截', async () => {
    const h = mountVapor(FitDatePicker, {
      props: {
        modelValue: '2024-02-15',
        disabledDate: (date: string) => date === '2024-02-16',
      },
    })
    click(trigger(h))
    await nextTick()
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    key(grid, 'ArrowRight')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-16'))
    key(grid, 'Enter')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(isOpen(h)).toBe(true)
    const unknown = key(grid, 'a')
    expect(unknown.defaultPrevented).toBe(false)
    h.unmount()
  })

  it('月份导航按钮：上一月/下一月切换并保持日号收敛，不关闭浮层', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-03-31' } })
    click(trigger(h))
    await nextTick()
    const navs = Array.from(panelOf(h).querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav'))
    expect(navs[0]!.getAttribute('aria-label')).toBe('上一月')
    expect(navs[1]!.getAttribute('aria-label')).toBe('下一月')
    click(navs[0]!)
    await nextTick()
    expect(monthLabel(h)).toBe('2024年2月')
    expect(dayEl(h, '2024-02-29').getAttribute('tabindex')).toBe('0')
    expect(isOpen(h)).toBe(true)
    click(navs[1]!)
    await nextTick()
    expect(monthLabel(h)).toBe('2024年3月')
    expect(dayEl(h, '2024-03-29').getAttribute('tabindex')).toBe('0')
    // 跨年：12 月 → 次年 1 月
    pressEscape()
    await nextTick()
    await h.setProps({ modelValue: '2024-12-15' })
    click(trigger(h))
    await nextTick()
    // 重新打开后视图同步到 2024-12
    expect(monthLabel(h)).toBe('2024年12月')
    click(panelOf(h).querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav')[1]!)
    await nextTick()
    expect(monthLabel(h)).toBe('2025年1月')
    h.unmount()
  })

  it('月份导航边界：0001-01 上一月与 9999-12 下一月安全无操作', async () => {
    const min = mountVapor(FitDatePicker, { props: { modelValue: '0001-01-15' } })
    click(trigger(min))
    await nextTick()
    click(panelOf(min).querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav')[0]!)
    await nextTick()
    expect(monthLabel(min)).toBe('1年1月')
    min.unmount()
    const max = mountVapor(FitDatePicker, { props: { modelValue: '9999-12-15' } })
    click(trigger(max))
    await nextTick()
    click(panelOf(max).querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav')[1]!)
    await nextTick()
    expect(monthLabel(max)).toBe('9999年12月')
    max.unmount()
  })

  it('End 在支持范围边界安全无操作', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '9999-12-31' } })
    click(trigger(h))
    await nextTick()
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    key(grid, 'End')
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '9999-12-31'))
    h.unmount()
  })

  it('日期格 focus 事件同步活动日期（roving tabindex）', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    click(trigger(h))
    await nextTick()
    dayEl(h, '2024-02-20').focus()
    await nextTick()
    expect(dayEl(h, '2024-02-20').getAttribute('tabindex')).toBe('0')
    expect(dayEl(h, '2024-02-15').getAttribute('tabindex')).toBe('-1')
    h.unmount()
  })

  it('今天标记：is-today 与 aria-current=date', async () => {
    const today = todayString()
    const h = mountVapor(FitDatePicker, { props: { modelValue: today } })
    click(trigger(h))
    await nextTick()
    const el = dayEl(h, today)
    expect(el.classList.contains('is-today')).toBe(true)
    expect(el.getAttribute('aria-current')).toBe('date')
    h.unmount()
  })

  it('初始活动日期：今天被禁用时回退到当月首个可用日', async () => {
    const today = todayString()
    const parts = parseDate(today)!
    const expected = parts.day === 1 ? `${today.slice(0, 8)}02` : `${today.slice(0, 8)}01`
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: null, disabledDate: (date: string) => date === today },
    })
    click(trigger(h))
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, expected))
    h.unmount()
  })

  it('初始视图：今天早于 min 时定位到 min 所在月；晚于 max 时定位到 max 所在月', async () => {
    const future = mountVapor(FitDatePicker, {
      props: { modelValue: null, min: '2030-05-10' },
    })
    click(trigger(future))
    await nextTick()
    expect(monthLabel(future)).toBe('2030年5月')
    expect(document.activeElement).toBe(dayEl(future, '2030-05-10'))
    future.unmount()

    const past = mountVapor(FitDatePicker, {
      props: { modelValue: null, max: '2020-03-05' },
    })
    click(trigger(past))
    await nextTick()
    expect(monthLabel(past)).toBe('2020年3月')
    expect(document.activeElement).toBe(dayEl(past, '2020-03-01'))
    past.unmount()
  })

  it('全部日期禁用：活动日期回退今天，Enter 不选中', async () => {
    const today = todayString()
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: null, disabledDate: () => true },
    })
    click(trigger(h))
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, today))
    const grid = panelOf(h).querySelector<HTMLElement>('[role="grid"]')!
    key(grid, 'Enter')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })
})

describe('FitDatePicker 表单集成与国际化', () => {
  it('FormItem 上下文：size/status/disabled/describedBy 继承与显式覆盖', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: null, describedBy: 'hint-1' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(h.container.querySelector('.fit-date-picker--lg.is-error')).not.toBeNull()
    const btn = trigger(h)
    expect(btn.getAttribute('aria-invalid')).toBe('true')
    expect(btn.getAttribute('aria-describedby')).toBe('hint-1 fit-form-item-error-test')
    h.unmount()

    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitDatePicker, {
      props: { modelValue: null },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(h2.container.querySelector('.fit-date-picker.is-disabled')).not.toBeNull()
    expect(trigger(h2).disabled).toBe(true)
    h2.unmount()

    const h3 = mountVapor(FitDatePicker, {
      props: { modelValue: null, size: 'sm', status: 'success', disabled: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(h3.container.querySelector('.fit-date-picker--sm.is-success')).not.toBeNull()
    expect(trigger(h3).disabled).toBe(false)
    h3.unmount()
  })

  it('表单校验回报：选择/清空回报 change，失焦回报 blur；validateEvent=false 关闭', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    click(trigger(h))
    await nextTick()
    click(dayEl(h, '2024-02-16'))
    expect(ctx.validate).toHaveBeenCalledWith('change')
    trigger(h).dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    h.unmount()

    const ctx2 = formItemContext()
    const h2 = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx2 },
    })
    click(trigger(h2))
    await nextTick()
    click(dayEl(h2, '2024-02-16'))
    trigger(h2).dispatchEvent(new FocusEvent('blur'))
    expect(ctx2.validate).not.toHaveBeenCalled()
    h2.unmount()
  })

  it('focus/blur 事件：焦点移入浮层不触发 blur，离开组件触发一次 blur', async () => {
    const h = mountVapor(FitDatePicker, { props: { modelValue: '2024-02-15' } })
    const btn = trigger(h)
    btn.focus()
    expect(h.emitted().focus).toHaveLength(1)
    click(btn)
    await nextTick()
    expect(document.activeElement).toBe(dayEl(h, '2024-02-15'))
    expect(h.emitted().blur).toBeUndefined()
    // 焦点移入浮层内另一日期：仍不触发 blur
    dayEl(h, '2024-02-16').focus()
    expect(h.emitted().blur).toBeUndefined()
    // 焦点离开到外部输入框：触发一次 blur
    const foreign = document.createElement('input')
    document.body.appendChild(foreign)
    foreign.focus()
    expect(h.emitted().blur).toHaveLength(1)
    foreign.remove()
    h.unmount()
  })

  it('Form 集成：必填校验、自定义校验、清空重校验、重置与禁用传导', async () => {
    const today = todayString()
    const yearStart = `${today.slice(0, 4)}-01-01`
    const prevYear = addMonths(today, -12)!
    const rules: Record<string, FitFormRule[]> = {
      date: [
        { required: true, message: '请选择日期', trigger: 'change' },
        {
          trigger: 'change',
          validator: (_rule, value, callback) => {
            if (typeof value === 'string' && value < yearStart) {
              callback(`日期不能早于 ${yearStart}`)
            } else {
              callback()
            }
          },
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { rules } })
    const picker = h.container.querySelector<HTMLElement>('[data-testid="dp-form-date"]')!
    const triggerBtn = picker.querySelector<HTMLButtonElement>('.fit-date-picker__trigger')!
    click(h.container.querySelector('.validate-trigger'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('false'),
    )
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请选择日期')
    expect(triggerBtn.getAttribute('aria-invalid')).toBe('true')
    expect(triggerBtn.getAttribute('aria-describedby')).toMatch(/fit-form-item-error-/)
    // 选择今天：change 触发校验通过，错误清除
    click(triggerBtn)
    await nextTick()
    click(dayEl(h, today))
    await vi.waitFor(() => expect(h.container.querySelector('.fit-form-item__error')).toBeNull())
    expect(h.container.querySelector('.form-value')?.textContent).toBe(today)
    // 自定义校验：选择去年同日（早于今年 1 月 1 日）报错
    click(triggerBtn)
    await nextTick()
    const prevNav = panelOf(h).querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav')[0]!
    for (let i = 0; i < 12; i += 1) click(prevNav)
    await nextTick()
    click(dayEl(h, prevYear))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe(
        `日期不能早于 ${yearStart}`,
      ),
    )
    // 清空：回到必填错误
    picker.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    click(picker.querySelector('.fit-date-picker__clear'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请选择日期'),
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

  it('Form disabled 传导到日期选择器', () => {
    const h = mountVapor(FormHost, { props: { disabled: true } })
    const picker = h.container.querySelector<HTMLElement>('[data-testid="dp-form-date"]')!
    expect(picker.matches('.fit-date-picker.is-disabled')).toBe(true)
    expect(picker.querySelector<HTMLButtonElement>('.fit-date-picker__trigger')!.disabled).toBe(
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
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
      provide,
    })
    expect(trigger(h).querySelector('.fit-date-picker__value')?.textContent).toBe('2024-02-15')
    locale.value = 'en-US'
    await nextTick()
    click(trigger(h))
    await nextTick()
    const panel = panelOf(h)
    expect(panel.getAttribute('aria-label')).toBe('Choose date')
    expect(monthLabel(h)).toBe('February 2024')
    expect(
      Array.from(panel.querySelectorAll('.fit-date-picker__weekday')).map((el) =>
        el.textContent?.trim(),
      ),
    ).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    const navs = panel.querySelectorAll<HTMLButtonElement>('.fit-date-picker__nav')
    expect(navs[0]!.getAttribute('aria-label')).toBe('Previous month')
    expect(navs[1]!.getAttribute('aria-label')).toBe('Next month')
    expect(dayEl(h, '2024-02-15').getAttribute('aria-label')).toBe('2/15/2024')
    h.unmount()

    const empty = mountVapor(FitDatePicker, {
      props: { modelValue: null, clearable: true },
      provide,
    })
    expect(trigger(empty).querySelector('.fit-date-picker__value')?.textContent).toBe('Select date')
    empty.unmount()
  })

  it('en-US 清空按钮可访问名称', async () => {
    const h = mountVapor(FitDatePicker, {
      props: { modelValue: '2024-02-15', clearable: true },
      provide: {
        [CONFIG_CONTEXT_KEY]: {
          size: computed(() => 'md' as const),
          locale: computed(() => 'en-US'),
          teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
        },
      },
    })
    h.container.querySelector('.fit-date-picker')!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(h.container.querySelector('.fit-date-picker__clear')?.getAttribute('aria-label')).toBe(
      'Clear',
    )
    h.unmount()
  })
})

describe('FitDatePicker defineExpose 与样式纪律', () => {
  it('expose：focus/blur/clear/open/close 驱动组件状态', async () => {
    const h = mountVapor(ExposeHost, { props: { modelValue: '2024-02-15' } })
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
      props: { modelValue: '2024-02-15', disabled: true },
    })
    click(disabled.container.querySelector('.clear-trigger'))
    click(disabled.container.querySelector('.open-trigger'))
    await nextTick()
    expect(disabled.emitted()['update:modelValue']).toBeUndefined()
    expect(disabled.container.querySelector('.host-open')?.textContent).toBe('关')
    disabled.unmount()

    const readonly = mountVapor(ExposeHost, {
      props: { modelValue: '2024-02-15', readonly: true },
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
    expect(css).toContain('.fit-date-picker')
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
