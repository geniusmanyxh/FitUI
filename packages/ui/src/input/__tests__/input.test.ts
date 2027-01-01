import { computed } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import type { FitIconData } from '../../icon'
import FitInput from '../input.vue'
import ExposeHost from './expose-host.vue'

function input(container: HTMLElement): HTMLInputElement {
  const el = container.querySelector('input.fit-input__inner')
  expect(el).not.toBeNull()
  return el as HTMLInputElement
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-input')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function type(el: HTMLInputElement, value: string) {
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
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

const searchIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/>',
}

describe('FitInput', () => {
  it('默认渲染：fit-input 根 + md 尺寸 + 原生 text 输入', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    expect(root(h.container).classList.contains('fit-input--md')).toBe(true)
    const el = input(h.container)
    expect(el.type).toBe('text')
    expect(el.value).toBe('')
    h.unmount()
  })

  it('v-model：输入发出 update:modelValue 与 input，回流后展示同步', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    type(input(h.container), '你好')
    expect(h.emitted()['update:modelValue']).toEqual([['你好']])
    expect(h.emitted().input).toEqual([['你好']])
    await h.setProps({ modelValue: '你好' })
    expect(input(h.container).value).toBe('你好')
    h.unmount()
  })

  it('type：password/number 透传原生类型', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', type: 'password' } })
    expect(input(h.container).type).toBe('password')
    h.unmount()
    const h2 = mountVapor(FitInput, { props: { modelValue: '', type: 'number' } })
    expect(input(h2.container).type).toBe('number')
    h2.unmount()
  })

  it('size：sm/lg 修饰类', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', size: 'sm' } })
    expect(root(h.container).classList.contains('fit-input--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitInput, { props: { modelValue: '', size: 'lg' } })
    expect(root(h2.container).classList.contains('fit-input--lg')).toBe(true)
    h2.unmount()
  })

  it('disabled：is-disabled + 原生 disabled', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(input(h.container).disabled).toBe(true)
    h.unmount()
  })

  it('readonly：is-readonly + 原生 readonly，保持可聚焦', () => {
    const h = mountVapor(FitInput, { props: { modelValue: 'abc', readonly: true } })
    expect(root(h.container).classList.contains('is-readonly')).toBe(true)
    const el = input(h.container)
    expect(el.readOnly).toBe(true)
    expect(el.disabled).toBe(false)
    h.unmount()
  })

  it('status：error/success/warning 状态类与 aria-invalid', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', status: 'error' } })
    expect(root(h.container).classList.contains('is-error')).toBe(true)
    expect(input(h.container).getAttribute('aria-invalid')).toBe('true')
    await h.setProps({ status: 'success' })
    expect(root(h.container).classList.contains('is-success')).toBe(true)
    expect(input(h.container).getAttribute('aria-invalid')).toBeNull()
    await h.setProps({ status: 'warning' })
    expect(root(h.container).classList.contains('is-warning')).toBe(true)
    h.unmount()
  })

  it('clearable：有值且悬停时显示清空按钮，点击清空并发出事件', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: 'abc', clearable: true } })
    expect(h.container.querySelector('.fit-input__clear')).toBeNull()
    root(h.container).dispatchEvent(new MouseEvent('mouseenter'))
    await h.rerender()
    const btn = h.container.querySelector('.fit-input__clear')
    expect(btn).not.toBeNull()
    expect(btn?.getAttribute('aria-label')).toBe('清空')
    ;(btn as HTMLButtonElement).click()
    expect(h.emitted()['update:modelValue']).toEqual([['']])
    expect(h.emitted().input).toEqual([['']])
    expect(h.emitted().change).toEqual([['']])
    expect(h.emitted().clear).toEqual([[]])
    await h.setProps({ modelValue: '' })
    root(h.container).dispatchEvent(new MouseEvent('mouseleave'))
    await h.rerender()
    expect(h.container.querySelector('.fit-input__clear')).toBeNull()
    h.unmount()
  })

  it('clearable：聚焦时显示；禁用/只读/空值不显示', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: 'abc', clearable: true } })
    input(h.container).dispatchEvent(new FocusEvent('focus'))
    await h.rerender()
    expect(h.container.querySelector('.fit-input__clear')).not.toBeNull()
    expect(root(h.container).classList.contains('is-focus')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitInput, {
      props: { modelValue: 'abc', clearable: true, disabled: true },
    })
    root(h2.container).dispatchEvent(new MouseEvent('mouseenter'))
    await h2.rerender()
    expect(h2.container.querySelector('.fit-input__clear')).toBeNull()
    h2.unmount()
    const h3 = mountVapor(FitInput, { props: { modelValue: '', clearable: true } })
    root(h3.container).dispatchEvent(new MouseEvent('mouseenter'))
    await h3.rerender()
    expect(h3.container.querySelector('.fit-input__clear')).toBeNull()
    h3.unmount()
  })

  it('showPassword：切换明文/密文并更新 aria-label', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: 'secret', showPassword: true } })
    expect(input(h.container).type).toBe('password')
    const btn = h.container.querySelector('.fit-input__password')
    expect(btn).not.toBeNull()
    expect(btn?.getAttribute('aria-label')).toBe('显示密码')
    ;(btn as HTMLButtonElement).click()
    await h.rerender()
    expect(input(h.container).type).toBe('text')
    expect(h.container.querySelector('.fit-input__password')?.getAttribute('aria-label')).toBe(
      '隐藏密码',
    )
    h.unmount()
  })

  it('showPassword：空值或禁用时不显示切换按钮', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', showPassword: true } })
    expect(h.container.querySelector('.fit-input__password')).toBeNull()
    h.unmount()
    const h2 = mountVapor(FitInput, {
      props: { modelValue: 'x', showPassword: true, disabled: true },
    })
    expect(h2.container.querySelector('.fit-input__password')).toBeNull()
    h2.unmount()
  })

  it('showWordLimit：字数统计（旧格式 "5 / 10"）', () => {
    const h = mountVapor(FitInput, {
      props: { modelValue: 'hello', maxlength: 10, showWordLimit: true },
    })
    expect(h.container.querySelector('.fit-input__count')?.textContent).toBe('5 / 10')
    h.unmount()
  })

  it('showWordLimit：无 maxlength / 非 text / 禁用时不显示', () => {
    const h = mountVapor(FitInput, { props: { modelValue: 'abc', showWordLimit: true } })
    expect(h.container.querySelector('.fit-input__count')).toBeNull()
    h.unmount()
    const h2 = mountVapor(FitInput, {
      props: { modelValue: 'abc', maxlength: 10, showWordLimit: true, type: 'password' },
    })
    expect(h2.container.querySelector('.fit-input__count')).toBeNull()
    h2.unmount()
    const h3 = mountVapor(FitInput, {
      props: { modelValue: 'abc', maxlength: 10, showWordLimit: true, disabled: true },
    })
    expect(h3.container.querySelector('.fit-input__count')).toBeNull()
    h3.unmount()
  })

  it('prefix/suffix/prepend/append 插槽与修饰类', () => {
    const h = mountVapor(FitInput, {
      props: { modelValue: '' },
      slots: { prefix: 'P', suffix: 'S', prepend: '前', append: '后' },
    })
    const r = root(h.container)
    expect(r.classList.contains('fit-input--prefix')).toBe(true)
    expect(r.classList.contains('fit-input--suffix')).toBe(true)
    expect(r.classList.contains('fit-input--prepend')).toBe(true)
    expect(r.classList.contains('fit-input--append')).toBe(true)
    expect(h.container.querySelector('.fit-input__prefix')?.textContent).toBe('P')
    expect(h.container.querySelector('.fit-input__suffix')?.textContent).toBe('S')
    expect(h.container.querySelector('.fit-input__prepend')?.textContent).toBe('前')
    expect(h.container.querySelector('.fit-input__append')?.textContent).toBe('后')
    h.unmount()
  })

  it('prefixIcon/suffixIcon：图标数据回退渲染 FitIcon，插槽优先', () => {
    const h = mountVapor(FitInput, {
      props: { modelValue: '', prefixIcon: searchIcon, suffixIcon: searchIcon },
    })
    expect(h.container.querySelectorAll('.fit-input__prefix svg.fit-icon').length).toBe(1)
    expect(h.container.querySelectorAll('.fit-input__suffix svg.fit-icon').length).toBe(1)
    h.unmount()
    const h2 = mountVapor(FitInput, {
      props: { modelValue: '', prefixIcon: searchIcon },
      slots: { prefix: '文本' },
    })
    expect(h2.container.querySelector('.fit-input__prefix svg')).toBeNull()
    expect(h2.container.querySelector('.fit-input__prefix')?.textContent).toBe('文本')
    h2.unmount()
  })

  it('focus/blur 事件透传 FocusEvent', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    const el = input(h.container)
    el.dispatchEvent(new FocusEvent('focus'))
    el.dispatchEvent(new FocusEvent('blur'))
    expect(h.emitted().focus?.length).toBe(1)
    expect(h.emitted().focus?.[0]?.[0]).toBeInstanceOf(FocusEvent)
    expect(h.emitted().blur?.length).toBe(1)
    h.unmount()
  })

  it('change 事件：原生 change 发出值', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    const el = input(h.container)
    el.value = 'done'
    el.dispatchEvent(new Event('change', { bubbles: true }))
    expect(h.emitted().change).toEqual([['done']])
    h.unmount()
  })

  it('keydown 事件透传', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    input(h.container).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(h.emitted().keydown?.length).toBe(1)
    const event = h.emitted().keydown?.[0]?.[0] as KeyboardEvent
    expect(event.key).toBe('Enter')
    h.unmount()
  })

  it('aria-required 与稳定 id：缺省 fit-input-N 唯一，显式 id 优先', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', required: true } })
    const el = input(h.container)
    expect(el.getAttribute('aria-required')).toBe('true')
    expect(el.id).toMatch(/^fit-input-\d+$/)
    const firstId = el.id
    const h2 = mountVapor(FitInput, { props: { modelValue: '' } })
    expect(input(h2.container).id).toMatch(/^fit-input-\d+$/)
    expect(input(h2.container).id).not.toBe(firstId)
    h.unmount()
    h2.unmount()
    const h3 = mountVapor(FitInput, { props: { modelValue: '', id: 'my-input' } })
    expect(input(h3.container).id).toBe('my-input')
    h3.unmount()
  })

  it('id prop 响应式更新（O-2）：显式 id 变更同步原生 input，撤回落回生成 id', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', id: 'first-id' } })
    expect(input(h.container).id).toBe('first-id')
    await h.setProps({ id: 'second-id' })
    expect(input(h.container).id).toBe('second-id')
    await h.setProps({ id: undefined })
    expect(input(h.container).id).toMatch(/^fit-input-\d+$/)
    h.unmount()
  })

  it('label 属性落到原生 aria-label', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', label: '用户名' } })
    expect(input(h.container).getAttribute('aria-label')).toBe('用户名')
    h.unmount()
  })

  it('describedBy 属性输出 aria-describedby', () => {
    const h = mountVapor(FitInput, { props: { modelValue: '', describedBy: 'hint-1' } })
    expect(input(h.container).getAttribute('aria-describedby')).toBe('hint-1')
    h.unmount()
  })

  it('maxlength/minlength/name/placeholder/tabindex/autofocus/inputStyle 落原生 input', () => {
    const h = mountVapor(FitInput, {
      props: {
        modelValue: '',
        maxlength: 10,
        minlength: 2,
        name: 'user',
        placeholder: '请输入',
        tabindex: 3,
        autofocus: true,
        inputStyle: { textAlign: 'right' },
      },
    })
    const el = input(h.container)
    expect(el.getAttribute('maxlength')).toBe('10')
    expect(el.getAttribute('minlength')).toBe('2')
    expect(el.name).toBe('user')
    expect(el.placeholder).toBe('请输入')
    expect(el.getAttribute('tabindex')).toBe('3')
    expect(el.autofocus).toBe(true)
    expect(el.style.textAlign).toBe('right')
    h.unmount()
  })

  it('formatter/parser：展示格式化 + 输入解析 + 回流重写', async () => {
    const h = mountVapor(FitInput, {
      props: {
        modelValue: '100',
        formatter: (v: string) => `¥${v}`,
        parser: (v: string) => v.replace('¥', ''),
      },
    })
    expect(input(h.container).value).toBe('¥100')
    type(input(h.container), '¥200')
    expect(h.emitted()['update:modelValue']).toEqual([['200']])
    await h.setProps({ modelValue: '200' })
    await h.rerender()
    expect(input(h.container).value).toBe('¥200')
    h.unmount()
  })

  it('IME：composition 期间不更新 model，compositionend 一次性提交', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    const el = input(h.container)
    el.dispatchEvent(new CompositionEvent('compositionstart'))
    el.value = 'pin'
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.value = '拼音'
    el.dispatchEvent(new Event('input', { bubbles: true }))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    el.dispatchEvent(new CompositionEvent('compositionend'))
    expect(h.emitted()['update:modelValue']).toEqual([['拼音']])
    expect(h.emitted().input).toEqual([['拼音']])
    h.unmount()
  })

  it('wrapper 点击聚焦输入框；禁用时不聚焦', async () => {
    const h = mountVapor(FitInput, { props: { modelValue: '' } })
    const wrapper = h.container.querySelector('.fit-input__wrapper') as HTMLElement
    wrapper.click()
    expect(document.activeElement).toBe(input(h.container))
    h.unmount()
    const h2 = mountVapor(FitInput, { props: { modelValue: '', disabled: true } })
    ;(h2.container.querySelector('.fit-input__wrapper') as HTMLElement).click()
    expect(document.activeElement).not.toBe(input(h2.container))
    h2.unmount()
  })

  it('FormItem 上下文：size/status/disabled 继承 + describedBy 合并 + 校验回报', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitInput, {
      props: { modelValue: '', describedBy: 'hint-1' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const r = root(h.container)
    expect(r.classList.contains('fit-input--lg')).toBe(true)
    expect(r.classList.contains('is-error')).toBe(true)
    const el = input(h.container)
    expect(el.getAttribute('aria-invalid')).toBe('true')
    expect(el.getAttribute('aria-describedby')).toBe('hint-1 err-1')
    type(el, 'a')
    expect(ctx.validate).toHaveBeenCalledWith('change')
    el.dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    // 显式 props 优先于上下文
    await h.setProps({ size: 'sm', status: 'success' })
    expect(r.classList.contains('fit-input--sm')).toBe(true)
    expect(r.classList.contains('is-success')).toBe(true)
    h.unmount()
    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitInput, {
      props: { modelValue: '' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(input(h2.container).disabled).toBe(true)
    h2.unmount()
  })

  it('validateEvent=false：不回报 FormItem 校验', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitInput, {
      props: { modelValue: '', validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    type(input(h.container), 'a')
    input(h.container).dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).not.toHaveBeenCalled()
    h.unmount()
  })

  it('ConfigProvider 上下文：size 回退 sm', () => {
    const h = mountVapor(FitInput, {
      props: { modelValue: '' },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm') } },
    })
    expect(root(h.container).classList.contains('fit-input--sm')).toBe(true)
    h.unmount()
  })

  it('expose：focus/blur/select/clear', async () => {
    const h = mountVapor(ExposeHost)
    const el = input(h.container)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(el)
    ;(h.container.querySelector('.select-trigger') as HTMLButtonElement).click()
    expect(el.selectionStart).toBe(0)
    expect(el.selectionEnd).toBe(el.value.length)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(el)
    ;(h.container.querySelector('.clear-trigger') as HTMLButtonElement).click()
    await h.rerender()
    expect(h.container.querySelector('.host-value')?.textContent).toBe('')
    h.unmount()
  })

  it('expose clear：禁用/只读时忽略（与 DatePicker/TimePicker locked 防护一致）', async () => {
    const disabled = mountVapor(ExposeHost, { props: { disabled: true } })
    ;(disabled.container.querySelector('.clear-trigger') as HTMLButtonElement).click()
    await disabled.rerender()
    expect(disabled.container.querySelector('.host-value')?.textContent).toBe('abc')
    expect(disabled.emitted().clear).toBeUndefined()
    disabled.unmount()
    const readonly = mountVapor(ExposeHost, { props: { readonly: true } })
    ;(readonly.container.querySelector('.clear-trigger') as HTMLButtonElement).click()
    await readonly.rerender()
    expect(readonly.container.querySelector('.host-value')?.textContent).toBe('abc')
    expect(readonly.emitted().clear).toBeUndefined()
    readonly.unmount()
  })
})
