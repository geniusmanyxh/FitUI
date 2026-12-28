import { computed, reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_CONTEXT_KEY, type FitFormContext, type FitFormField } from '../context'
import type { FitFormRule } from '../types'
import FitFormItem from '../form-item.vue'
import ItemHost from './item-host.vue'
import SlotHost from './slot-host.vue'

function formContext(
  model: Record<string, unknown> = {},
  overrides: Partial<FitFormContext> = {},
): FitFormContext {
  return {
    model: computed(() => model),
    rules: computed(() => undefined),
    labelPosition: computed(() => 'right' as const),
    labelWidth: computed(() => undefined),
    labelSuffix: computed(() => undefined),
    inline: computed(() => false),
    disabled: computed(() => false),
    readonly: computed(() => false),
    size: computed(() => undefined),
    hideRequiredAsterisk: computed(() => false),
    showMessage: computed(() => true),
    addField: vi.fn(),
    removeField: vi.fn(),
    ...overrides,
  }
}

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

describe('FitFormItem 渲染', () => {
  it('默认渲染：fit-form-item + 标签文本，未显式 for 时不渲染 for', () => {
    const h = mountVapor(FitFormItem, { props: { label: '用户名', prop: 'username' } })
    const item = h.container.querySelector('.fit-form-item')
    expect(item).not.toBeNull()
    const label = h.container.querySelector('.fit-form-item__label')
    expect(label?.textContent).toBe('用户名')
    expect(label?.getAttribute('for')).toBeNull()
    h.unmount()
  })

  it('显式 for 关联控件 id', () => {
    const h = mountVapor(FitFormItem, { props: { label: '用户名', for: 'target-id' } })
    expect(h.container.querySelector('.fit-form-item__label')?.getAttribute('for')).toBe(
      'target-id',
    )
    h.unmount()
  })

  it('required 星号：is-required + aria-hidden；hideRequiredAsterisk 仅隐藏星号', () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '用户名', required: true },
      provide: { [FORM_CONTEXT_KEY]: formContext() },
    })
    const item = h.container.querySelector('.fit-form-item')
    expect(item?.classList.contains('is-required')).toBe(true)
    const asterisk = h.container.querySelector('.fit-form-item__asterisk')
    expect(asterisk?.textContent).toBe('*')
    expect(asterisk?.getAttribute('aria-hidden')).toBe('true')
    h.unmount()
    const h2 = mountVapor(FitFormItem, {
      props: { label: '用户名', required: true },
      provide: {
        [FORM_CONTEXT_KEY]: formContext({}, { hideRequiredAsterisk: computed(() => true) }),
      },
    })
    expect(h2.container.querySelector('.fit-form-item__asterisk')).toBeNull()
    expect(h2.container.querySelector('.fit-form-item')?.classList.contains('is-required')).toBe(
      true,
    )
    h2.unmount()
  })

  it('required 由规则推导（项级与 Form rules[prop]）', () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '用户名', prop: 'username', rules: [{ required: true }] },
      provide: { [FORM_CONTEXT_KEY]: formContext() },
    })
    expect(h.container.querySelector('.fit-form-item')?.classList.contains('is-required')).toBe(
      true,
    )
    h.unmount()
    const h2 = mountVapor(FitFormItem, {
      props: { label: '用户名', prop: 'username' },
      provide: {
        [FORM_CONTEXT_KEY]: formContext(
          {},
          { rules: computed(() => ({ username: [{ required: true }] })) },
        ),
      },
    })
    expect(h2.container.querySelector('.fit-form-item')?.classList.contains('is-required')).toBe(
      true,
    )
    h2.unmount()
  })

  it('error 属性：is-error + role=alert 文案，响应式更新与清除', async () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '用户名', prop: 'username', error: '用户名必填' },
      provide: { [FORM_CONTEXT_KEY]: formContext({ username: '' }) },
    })
    expect(h.container.querySelector('.fit-form-item')?.classList.contains('is-error')).toBe(true)
    const errorEl = h.container.querySelector('.fit-form-item__error')
    expect(errorEl?.textContent).toBe('用户名必填')
    expect(errorEl?.getAttribute('role')).toBe('alert')
    expect(errorEl?.id).toBeTruthy()
    await h.setProps({ error: '另一个错误' })
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('另一个错误')
    await h.setProps({ error: undefined })
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('labelWidth：项级优先于 Form；labelSuffix 同理', () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '用户名', labelWidth: '120px', labelSuffix: ':' },
      provide: {
        [FORM_CONTEXT_KEY]: formContext(
          {},
          {
            labelWidth: computed(() => '100px'),
            labelSuffix: computed(() => '：'),
          },
        ),
      },
    })
    const label = h.container.querySelector('.fit-form-item__label') as HTMLElement
    expect(label.style.width).toBe('120px')
    expect(h.container.querySelector('.fit-form-item__suffix')?.textContent).toBe(':')
    h.unmount()
    const h2 = mountVapor(FitFormItem, {
      props: { label: '用户名' },
      provide: {
        [FORM_CONTEXT_KEY]: formContext(
          {},
          {
            labelWidth: computed(() => '100px'),
            labelSuffix: computed(() => '：'),
          },
        ),
      },
    })
    expect((h2.container.querySelector('.fit-form-item__label') as HTMLElement).style.width).toBe(
      '100px',
    )
    expect(h2.container.querySelector('.fit-form-item__suffix')?.textContent).toBe('：')
    h2.unmount()
  })

  it('size 状态类：项级 sm/lg 与 Form 上下文回退', async () => {
    const h = mountVapor(FitFormItem, { props: { size: 'sm' } })
    expect(
      h.container.querySelector('.fit-form-item')?.classList.contains('fit-form-item--sm'),
    ).toBe(true)
    await h.setProps({ size: 'lg' })
    expect(
      h.container.querySelector('.fit-form-item')?.classList.contains('fit-form-item--lg'),
    ).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitFormItem, {
      props: {},
      provide: { [FORM_CONTEXT_KEY]: formContext({}, { size: computed(() => 'sm' as const) }) },
    })
    expect(
      h2.container.querySelector('.fit-form-item')?.classList.contains('fit-form-item--sm'),
    ).toBe(true)
    h2.unmount()
  })

  it('showMessage=false（项级或 Form 级）隐藏错误提示', () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '用户名', error: '错误', showMessage: false },
    })
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
    const h2 = mountVapor(FitFormItem, {
      props: { label: '用户名', error: '错误' },
      provide: { [FORM_CONTEXT_KEY]: formContext({}, { showMessage: computed(() => false) }) },
    })
    expect(h2.container.querySelector('.fit-form-item__error')).toBeNull()
    h2.unmount()
  })

  it('label 插槽覆盖属性；error 插槽接收作用域 message', () => {
    const h = mountVapor(SlotHost)
    expect(h.container.querySelector('.fit-form-item__label')?.textContent).toContain('自定义标签')
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('错误：外部错误')
    h.unmount()
  })
})

