import { computed, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import FitTextarea from '../textarea.vue'
import ExposeHost from './expose-host.vue'

function inner(container: HTMLElement): HTMLTextAreaElement {
  const el = container.querySelector('textarea.fit-textarea__inner')
  expect(el).not.toBeNull()
  return el as HTMLTextAreaElement
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-textarea')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function type(el: HTMLTextAreaElement, value: string) {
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

describe('FitTextarea', () => {
  it('默认渲染：md 尺寸 + rows=2', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '' } })
    expect(root(h.container).classList.contains('fit-textarea--md')).toBe(true)
    expect(inner(h.container).rows).toBe(2)
    expect(inner(h.container).id).toMatch(/^fit-textarea-\d+$/)
    h.unmount()
  })

  it('v-model：输入发出 update:modelValue，回流后展示同步', async () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '' } })
    type(inner(h.container), '多行文本')
    expect(h.emitted()['update:modelValue']).toEqual([['多行文本']])
    await h.setProps({ modelValue: '多行文本' })
    expect(inner(h.container).value).toBe('多行文本')
    h.unmount()
  })

  it('change 事件：原生 change 发出值', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '' } })
    const el = inner(h.container)
    el.value = 'done'
    el.dispatchEvent(new Event('change', { bubbles: true }))
    expect(h.emitted().change).toEqual([['done']])
    h.unmount()
  })

  it('size：sm/lg 修饰类', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', size: 'sm' } })
    expect(root(h.container).classList.contains('fit-textarea--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitTextarea, { props: { modelValue: '', size: 'lg' } })
    expect(root(h2.container).classList.contains('fit-textarea--lg')).toBe(true)
    h2.unmount()
  })

  it('disabled：is-disabled + 原生 disabled + aria-disabled', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(inner(h.container).disabled).toBe(true)
    expect(inner(h.container).getAttribute('aria-disabled')).toBe('true')
    h.unmount()
  })

  it('readonly：is-readonly + 原生 readonly + aria-readonly', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: 'abc', readonly: true } })
    expect(root(h.container).classList.contains('is-readonly')).toBe(true)
    expect(inner(h.container).readOnly).toBe(true)
    expect(inner(h.container).getAttribute('aria-readonly')).toBe('true')
    h.unmount()
  })

  it('maxlength + showWordLimit：计数（旧格式 "4/100"）+ describedBy 关联', () => {
    const h = mountVapor(FitTextarea, {
      props: { modelValue: 'abcd', maxlength: 100, showWordLimit: true },
    })
    const count = h.container.querySelector('.fit-textarea__count')
    expect(count?.textContent).toBe('4/100')
    expect(count?.id).toBe(`${inner(h.container).id}-count`)
    expect(inner(h.container).getAttribute('aria-describedby')).toBe(count?.id)
    h.unmount()
  })

  it('id 属性响应式更新（与 Input 显式 id 优先 O-2 行为一致）', async () => {
    const h = mountVapor(FitTextarea, { props: { id: 'ta-a' } })
    expect(inner(h.container).id).toBe('ta-a')
    await h.setProps({ id: 'ta-b' })
    await nextTick()
    expect(inner(h.container).id).toBe('ta-b')
    h.unmount()
  })

  it('maxlength/minlength 绑定原生 textarea（与旧版硬限制语义一致）', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', maxlength: 10, minlength: 2 } })
    const el = inner(h.container)
    expect(el.getAttribute('maxlength')).toBe('10')
    expect(el.getAttribute('minlength')).toBe('2')
    expect(el.maxLength).toBe(10)
    expect(el.minLength).toBe(2)
    h.unmount()
    const h2 = mountVapor(FitTextarea, { props: { modelValue: '' } })
    expect(inner(h2.container).getAttribute('maxlength')).toBeNull()
    expect(inner(h2.container).getAttribute('minlength')).toBeNull()
    h2.unmount()
  })

  it('超长/不足：is-invalid + aria-invalid', async () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: 'abcdef', maxlength: 5 } })
    expect(root(h.container).classList.contains('is-invalid')).toBe(true)
    expect(inner(h.container).getAttribute('aria-invalid')).toBe('true')
    await h.setProps({ maxlength: 10, minlength: 8 })
    expect(root(h.container).classList.contains('is-invalid')).toBe(true)
    await h.setProps({ minlength: 2 })
    expect(root(h.container).classList.contains('is-invalid')).toBe(false)
    expect(inner(h.container).getAttribute('aria-invalid')).toBeNull()
    h.unmount()
  })

  it('resize：行内 resize 样式', async () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', resize: 'vertical' } })
    expect(inner(h.container).style.resize).toBe('vertical')
    await h.setProps({ resize: 'both' })
    expect(inner(h.container).style.resize).toBe('both')
    h.unmount()
  })

  it('autosize=true：is-autosize + 挂载后按行高计算高度', async () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', autosize: true, rows: 3 } })
    await nextTick()
    await nextTick()
    expect(root(h.container).classList.contains('is-autosize')).toBe(true)
    // jsdom scrollHeight=0、lineHeight 解析失败回退 20 → rows*20
    expect(inner(h.container).style.height).toBe('60px')
    expect(inner(h.container).style.overflowY).toBe('hidden')
    h.unmount()
  })

  it('autosize：minRows/maxRows 高度截断 + 溢出滚动', async () => {
    const h = mountVapor(FitTextarea, {
      props: { modelValue: '', autosize: { minRows: 2, maxRows: 4 } },
    })
    await nextTick()
    await nextTick()
    const el = inner(h.container)
    expect(el.style.height).toBe('40px')
    // 模拟内容超高：scrollHeight=500 → maxRows*20=80 截断 + overflowY auto
    Object.defineProperty(el, 'scrollHeight', { value: 500, configurable: true })
    type(el, '很多行')
    await h.setProps({ modelValue: '很多行' })
    await nextTick()
    await nextTick()
    expect(el.style.height).toBe('80px')
    expect(el.style.overflowY).toBe('auto')
    h.unmount()
  })

  it('rows 属性透传', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', rows: 5 } })
    expect(inner(h.container).rows).toBe(5)
    h.unmount()
  })

  it('placeholder/name/form/autofocus 落原生 textarea', () => {
    const h = mountVapor(FitTextarea, {
      props: {
        modelValue: '',
        placeholder: '请输入',
        name: 'bio',
        form: 'form-1',
        autofocus: true,
      },
    })
    const el = inner(h.container)
    expect(el.placeholder).toBe('请输入')
    expect(el.name).toBe('bio')
    expect(el.getAttribute('form')).toBe('form-1')
    expect(el.autofocus).toBe(true)
    h.unmount()
  })

  it('focus/blur 事件透传 FocusEvent', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '' } })
    inner(h.container).dispatchEvent(new FocusEvent('focus'))
    inner(h.container).dispatchEvent(new FocusEvent('blur'))
    expect(h.emitted().focus?.length).toBe(1)
    expect(h.emitted().focus?.[0]?.[0]).toBeInstanceOf(FocusEvent)
    expect(h.emitted().blur?.length).toBe(1)
    h.unmount()
  })

  it('label → aria-label；稳定 id 显式优先且缺省唯一', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '', label: '简介' } })
    expect(inner(h.container).getAttribute('aria-label')).toBe('简介')
    h.unmount()
    const h2 = mountVapor(FitTextarea, { props: { modelValue: '', id: 'bio' } })
    expect(inner(h2.container).id).toBe('bio')
    h2.unmount()
    const h3 = mountVapor(FitTextarea, { props: { modelValue: '' } })
    const h4 = mountVapor(FitTextarea, { props: { modelValue: '' } })
    expect(inner(h3.container).id).not.toBe(inner(h4.container).id)
    h3.unmount()
    h4.unmount()
  })

  it('IME：composition 期间不更新 model，compositionend 一次性提交', () => {
    const h = mountVapor(FitTextarea, { props: { modelValue: '' } })
    const el = inner(h.container)
    el.dispatchEvent(new CompositionEvent('compositionstart'))
    el.value = 'pin'
    el.dispatchEvent(new Event('input', { bubbles: true }))
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    el.value = '拼音'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    expect(h.emitted()['update:modelValue']).toEqual([['拼音']])
    h.unmount()
  })

  it('FormItem 上下文：size/status/disabled 继承 + describedBy 合并 + 校验回报', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitTextarea, {
      props: { modelValue: '', describedBy: 'hint-1' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(root(h.container).classList.contains('fit-textarea--lg')).toBe(true)
    expect(root(h.container).classList.contains('is-error')).toBe(true)
    const el = inner(h.container)
    expect(el.getAttribute('aria-invalid')).toBe('true')
    expect(el.getAttribute('aria-describedby')).toBe('hint-1 err-1')
    type(el, 'a')
    expect(ctx.validate).toHaveBeenCalledWith('change')
    el.dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    await h.setProps({ size: 'sm' })
    expect(root(h.container).classList.contains('fit-textarea--sm')).toBe(true)
    h.unmount()
    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitTextarea, {
      props: { modelValue: '' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(inner(h2.container).disabled).toBe(true)
    h2.unmount()
  })

  it('validateEvent=false：不回报 FormItem 校验', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitTextarea, {
      props: { modelValue: '', validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    type(inner(h.container), 'a')
    inner(h.container).dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).not.toHaveBeenCalled()
    h.unmount()
  })

  it('ConfigProvider 上下文：size 回退 sm', () => {
    const h = mountVapor(FitTextarea, {
      props: { modelValue: '' },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm') } },
    })
    expect(root(h.container).classList.contains('fit-textarea--sm')).toBe(true)
    h.unmount()
  })

  it('describedBy 合并计数 id 与 FormItem 错误 id', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitTextarea, {
      props: {
        modelValue: 'ab',
        maxlength: 10,
        showWordLimit: true,
        describedBy: 'hint-1',
      },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const countId = h.container.querySelector('.fit-textarea__count')?.id
    expect(inner(h.container).getAttribute('aria-describedby')).toBe(`hint-1 ${countId} err-1`)
    h.unmount()
  })

  it('expose：focus/blur/select/resizeTextarea', async () => {
    const h = mountVapor(ExposeHost)
    await nextTick()
    const el = inner(h.container)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(el)
    ;(h.container.querySelector('.select-trigger') as HTMLButtonElement).click()
    expect(el.selectionStart).toBe(0)
    expect(el.selectionEnd).toBe(el.value.length)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(el)
    Object.defineProperty(el, 'scrollHeight', { value: 200, configurable: true })
    ;(h.container.querySelector('.resize-trigger') as HTMLButtonElement).click()
    expect(el.style.height).toBe('200px')
    h.unmount()
  })
})
