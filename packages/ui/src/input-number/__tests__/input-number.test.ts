import { computed } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import FitInputNumber from '../input-number.vue'
import ExposeHost from './expose-host.vue'

function input(container: HTMLElement): HTMLInputElement {
  const el = container.querySelector('input.fit-input-number__inner')
  expect(el).not.toBeNull()
  return el as HTMLInputElement
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-input-number')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function btn(container: HTMLElement, kind: 'increase' | 'decrease'): HTMLButtonElement {
  const el = container.querySelector(`.fit-input-number__${kind}`)
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function type(el: HTMLInputElement, value: string) {
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function blur(el: HTMLInputElement) {
  el.dispatchEvent(new FocusEvent('blur'))
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'err-1',
    describedBy: computed(() => 'err-1'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

describe('FitInputNumber', () => {
  it('默认渲染：md 尺寸 + 空值 textbox 语义 + 空值展示空串', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: null, label: '数量' } })
    expect(root(h.container).classList.contains('fit-input-number--md')).toBe(true)
    const el = input(h.container)
    expect(el.getAttribute('role')).toBe('textbox')
    expect(el.getAttribute('inputmode')).toBe('decimal')
    expect(el.getAttribute('aria-label')).toBe('数量')
    expect(el.getAttribute('aria-valuenow')).toBeNull()
    expect(el.value).toBe('')
    expect(el.id).toMatch(/^fit-input-number-\d+$/)
    h.unmount()
  })

  it('aria：空值 textbox 省略 value 属性，空→非空→空切换恢复/降级 spinbutton', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: null, min: 0, max: 10 } })
    const el = input(h.container)
    // 空值：textbox 不允许 aria-valuenow/valuemin/valuemax（axe aria-required-attr / aria-allowed-attr）
    expect(el.getAttribute('role')).toBe('textbox')
    expect(el.getAttribute('aria-valuenow')).toBeNull()
    expect(el.getAttribute('aria-valuemin')).toBeNull()
    expect(el.getAttribute('aria-valuemax')).toBeNull()
    // 非空：恢复 spinbutton + 完整 value 属性
    await h.setProps({ modelValue: 2 })
    expect(el.getAttribute('role')).toBe('spinbutton')
    expect(el.getAttribute('aria-valuenow')).toBe('2')
    expect(el.getAttribute('aria-valuemin')).toBe('0')
    expect(el.getAttribute('aria-valuemax')).toBe('10')
    // 再次清空：降级 textbox 并省略 value 属性
    await h.setProps({ modelValue: null })
    expect(el.getAttribute('role')).toBe('textbox')
    expect(el.getAttribute('aria-valuenow')).toBeNull()
    expect(el.getAttribute('aria-valuemin')).toBeNull()
    expect(el.getAttribute('aria-valuemax')).toBeNull()
    h.unmount()
  })

  it('v-model：increase/decrease 按钮步进并发出 change（含旧值）', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1 } })
    expect(input(h.container).value).toBe('1')
    btn(h.container, 'increase').click()
    expect(h.emitted()['update:modelValue']).toEqual([[2]])
    expect(h.emitted().change).toEqual([[2, 1]])
    await h.setProps({ modelValue: 2 })
    expect(input(h.container).value).toBe('2')
    btn(h.container, 'decrease').click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([1])
    expect(h.emitted().change?.[1]).toEqual([1, 2])
    h.unmount()
  })

  it('min/max：输入中不 clamp 不 emit，blur 提交时截断', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5, min: 1, max: 10 } })
    type(input(h.container), '99')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(input(h.container).value).toBe('99')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[10]])
    expect(h.emitted().change).toEqual([[10, 5]])
    await h.setProps({ modelValue: 10 })
    expect(input(h.container).value).toBe('10')
    type(input(h.container), '-5')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([1])
    h.unmount()
  })

  it('step：自定义步长', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, step: 2 } })
    btn(h.container, 'increase').click()
    expect(h.emitted()['update:modelValue']).toEqual([[3]])
    h.unmount()
  })

  it('precision：展示格式化 + 步进浮点误差按精度取整', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1.5, precision: 2 } })
    expect(input(h.container).value).toBe('1.50')
    type(input(h.container), '2.345')
    blur(input(h.container))
    // 输入中已截断到 2 位小数，提交 2.34
    expect(h.emitted()['update:modelValue']).toEqual([[2.34]])
    await h.setProps({ modelValue: 2.34 })
    expect(input(h.container).value).toBe('2.34')
    h.unmount()
    const h2 = mountVapor(FitInputNumber, {
      props: { modelValue: 0.1, step: 0.2, precision: 1 },
    })
    btn(h2.container, 'increase').click()
    expect(h2.emitted()['update:modelValue']).toEqual([[0.3]])
    h2.unmount()
  })

  it('precision：输入中超位小数即时截断', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, precision: 1 } })
    type(input(h.container), '2.345')
    expect(input(h.container).value).toBe('2.3')
    h.unmount()
  })

  it('size：sm/lg 修饰类', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, size: 'sm' } })
    expect(root(h.container).classList.contains('fit-input-number--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitInputNumber, { props: { modelValue: 1, size: 'lg' } })
    expect(root(h2.container).classList.contains('fit-input-number--lg')).toBe(true)
    h2.unmount()
  })

  it('disabled：is-disabled + 原生 disabled + 按钮禁用 + 阻断步进', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(input(h.container).disabled).toBe(true)
    expect(btn(h.container, 'increase').disabled).toBe(true)
    expect(btn(h.container, 'decrease').disabled).toBe(true)
    h.unmount()
  })

  it('readonly：阻断步进与提交但保持可聚焦', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, readonly: true } })
    expect(root(h.container).classList.contains('is-readonly')).toBe(true)
    expect(input(h.container).readOnly).toBe(true)
    btn(h.container, 'increase').click()
    type(input(h.container), '9')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('controlsPosition=right：右侧竖排渲染加减双按钮（修正旧版缺陷）', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, controlsPosition: 'right' } })
    expect(root(h.container).classList.contains('is-controls-right')).toBe(true)
    expect(h.container.querySelectorAll('.fit-input-number__increase').length).toBe(1)
    expect(h.container.querySelectorAll('.fit-input-number__decrease').length).toBe(1)
    btn(h.container, 'decrease').click()
    expect(h.emitted()['update:modelValue']).toEqual([[0]])
    h.unmount()
  })

  it('controls=false：is-without-controls 且不渲染按钮', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, controls: false } })
    expect(root(h.container).classList.contains('is-without-controls')).toBe(true)
    expect(h.container.querySelector('.fit-input-number__increase')).toBeNull()
    expect(h.container.querySelector('.fit-input-number__decrease')).toBeNull()
    h.unmount()
  })

  it('键盘：ArrowUp/ArrowDown 步进并阻止默认行为', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5 } })
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
    input(h.container).dispatchEvent(up)
    expect(up.defaultPrevented).toBe(true)
    expect(h.emitted()['update:modelValue']).toEqual([[6]])
    await h.setProps({ modelValue: 6 })
    const down = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    })
    input(h.container).dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([5])
    h.unmount()
  })

  it('focus/blur 事件透传 FocusEvent', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1 } })
    input(h.container).dispatchEvent(new FocusEvent('focus'))
    blur(input(h.container))
    expect(h.emitted().focus?.length).toBe(1)
    expect(h.emitted().focus?.[0]?.[0]).toBeInstanceOf(FocusEvent)
    expect(h.emitted().blur?.length).toBe(1)
    h.unmount()
  })

  it('stepStrictly：提交值取整到 step 倍数（5 → 6，step=3）', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, step: 3, stepStrictly: true } })
    type(input(h.container), '5')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[6]])
    h.unmount()
  })

  it('边界：到达 min/max 时对应按钮禁用（<=/>= 旧语义）', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, min: 1, max: 3 } })
    expect(btn(h.container, 'decrease').disabled).toBe(true)
    expect(btn(h.container, 'increase').disabled).toBe(false)
    await h.setProps({ modelValue: 3 })
    expect(btn(h.container, 'increase').disabled).toBe(true)
    expect(btn(h.container, 'decrease').disabled).toBe(false)
    h.unmount()
  })

  it('valueOnClear：清空默认提交 null 并发出 change(null, 旧值)', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5 } })
    type(input(h.container), '')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    expect(h.emitted().change).toEqual([[null, 5]])
    await h.setProps({ modelValue: null })
    expect(input(h.container).value).toBe('')
    h.unmount()
  })

  it('valueOnClear：min/max/数值 解析', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5, min: 2, valueOnClear: 'min' } })
    type(input(h.container), '')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[2]])
    h.unmount()
    const h2 = mountVapor(FitInputNumber, {
      props: { modelValue: 5, max: 9, valueOnClear: 'max' },
    })
    type(input(h2.container), '')
    blur(input(h2.container))
    expect(h2.emitted()['update:modelValue']).toEqual([[9]])
    h2.unmount()
    const h3 = mountVapor(FitInputNumber, { props: { modelValue: 5, valueOnClear: 0 } })
    type(input(h3.container), '')
    blur(input(h3.container))
    expect(h3.emitted()['update:modelValue']).toEqual([[0]])
    h3.unmount()
    // 'min' 但 min 非有限 → null
    const h4 = mountVapor(FitInputNumber, { props: { modelValue: 5, valueOnClear: 'min' } })
    type(input(h4.container), '')
    blur(input(h4.container))
    expect(h4.emitted()['update:modelValue']).toEqual([[null]])
    h4.unmount()
  })

  it('非法输入：blur 提交回退到 min（有限）或 0', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5, min: 1 } })
    type(input(h.container), 'abc')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[1]])
    h.unmount()
    const h2 = mountVapor(FitInputNumber, { props: { modelValue: 5 } })
    type(input(h2.container), 'abc')
    blur(input(h2.container))
    expect(h2.emitted()['update:modelValue']).toEqual([[0]])
    h2.unmount()
  })

  it('change 仅在实际变化时发出；同值提交不发 change（修正旧缺陷）', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5 } })
    type(input(h.container), '5')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[5]])
    expect(h.emitted().change).toBeUndefined()
    h.unmount()
  })

  it('外部 model 变化同步展示；输入中不被外部值打断', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1 } })
    await h.setProps({ modelValue: 7 })
    expect(input(h.container).value).toBe('7')
    type(input(h.container), '12')
    await h.setProps({ modelValue: 8 })
    expect(input(h.container).value).toBe('12')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[12]])
    h.unmount()
  })

  it('aria：valuemin/valuemax 有限才输出，valuenow 跟随当前值', async () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 2, min: 0, max: 10 } })
    const el = input(h.container)
    expect(el.getAttribute('aria-valuemin')).toBe('0')
    expect(el.getAttribute('aria-valuemax')).toBe('10')
    expect(el.getAttribute('aria-valuenow')).toBe('2')
    h.unmount()
    const h2 = mountVapor(FitInputNumber, { props: { modelValue: 2 } })
    expect(input(h2.container).getAttribute('aria-valuemin')).toBeNull()
    expect(input(h2.container).getAttribute('aria-valuemax')).toBeNull()
    h2.unmount()
  })

  it('FormItem 上下文：size/status/disabled 继承 + 校验回报 + describedBy', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitInputNumber, {
      props: { modelValue: 1 },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(root(h.container).classList.contains('fit-input-number--lg')).toBe(true)
    expect(root(h.container).classList.contains('is-error')).toBe(true)
    expect(input(h.container).getAttribute('aria-invalid')).toBe('true')
    expect(input(h.container).getAttribute('aria-describedby')).toBe('err-1')
    btn(h.container, 'increase').click()
    expect(ctx.validate).toHaveBeenCalledWith('change')
    blur(input(h.container))
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    h.unmount()
  })

  it('validateEvent=false：不回报 FormItem 校验', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitInputNumber, {
      props: { modelValue: 1, validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    btn(h.container, 'increase').click()
    blur(input(h.container))
    expect(ctx.validate).not.toHaveBeenCalled()
    h.unmount()
  })

  it('ConfigProvider 上下文：size 回退 sm', () => {
    const h = mountVapor(FitInputNumber, {
      props: { modelValue: 1 },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm') } },
    })
    expect(root(h.container).classList.contains('fit-input-number--sm')).toBe(true)
    h.unmount()
  })

  it('稳定 id：显式 id 优先，缺省唯一', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 1, id: 'qty' } })
    expect(input(h.container).id).toBe('qty')
    h.unmount()
    const h2 = mountVapor(FitInputNumber, { props: { modelValue: 1 } })
    const h3 = mountVapor(FitInputNumber, { props: { modelValue: 1 } })
    expect(input(h2.container).id).not.toBe(input(h3.container).id)
    h2.unmount()
    h3.unmount()
  })

  it('null 起步：increase 以 0 为基数', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: null } })
    btn(h.container, 'increase').click()
    expect(h.emitted()['update:modelValue']).toEqual([[1]])
    expect(h.emitted().change).toEqual([[1, null]])
    h.unmount()
  })

  it('expose：focus/blur', () => {
    const h = mountVapor(ExposeHost)
    const el = input(h.container)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(el)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(el)
    h.unmount()
  })
})