describe('FitFormItem 方法（defineExpose）', () => {
  it('validate：项级规则失败显示错误，修正后通过', async () => {
    const model = reactive({ username: '' })
    const h = mountVapor(ItemHost, {
      props: {
        label: '用户名',
        prop: 'username',
        rules: [{ required: true, message: '必填' }] as FitFormRule[],
      },
      provide: { [FORM_CONTEXT_KEY]: formContext(model) },
    })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.item-result')?.textContent).toBe('false'),
    )
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('必填')
    model.username = '张三'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.item-result')?.textContent).toBe('true'),
    )
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('clearValidate：清除外部 error 展示', async () => {
    const h = mountVapor(ItemHost, {
      props: { label: '用户名', prop: 'username', error: '错误' },
      provide: { [FORM_CONTEXT_KEY]: formContext({ username: '' }) },
    })
    expect(h.container.querySelector('.fit-form-item__error')).not.toBeNull()
    click(h.container, '.clear-trigger')
    await h.rerender()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('resetField：恢复注册时快照并清错误（破坏性变更：不再删除 model 键）', async () => {
    const model = reactive({ username: 'John' })
    const h = mountVapor(ItemHost, {
      props: {
        label: '用户名',
        prop: 'username',
        rules: [{ required: true, message: '必填' }] as FitFormRule[],
      },
      provide: { [FORM_CONTEXT_KEY]: formContext(model) },
    })
    model.username = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-form-item__error')).not.toBeNull(),
    )
    model.username = 'Changed'
    click(h.container, '.reset-trigger')
    await h.rerender()
    expect(model.username).toBe('John')
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('trigger 过滤校验通过不清除其他 trigger 的错误（O-1）', async () => {
    const model = reactive({ username: '' })
    const ctx = formContext(model)
    const h = mountVapor(ItemHost, {
      props: {
        label: '用户名',
        prop: 'username',
        rules: [
          { required: true, message: 'blur 必填', trigger: 'blur' },
          { min: 3, message: 'change 太短', trigger: 'change' },
        ] as FitFormRule[],
      },
      provide: { [FORM_CONTEXT_KEY]: ctx },
    })
    const field = (ctx.addField as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as FitFormField
    expect(await field.validate('blur')).toBe(false)
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('blur 必填')
    model.username = 'abcd'
    // change 规则通过，但 blur 来源错误必须保留
    expect(await field.validate('change')).toBe(true)
    await h.rerender()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('blur 必填')
    // blur 自身校验通过才清除
    expect(await field.validate('blur')).toBe(true)
    await h.rerender()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('外部 error prop 不被 trigger 过滤校验清除，全量校验清除（O-1）', async () => {
    const model = reactive({ username: 'abcd' })
    const ctx = formContext(model)
    const h = mountVapor(ItemHost, {
      props: {
        label: '用户名',
        prop: 'username',
        error: '外部错误',
        rules: [{ required: true, message: '必填', trigger: 'change' }] as FitFormRule[],
      },
      provide: { [FORM_CONTEXT_KEY]: ctx },
    })
    const field = (ctx.addField as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as FitFormField
    expect(await field.validate('change')).toBe(true)
    await h.rerender()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('外部错误')
    expect(await field.validate()).toBe(true)
    await h.rerender()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    h.unmount()
  })

  it('注册/注销：addField 携带字段能力，卸载时 removeField', () => {
    const ctx = formContext({ username: '' })
    const h = mountVapor(ItemHost, {
      props: { label: '用户名', prop: 'username' },
      provide: { [FORM_CONTEXT_KEY]: ctx },
    })
    expect(ctx.addField).toHaveBeenCalledTimes(1)
    const field = (ctx.addField as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as FitFormField
    expect(field.prop).toBe('username')
    expect(field.validate).toBeTypeOf('function')
    expect(field.resetField).toBeTypeOf('function')
    expect(field.clearValidate).toBeTypeOf('function')
    expect(field.getMessage()).toBe('')
    h.unmount()
    expect(ctx.removeField).toHaveBeenCalledWith(field)
  })
})
