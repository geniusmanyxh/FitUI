import { reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule } from '../types'
import FormHost from './form-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

describe('FitForm 异步校验竞态保护', () => {
  it('同字段并发异步校验只采纳最后一次结果：最新失败后旧通过不覆盖', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    const gates: Record<string, () => void> = {}
    const validator = vi.fn(
      (_rule: FitFormRule, value: unknown) =>
        new Promise<void>((resolve, reject) => {
          gates[String(value)] = () => {
            if (value === 'new') reject(new Error('新值错误'))
            else resolve()
          }
        }),
    )
    const rules: Record<string, FitFormRule[]> = { email: [{ validator }] }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.old).toBeTypeOf('function'))
    model.email = 'new'
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.new).toBeTypeOf('function'))
    gates.new?.()
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['新值错误']))
    gates.old?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual(['新值错误'])
    expect(validator).toHaveBeenCalledTimes(2)
    h.unmount()
  })

  it('同字段并发异步校验只采纳最后一次结果：最新通过后旧失败不覆盖', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    const gates: Record<string, () => void> = {}
    const validator = vi.fn(
      (_rule: FitFormRule, value: unknown) =>
        new Promise<void>((resolve, reject) => {
          gates[String(value)] = () => {
            if (value === 'old') reject(new Error('旧值错误'))
            else resolve()
          }
        }),
    )
    const rules: Record<string, FitFormRule[]> = { email: [{ validator }] }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.old).toBeTypeOf('function'))
    model.email = 'new'
    click(h.container, '.validate-email-trigger')
    await vi.waitFor(() => expect(gates.new).toBeTypeOf('function'))
    gates.new?.()
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('true'),
    )
    gates.old?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual([])
    expect(h.container.querySelector('.fit-form-item.is-error')).toBeNull()
    expect(validator).toHaveBeenCalledTimes(2)
    h.unmount()
  })

  it('并发 validate() 调用：过期调用不覆盖最新结果且不重复发出 validate 事件', async () => {
    const model = reactive({ name: '', age: 0, email: 'old' })
    const gates: Record<string, () => void> = {}
    const rules: Record<string, FitFormRule[]> = {
      email: [
        {
          validator: (_rule, value) =>
            new Promise<void>((resolve, reject) => {
              gates[String(value)] = () => {
                if (value === 'old') reject(new Error('旧错误'))
                else resolve()
              }
            }),
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(gates.old).toBeTypeOf('function'))
    model.email = 'new'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(gates.new).toBeTypeOf('function'))
    gates.new?.()
    await vi.waitFor(() =>
      expect(h.container.querySelector('.form-result')?.textContent).toBe('true'),
    )
    gates.old?.()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(errors(h.container)).toEqual([])
    expect(h.container.querySelector('.form-result')?.textContent).toBe('true')
    expect(h.emitted().validate).toEqual([[true, {}]])
    h.unmount()
  })

  it('异步 validator reject 与 callback+Promise 竞争均不产生未处理 Promise 拒绝', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)
    try {
      const model = reactive({ name: '', age: 0, email: 'x' })
      const rules: Record<string, FitFormRule[]> = {
        email: [
          {
            validator: (_rule, _value, callback) => {
              callback('先到错误')
              return Promise.reject(new Error('后到拒绝'))
            },
          },
        ],
      }
      const h = mountVapor(FormHost, { props: { model, rules } })
      click(h.container, '.validate-email-trigger')
      await vi.waitFor(() => expect(errors(h.container)).toEqual(['先到错误']))
      await new Promise((resolve) => setTimeout(resolve, 30))
      expect(unhandled).toEqual([])
      h.unmount()

      const model2 = reactive({ name: '', age: 0, email: 'y' })
      let rejectLater: (() => void) | undefined
      const rules2: Record<string, FitFormRule[]> = {
        email: [
          {
            validator: () =>
              new Promise<void>((_resolve, reject) => {
                rejectLater = () => reject(new Error('卸载后拒绝'))
              }),
          },
        ],
      }
      const h2 = mountVapor(FormHost, { props: { model: model2, rules: rules2 } })
      click(h2.container, '.validate-email-trigger')
      await vi.waitFor(() => expect(rejectLater).toBeTypeOf('function'))
      h2.unmount()
      rejectLater?.()
      await new Promise((resolve) => setTimeout(resolve, 30))
      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('异步 validator 返回 Promise.reject 直接失败且无未处理拒绝', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)
    try {
      const model = reactive({ name: '', age: 0, email: 'x' })
      const rules: Record<string, FitFormRule[]> = {
        email: [{ validator: () => Promise.reject(new Error('直接拒绝')) }],
      }
      const h = mountVapor(FormHost, { props: { model, rules } })
      click(h.container, '.validate-email-trigger')
      await vi.waitFor(() => expect(errors(h.container)).toEqual(['直接拒绝']))
      await new Promise((resolve) => setTimeout(resolve, 30))
      expect(unhandled).toEqual([])
      h.unmount()
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })
})
