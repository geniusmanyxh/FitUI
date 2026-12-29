// E02 优先补测：Form 异步校验竞态与表单上下文分支。
// 覆盖旧慢校验通过/失败、reset/clear/卸载使在途校验失效、多字段乱序完成、
// clearValidate/validateField 参数形态、无 prop 字段与上下文派生值读取。
import { computed, reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_CONTEXT_KEY, type FitFormContext } from '../context'
import type { FitFormRule } from '../types'
import FitFormItem from '../form-item.vue'
import FormCloneHost from './form-clone-host.vue'
import FormExtraHost from './form-extra-host.vue'
import FormHost from './form-host.vue'
import ItemHost from './item-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

describe('FitForm 异步校验竞态（补充）', () => {
  it('旧慢校验通过不得清除新校验失败的错误', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    const gates: Record<string, () => void> = {}
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: (_rule, value) =>
            new Promise<void>((resolve, reject) => {
              gates[String(value)] = () => {
                if (value === 'old') resolve()
                else reject(new Error('新值错误'))
              }
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.old).toBeTypeOf('function'))
    model.email = 'new'
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.new).toBeTypeOf('function'))
    gates.new?.()
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['新值错误']))
    // 旧校验此刻才成功返回：不得清除新错误
    gates.old?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual(['新值错误'])
    expect(h.container.querySelector('.fit-form-item.is-error')).not.toBeNull()
    h.unmount()
  })

  it('resetField 使在途异步校验失效：旧结果不写回错误', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    let release: (() => void) | undefined
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: () =>
            new Promise<void>((_resolve, reject) => {
              release = () => reject(new Error('迟到的错误'))
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(release).toBeTypeOf('function'))
    click(h.container, '.reset-trigger')
    await h.rerender()
    release?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual([])
    expect(h.container.querySelector('.fit-form-item.is-error')).toBeNull()
    h.unmount()
  })

  it('clearValidate 使在途异步校验失效：旧失败结果不写回', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    let release: (() => void) | undefined
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: () =>
            new Promise<void>((_resolve, reject) => {
              release = () => reject(new Error('迟到的错误'))
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(release).toBeTypeOf('function'))
    click(h.container, '.clear-trigger')
    await h.rerender()
    release?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual([])
    h.unmount()
  })

  it('卸载时在途异步校验完成不抛错、不残留错误节点', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    let release: (() => void) | undefined
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: () =>
            new Promise<void>((_resolve, reject) => {
              release = () => reject(new Error('卸载后返回'))
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(release).toBeTypeOf('function'))
    h.unmount()
    expect(() => release?.()).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(document.querySelector('.fit-form-item__error')).toBeNull()
  })

  it('多字段异步校验乱序完成：invalidFields 与字段结果一致', async () => {
    const model = reactive({ name: 'a', age: 1, email: 'b' })
    const gates: Record<string, () => void> = {}
    const rules: Record<string, FitFormRule[]> = {
      name: [
        {
          validator: () =>
            new Promise<void>((_resolve, reject) => {
              gates.name = () => reject(new Error('姓名错误'))
            }),
        },
      ],
      age: [
        {
          validator: () =>
            new Promise<void>((resolve) => {
              gates.age = () => resolve()
            }),
        },
      ],
      email: [
        {
          validator: () =>
            new Promise<void>((_resolve, reject) => {
              gates.email = () => reject(new Error('邮箱错误'))
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(Object.keys(gates).sort()).toEqual(['age', 'email', 'name']))
    // 乱序完成：email → age → name
    gates.email?.()
    gates.age?.()
    gates.name?.()
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([false, { name: '姓名错误', email: '邮箱错误' }]),
    )
    expect(errors(h.container)).toEqual(['姓名错误', '邮箱错误'])
    h.unmount()
  })

  it('多规则顺序执行：首条失败后短路，后续规则不执行', async () => {
    const model = reactive({ name: '', age: 0, email: 'x' })
    const second = vi.fn(() => false)
    const rules: Record<string, FitFormRule[]> = {
      email: [
        { validator: () => Promise.reject(new Error('第一条失败')) },
        { validator: second, message: '第二条' },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['第一条失败']))
    expect(second).not.toHaveBeenCalled()
    h.unmount()
  })
})

describe('FitForm / FitFormItem 上下文与参数形态（补充）', () => {
  it('Form 上下文派生值可读；removeField 未知字段安全忽略', async () => {
    const h = mountVapor(FormExtraHost, {
      props: {
        model: { name: '', age: 0 },
        rules: { name: [{ required: true, message: '必填' }] },
      },
    })
    expect(h.container.querySelector('.ctx-values')?.textContent?.replace(/\s+/g, '')).toBe(
      'top|true|||false||false|true',
    )
    click(h.container, '.remove-unknown')
    await h.rerender()
    expect(h.container.querySelectorAll('.fit-form-item')).toHaveLength(3)
    h.unmount()
  })

  it('clearValidate 支持单字段与数组；validateField 未知字段返回 true', async () => {
    const model = reactive({ name: '', age: 0 })
    const rules: Record<string, FitFormRule[]> = {
      name: [{ required: true, message: '姓名必填' }],
      age: [{ type: 'number', min: 18, message: '年龄至少 18' }],
    }
    const h = mountVapor(FormExtraHost, { props: { model, rules } })
    click(h.container, '.validate-all')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['姓名必填', '年龄至少 18']))
    click(h.container, '.clear-name')
    await h.rerender()
    expect(errors(h.container)).toEqual(['年龄至少 18'])
    click(h.container, '.validate-all')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['姓名必填', '年龄至少 18']))
    click(h.container, '.clear-many')
    await h.rerender()
    expect(errors(h.container)).toEqual([])
    click(h.container, '.validate-unknown')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    click(h.container, '.validate-many')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    expect(errors(h.container)).toEqual(['姓名必填', '年龄至少 18'])
    h.unmount()
  })

  it('无 prop 的 FormItem：validate 直接通过、resetField 不改 model、不注册到 Form', async () => {
    const model = reactive({ name: 'keep' })
    const h = mountVapor(FormExtraHost, { props: { model } })
    click(h.container, '.validate-plain')
    await vi.waitFor(() =>
      expect(h.container.querySelector('.plain-result')?.textContent).toBe('true'),
    )
    click(h.container, '.reset-plain')
    await h.rerender()
    expect(model.name).toBe('keep')
    h.unmount()
  })

  it('FormItem 规则支持单对象形态；外部 error 清除后 trigger 校验可正常清除错误', async () => {
    const model = reactive({ username: '' })
    const ctx: FitFormContext = {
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
    }
    const h = mountVapor(ItemHost, {
      props: {
        label: '用户名',
        prop: 'username',
        rules: { required: true, message: '必填', trigger: 'change' },
        error: '外部错误',
      },
      provide: { [FORM_CONTEXT_KEY]: ctx },
    })
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('外部错误')
    await h.setProps({ error: undefined })
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['必填']))
    model.username = 'ok'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    h.unmount()
  })

  it('cloneSnapshot 对不可克隆值回退原引用：resetField 恢复函数引用', async () => {
    const original = () => 1
    const replacement = () => 2
    const model = reactive<{ fn: () => number }>({ fn: original })
    const h = mountVapor(FormCloneHost, { props: { model } })
    model.fn = replacement
    click(h.container, '.reset-trigger')
    await h.rerender()
    expect(model.fn).toBe(original)
    h.unmount()
  })

  it('FormItem 独立挂载（无 Form 上下文）：默认值安全回退', () => {
    const h = mountVapor(FitFormItem, { props: { label: '独立', error: '错误' } })
    expect(h.container.querySelector('.fit-form-item')?.classList.contains('is-error')).toBe(true)
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('错误')
    expect(h.container.querySelector('.fit-form-item__label')?.getAttribute('style')).toBeNull()
    h.unmount()
  })
})
