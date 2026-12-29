import { reactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule, FitFormRuleContext, FitFormRuleSource } from '../types'
import { validateRule } from '../validate'
import DependenciesHost from './form-dependencies-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

function makeModel() {
  return reactive({
    password: '',
    confirm: '',
    email: '',
    tags: [] as string[],
    user: { password: '', confirm: '' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FitForm 多字段关联校验：validator 上下文', () => {
  it('validator 第 4 参数接收 { model, prop }，与当前字段值', async () => {
    const model = makeModel()
    const seen: FitFormRuleContext[] = []
    const rules: Record<string, FitFormRuleSource> = {
      confirm: [
        {
          validator: (_rule, value, callback, context) => {
            seen.push(context)
            if (value !== context.model.password) callback('两次密码不一致')
            else callback()
          },
        },
      ],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    model.password = 'secret'
    model.confirm = 'other'
    click(h.container, '.validate-confirm-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['两次密码不一致']))
    expect(seen).toHaveLength(1)
    expect(seen[0]?.prop).toBe('confirm')
    expect(seen[0]?.model.password).toBe('secret')
    expect(seen[0]?.model).toBe(model)
    model.confirm = 'secret'
    click(h.container, '.validate-confirm-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    expect(seen).toHaveLength(2)
    h.unmount()
  })

  it('三参数 validator 保持向后兼容；validateRule 可显式传入上下文', async () => {
    const threeParam = vi.fn((_rule: FitFormRule, value: unknown, cb: (e?: string) => void) =>
      cb(value === 'ok' ? undefined : '三参数失败'),
    )
    expect(await validateRule({ validator: threeParam }, 'bad')).toBe('三参数失败')
    expect(threeParam).toHaveBeenCalledWith(expect.any(Object), 'bad', expect.any(Function))
    const fourParam = vi.fn(
      (_rule: FitFormRule, _value: unknown, cb: (e?: string) => void, ctx: FitFormRuleContext) =>
        cb(ctx.prop === 'confirm' ? undefined : '上下文不匹配'),
    )
    const context: FitFormRuleContext = { model: { password: 'x' }, prop: 'confirm' }
    expect(await validateRule({ validator: fourParam }, 'x', undefined, context)).toBeNull()
    expect(fourParam).toHaveBeenCalledWith(expect.any(Object), 'x', expect.any(Function), context)
  })
})

describe('FitForm 多字段关联校验：dependencies 自动重校验', () => {
  it('依赖字段变化时自动重新校验本字段（含错误出现与消失）', async () => {
    const model = makeModel()
    model.password = 'abc'
    model.confirm = 'abc'
    const validator = vi.fn(
      (
        _rule: FitFormRule,
        value: unknown,
        callback: (e?: string) => void,
        context: FitFormRuleContext,
      ) => {
        if (value === '' || value === context.model.password) callback()
        else callback('两次密码不一致')
      },
    )
    const rules: Record<string, FitFormRuleSource> = {
      confirm: [{ validator, dependencies: ['password'], message: '两次密码不一致' }],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    await h.rerender()
    expect(validator).not.toHaveBeenCalled()
    // 依赖变化：confirm 与 password 不一致 → 自动校验并显示错误
    model.password = 'xyz'
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['两次密码不一致']))
    expect(validator).toHaveBeenCalledTimes(1)
    // 依赖再次变化：重新一致 → 错误自动清除
    model.password = 'abc'
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    expect(validator).toHaveBeenCalledTimes(2)
    h.unmount()
  })

  it('多个依赖字段任一变化均触发；嵌套依赖路径同样生效', async () => {
    const model = makeModel()
    model.email = 'a@b.com'
    model.confirm = 'a@b.com'
    const validator = vi.fn(
      (
        _rule: FitFormRule,
        value: unknown,
        callback: (e?: string) => void,
        context: FitFormRuleContext,
      ) => {
        if (value === context.model.email) callback()
        else callback('与邮箱不一致')
      },
    )
    const rules: Record<string, FitFormRuleSource> = {
      confirm: [{ validator, dependencies: ['email', 'password'], message: '与邮箱不一致' }],
      'user.confirm': [
        {
          validator: (_rule, value, callback, context) => {
            if (value === (context.model.user as { password: string }).password) callback()
            else callback('嵌套密码不一致')
          },
          dependencies: ['user.password'],
          message: '嵌套密码不一致',
        },
      ],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    await h.rerender()
    model.email = 'c@d.com'
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['与邮箱不一致']))
    expect(validator).toHaveBeenCalledTimes(1)
    model.confirm = 'c@d.com'
    click(h.container, '.validate-confirm-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    // password 也是依赖字段：变化触发重校验（当前值一致，保持通过）
    model.password = 'changed'
    await vi.waitFor(() => expect(validator).toHaveBeenCalledTimes(3))
    expect(errors(h.container)).toEqual([])
    // 嵌套依赖
    model.user.password = 'p1'
    model.user.confirm = 'p1'
    await h.rerender()
    model.user.password = 'p2'
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['嵌套密码不一致']))
    model.user.confirm = 'p2'
    click(h.container, '.validate-user-confirm-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    h.unmount()
  })

  it('依赖为数组/对象时深层变化也能触发重校验', async () => {
    const model = makeModel()
    const validator = vi.fn(
      (
        _rule: FitFormRule,
        _value: unknown,
        callback: (e?: string) => void,
        context: FitFormRuleContext,
      ) => {
        const tags = context.model.tags as string[]
        if (tags.includes('bad')) callback('包含非法标签')
        else callback()
      },
    )
    const rules: Record<string, FitFormRuleSource> = {
      confirm: [{ validator, dependencies: ['tags'], message: '包含非法标签' }],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    model.confirm = 'x'
    await h.rerender()
    model.tags.push('bad')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['包含非法标签']))
    model.tags.splice(0, 1)
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    h.unmount()
  })

  it('Form.validate 进行中依赖触发的新校验通过时，过期字段结果不导致 validate 失败', async () => {
    const model = makeModel()
    model.password = 'a'
    model.confirm = 'a'
    const gates: Record<string, () => void> = {}
    const validator = vi.fn(
      (
        _rule: FitFormRule,
        value: unknown,
        callback: (e?: string) => void,
        context: FitFormRuleContext,
      ) => {
        const key = `${String(value)}:${String(context.model.password)}`
        gates[key] = () => {
          if (value === context.model.password) callback()
          else callback('两次密码不一致')
        }
      },
    )
    const rules: Record<string, FitFormRuleSource> = {
      confirm: [{ validator, dependencies: ['password'], message: '两次密码不一致' }],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(gates['a:a']).toBeTypeOf('function'))
    model.password = 'b'
    model.confirm = 'b'
    await vi.waitFor(() => expect(gates['b:b']).toBeTypeOf('function'))
    gates['b:b']?.()
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    gates['a:a']?.()
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    expect(h.emitted().validate).toEqual([[true, {}]])
    h.unmount()
  })

  it('动态规则函数返回的 dependencies 生效；卸载后依赖变化不再触发校验', async () => {
    const model = makeModel()
    const validator = vi.fn(
      (
        _rule: FitFormRule,
        value: unknown,
        callback: (e?: string) => void,
        context: FitFormRuleContext,
      ) => {
        if (value === context.model.password) callback()
        else callback('不一致')
      },
    )
    const rules: Record<string, FitFormRuleSource> = {
      confirm: (current) =>
        current.email ? [{ validator, dependencies: ['password'], message: '不一致' }] : [],
    }
    const h = mountVapor(DependenciesHost, { props: { model, rules } })
    model.email = 'a@b.com'
    model.confirm = 'x'
    model.password = 'y'
    click(h.container, '.validate-confirm-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['不一致']))
    expect(validator).toHaveBeenCalledTimes(1)
    model.password = 'x'
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    expect(validator).toHaveBeenCalledTimes(2)
    h.unmount()
    model.password = 'z'
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(validator).toHaveBeenCalledTimes(2)
  })
})
