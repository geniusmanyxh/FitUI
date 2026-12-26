import { computed, createComponent, reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitCheckbox from '../../checkbox/checkbox.vue'
import type { FitFormRule } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'
import FormHost from './form-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

describe('FitForm 渲染与状态类', () => {
  it('默认渲染：form 元素 + novalidate + right 标签位', () => {
    const h = mountVapor(FitForm, { props: { model: {} } })
    const form = h.container.querySelector('form')
    expect(form).not.toBeNull()
    expect(form?.classList.contains('fit-form')).toBe(true)
    expect(form?.classList.contains('fit-form--right')).toBe(true)
    expect(form?.hasAttribute('novalidate')).toBe(true)
    h.unmount()
  })

  it('labelPosition：left/top 状态类', async () => {
    const h = mountVapor(FitForm, { props: { model: {}, labelPosition: 'left' } })
    expect(h.container.querySelector('form')?.classList.contains('fit-form--left')).toBe(true)
    await h.setProps({ labelPosition: 'top' })
    expect(h.container.querySelector('form')?.classList.contains('fit-form--top')).toBe(true)
    h.unmount()
  })

  it('inline/disabled 状态类', async () => {
    const h = mountVapor(FitForm, { props: { model: {}, inline: true, disabled: true } })
    const form = h.container.querySelector('form')
    expect(form?.classList.contains('is-inline')).toBe(true)
    expect(form?.classList.contains('is-disabled')).toBe(true)
    h.unmount()
  })

  it('size 状态类（sm/lg）与 ConfigProvider 继承、显式优先', async () => {
    const h = mountVapor(FitForm, { props: { model: {}, size: 'sm' } })
    expect(h.container.querySelector('form')?.classList.contains('fit-form--sm')).toBe(true)
    await h.setProps({ size: 'lg' })
    expect(h.container.querySelector('form')?.classList.contains('fit-form--lg')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitForm, {
      props: { model: {} },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm' as const) } },
    })
    expect(h2.container.querySelector('form')?.classList.contains('fit-form--sm')).toBe(true)
    h2.unmount()
  })

  it('原生 submit 被拦截（novalidate + prevent，交由组件校验）', () => {
    const h = mountVapor(FitForm, { props: { model: {} } })
    const form = h.container.querySelector('form') as HTMLFormElement
    const event = new Event('submit', { bubbles: true, cancelable: true })
    form.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    h.unmount()
  })
})

describe('FitForm 方法（defineExpose）', () => {
  it('validate：失败返回 false 并发出 validate 事件（含 invalidFields）', async () => {
    const model = reactive({ name: '', age: 15, email: '' })
    const rules: Record<string, FitFormRule[]> = {
      name: [{ required: true, message: '请输入姓名' }],
      age: [{ type: 'number', min: 18, message: '年龄至少 18' }],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('false'),
    )
    expect(errors(h.container)).toEqual(['请输入姓名', '年龄至少 18'])
    expect(h.emitted().validate).toEqual([[false, { name: '请输入姓名', age: '年龄至少 18' }]])
    h.unmount()
  })

  it('validate：修正数据后通过，错误提示清除', async () => {
    const model = reactive({ name: '', age: 15, email: '' })
    const rules: Record<string, FitFormRule[]> = {
      name: [{ required: true, message: '请输入姓名' }],
      age: [{ type: 'number', min: 18, message: '年龄至少 18' }],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container).length).toBe(2))
    model.name = '张三'
    model.age = 20
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('true'),
    )
    expect(errors(h.container)).toEqual([])
    expect(h.emitted().validate?.[1]).toEqual([true, {}])
    h.unmount()
  })

  it('resetFields：恢复注册时快照并清除错误（破坏性变更：不再删除 model 键）', async () => {
    const model = reactive({ name: 'John', age: 25, email: 'j@example.com' })
    const rules: Record<string, FitFormRule[]> = { name: [{ required: true, message: '必填' }] }
    const h = mountVapor(FormHost, { props: { model, rules } })
    model.name = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必填']))
    model.name = 'Changed'
    model.age = 99
    click(h.container, '.reset-trigger')
    await h.rerender()
    expect(model.name).toBe('John')
    expect(model.age).toBe(25)
    expect(model.email).toBe('j@example.com')
    expect(errors(h.container)).toEqual([])
    h.unmount()
  })

  it('clearValidate：仅清错误不改数据', async () => {
    const model = reactive({ name: '', age: 0, email: '' })
    const rules: Record<string, FitFormRule[]> = { name: [{ required: true, message: '必填' }] }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必填']))
    click(h.container, '.clear-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual([])
    expect(model.name).toBe('')
    h.unmount()
  })

  it('validateField：单字段与数组', async () => {
    const model = reactive({ name: '', age: 15, email: '' })
    const rules: Record<string, FitFormRule[]> = {
      name: [{ required: true, message: '请输入姓名' }],
      age: [{ type: 'number', min: 18, message: '年龄至少 18' }],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-name-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('false'),
    )
    expect(errors(h.container)).toEqual(['请输入姓名'])
    click(h.container, '.validate-many-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['请输入姓名', '年龄至少 18']))
    h.unmount()
  })

  it('字段卸载即注销：validate 不再覆盖已移除字段', async () => {
    const model = reactive({ name: '', age: 0, email: '' })
    const rules: Record<string, FitFormRule[]> = {
      email: [{ required: true, message: '邮箱必填' }],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([false, { email: '邮箱必填' }]),
    )
    await h.setProps({ showEmail: false })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.emitted().validate?.[1]).toEqual([true, {}]))
    h.unmount()
  })
})