describe('FitInputNumber 边界补充（E02）', () => {
  it('stepStrictly：小数步长按小数位缩放取整（1.3 → 1.5，step=0.5）', () => {
    const h = mountVapor(FitInputNumber, {
      props: { modelValue: 1, step: 0.5, stepStrictly: true },
    })
    type(input(h.container), '1.3')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[1.5]])
    h.unmount()
  })

  it('decrease：到达 min、readonly 阻断；null 起步以 0 为基数', () => {
    const atMin = mountVapor(FitInputNumber, { props: { modelValue: 1, min: 1 } })
    btn(atMin.container, 'decrease').click()
    expect(atMin.emitted()['update:modelValue']).toBeUndefined()
    atMin.unmount()

    const readonly = mountVapor(FitInputNumber, { props: { modelValue: 1, readonly: true } })
    btn(readonly.container, 'decrease').click()
    expect(readonly.emitted()['update:modelValue']).toBeUndefined()
    readonly.unmount()

    const fromNull = mountVapor(FitInputNumber, { props: { modelValue: null } })
    btn(fromNull.container, 'decrease').click()
    expect(fromNull.emitted()['update:modelValue']).toEqual([[-1]])
    fromNull.unmount()
  })

  it('precision：0 位小数输入截断到整数；无小数点输入不截断', () => {
    const zero = mountVapor(FitInputNumber, { props: { modelValue: 1, precision: 0 } })
    type(input(zero.container), '2.9')
    expect(input(zero.container).value).toBe('2')
    blur(input(zero.container))
    expect(zero.emitted()['update:modelValue']).toEqual([[2]])
    zero.unmount()

    const noDot = mountVapor(FitInputNumber, { props: { modelValue: 1, precision: 2 } })
    type(input(noDot.container), '3')
    expect(input(noDot.container).value).toBe('3')
    blur(input(noDot.container))
    expect(noDot.emitted()['update:modelValue']).toEqual([[3]])
    noDot.unmount()
  })

  it('valueOnClear：max 非有限回退 null；旧值已为 null 清空不发 change', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5, valueOnClear: 'max' } })
    type(input(h.container), '')
    blur(input(h.container))
    expect(h.emitted()['update:modelValue']).toEqual([[null]])
    h.unmount()

    const alreadyNull = mountVapor(FitInputNumber, { props: { modelValue: null } })
    type(input(alreadyNull.container), '')
    blur(input(alreadyNull.container))
    expect(alreadyNull.emitted()['update:modelValue']).toEqual([[null]])
    expect(alreadyNull.emitted().change).toBeUndefined()
    alreadyNull.unmount()
  })

  it('键盘：非方向键不阻止默认行为、不步进', () => {
    const h = mountVapor(FitInputNumber, { props: { modelValue: 5 } })
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    input(h.container).dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(false)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })
})
