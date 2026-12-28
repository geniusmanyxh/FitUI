import { reactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule, FitFormRuleSource } from '../types'
import DynamicHost from './form-dynamic-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

function makeModel() {
  return reactive({ notify: false, contact: '', code: '' })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FitForm 动态规则与条件校验', () => {
  it('rules 函数按当前 model 求值：条件规则生效与 required 推导同步', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRuleSource> = {
      contact: (current) =>
        current.notify
          ? [
              { required: true, message: '通知开启时联系方式必填' },
              { type: 'email', message: '邮箱格式不正确' },
            ]
          : [],
    }
    const h = mountVapor(DynamicHost, { props: { model, rules } })
    const contactItem = () =>
      [...h.container.querySelectorAll('.fit-form-item')].find((el) =>
        el.textContent?.includes('联系方式'),
      ) as HTMLElement
    expect(contactItem().classList.contains('is-required')).toBe(false)
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    // 切换条件：required 星号响应式同步，校验时求值新规则
    click(h.container, '.toggle-notify')
    await h.rerender()
    expect(contactItem().classList.contains('is-required')).toBe(true)
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    expect(errors(h.container)).toEqual(['通知开启时联系方式必填'])
    model.contact = 'not-an-email'
    click(h.container, '.validate-contact-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['邮箱格式不正确']))
    model.contact = 'a@b.com'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    expect(errors(h.container)).toEqual([])
    // 关闭条件：星号消失，规则不再生效
    click(h.container, '.toggle-notify')
    await h.rerender()
    expect(contactItem().classList.contains('is-required')).toBe(false)
    model.contact = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    h.unmount()
  })

  it('rules 函数可返回单条规则对象；项级函数规则同样支持', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRuleSource> = {
      code: (current) =>
        current.notify
          ? { required: true, message: '通知开启时验证码必填' }
          : { len: 4, message: '验证码需为 4 位' },
    }
    const itemRules: FitFormRuleSource = (current) =>
      current.notify ? [{ required: true, message: '项级条件必填' }] : []
    const h = mountVapor(DynamicHost, { props: { model, rules, itemRules } })
    model.code = '12'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([false, { code: '验证码需为 4 位' }]),
    )
    model.notify = true
    model.code = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[1]).toEqual([
        false,
        { contact: '项级条件必填', code: '通知开启时验证码必填' },
      ]),
    )
    h.unmount()
  })

  it('校验时求值：非响应式外部条件变化后下次校验立即生效', async () => {
    const model = makeModel()
    let required = true
    const rules: Record<string, FitFormRuleSource> = {
      contact: () => (required ? [{ required: true, message: '必填' }] : []),
    }
    const h = mountVapor(DynamicHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    required = false
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    h.unmount()
  })

  it('rules 响应式更新后下次校验生效', async () => {
    const model = makeModel()
    const initial: Record<string, FitFormRule[]> = {
      contact: [{ required: true, message: '旧规则必填' }],
    }
    const h = mountVapor(DynamicHost, { props: { model, rules: initial } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['旧规则必填']))
    await h.setProps({
      rules: { contact: [{ min: 3, message: '新规则至少 3 位' }] },
    })
    model.contact = 'ab'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['新规则至少 3 位']))
    await h.setProps({ rules: { contact: [] } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    h.unmount()
  })

  it('rules 函数抛错时开发期告警并按空规则处理', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const model = makeModel()
    const rules: Record<string, FitFormRuleSource> = {
      contact: () => {
        throw new Error('规则求值失败')
      },
    }
    const h = mountVapor(DynamicHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    expect(warn).toHaveBeenCalled()
    h.unmount()
  })
})