describe('FitForm 异步校验防过期', () => {
  it('慢速旧值校验结果不得覆盖最新输入的校验状态', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    const gates: Record<string, () => void> = {}
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: (_rule, value) =>
            new Promise<void>((resolve, reject) => {
              gates[String(value)] = () => {
                if (value === 'old') reject(new Error('旧值错误'))
                else resolve()
              }
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    // 第一次：旧值慢校验悬挂
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.old).toBeTypeOf('function'))
    // 输入新值并再次校验，新校验先完成
    model.email = 'new'
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.new).toBeTypeOf('function'))
    gates.new?.()
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('true'),
    )
    expect(errors(h.container)).toEqual([])
    // 旧校验此刻才失败返回：不得把过期错误写回
    gates.old?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual([])
    expect(h.container.querySelector('.fit-form-item.is-error')).toBeNull()
    h.unmount()
  })
})

describe('FitForm 规则触发时机', () => {
  it('trigger=blur 的规则在 change 校验时跳过，全量校验仍执行', async () => {
    const model = reactive({ name: '', age: 0, email: '' })
    const rules: Record<string, FitFormRule[]> = {
      name: [{ required: true, message: '必填', trigger: 'blur' }],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.item-change-trigger')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.item-result')?.textContent).toBe('true'),
    )
    expect(errors(h.container)).toEqual([])
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必填']))
    // trigger 数组包含 change 时执行
    await h.setProps({
      rules: { name: [{ required: true, message: '必填', trigger: ['change', 'blur'] }] },
    })
    click(h.container, '.item-clear-trigger')
    click(h.container, '.item-change-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必填']))
    h.unmount()
  })
})

describe('FitForm 与控件上下文集成', () => {
  it('size/disabled 传导到控件；控件 change 触发校验并接线 aria', async () => {
    const model = reactive({ agree: false })
    const rules: Record<string, FitFormRule[]> = {
      agree: [{ validator: (_r, v) => v === true, message: '必须同意' }],
    }
    const h = mountVapor(FitForm, {
      props: { model, rules, disabled: true, size: 'sm' },
      slots: {
        default: () =>
          createComponent(
            FitFormItem,
            { label: () => '协议', prop: () => 'agree' },
            {
              default: () =>
                createComponent(
                  FitCheckbox,
                  {
                    modelValue: () => model.agree,
                    'onUpdate:modelValue': (v: unknown) => {
                      model.agree = v as boolean
                    },
                  },
                  null,
                  true,
                ),
            },
            true,
          ),
      },
    })
    const input = h.container.querySelector('input[type="checkbox"]') as HTMLInputElement
    const label = h.container.querySelector('label.fit-checkbox') as HTMLLabelElement
    expect(input.disabled).toBe(true)
    expect(label.classList.contains('fit-checkbox--sm')).toBe(true)
    await h.setProps({ disabled: false })
    label.click()
    await vi.waitFor(() => expect(model.agree).toBe(true))
    expect(errors(h.container)).toEqual([])
    label.click()
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必须同意']))
    const errorEl = h.container.querySelector('.fit-form-item__error') as HTMLElement
    expect(errorEl.getAttribute('role')).toBe('alert')
    expect(input.getAttribute('aria-describedby')).toBe(errorEl.id)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    h.unmount()
  })
})
