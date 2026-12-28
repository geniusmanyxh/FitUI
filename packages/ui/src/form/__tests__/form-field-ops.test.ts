import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule } from '../types'
import OpsHost from './form-field-ops-host.vue'

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
}

function errors(container: HTMLElement): string[] {
  return [...container.querySelectorAll('.fit-form-item__error')].map((el) => el.textContent ?? '')
}

function itemOf(container: HTMLElement, selector: string): HTMLElement {
  const input = container.querySelector(selector)
  expect(input).not.toBeNull()
  const item = (input as HTMLElement).closest('.fit-form-item')
  expect(item).not.toBeNull()
  return item as HTMLElement
}

function makeModel() {
  return reactive({
    first: 'A',
    second: 'B',
    third: 'C',
    nested: { value: 'N' },
    disabled: 'D',
    items: [{ name: 'I' }],
  })
}

const requiredRules: Record<string, FitFormRule[]> = {
  first: [{ required: true, message: '第一必填' }],
  second: [{ required: true, message: '第二必填' }],
  third: [{ required: true, message: '第三必填' }],
  'nested.value': [{ required: true, message: '嵌套必填' }],
  disabled: [{ required: true, message: '禁用项必填' }],
  'items[0].name': [{ required: true, message: '数组项必填' }],
}

let scrollSpy: ReturnType<typeof vi.fn>

beforeEach(() => {
  scrollSpy = vi.fn()
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: scrollSpy,
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

describe('FitForm 局部校验、清除校验与重置', () => {
  it('validateField 支持单字段、数组与归一化路径；失败不自动滚动聚焦', async () => {
    const model = makeModel()
    model.first = ''
    model.second = ''
    model.items[0]!.name = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-first-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    expect(errors(h.container)).toEqual(['第一必填'])
    expect(scrollSpy).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(h.container.querySelector('.first-input'))
    click(h.container, '.validate-many-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['第一必填', '第二必填']))
    click(h.container, '.validate-item-trigger')
    await vi.waitFor(() =>
      expect(errors(h.container)).toEqual(['第一必填', '第二必填', '数组项必填']),
    )
    h.unmount()
  })

  it('clearValidate 支持单字段、数组与全部清除', async () => {
    const model = makeModel()
    model.first = ''
    model.second = ''
    model.third = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(errors(h.container)).toEqual(['第一必填', '第二必填', '第三必填']),
    )
    click(h.container, '.clear-first-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual(['第二必填', '第三必填'])
    click(h.container, '.clear-many-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual(['第三必填'])
    click(h.container, '.clear-all-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual([])
    h.unmount()
  })

  it('resetFields 支持单字段、数组、嵌套路径、归一化路径与全部重置', async () => {
    const model = makeModel()
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    model.first = 'A2'
    model.second = 'B2'
    model.third = 'C2'
    model.nested.value = 'N2'
    model.items[0]!.name = 'I2'
    click(h.container, '.reset-first-trigger')
    await h.rerender()
    expect(model.first).toBe('A')
    expect(model.second).toBe('B2')
    expect(model.third).toBe('C2')
    click(h.container, '.reset-many-trigger')
    await h.rerender()
    expect(model.second).toBe('B')
    expect(model.third).toBe('C')
    click(h.container, '.reset-nested-trigger')
    await h.rerender()
    expect(model.nested.value).toBe('N')
    click(h.container, '.reset-item-trigger')
    await h.rerender()
    expect(model.items[0]!.name).toBe('I')
    // 重置同时清除对应字段错误
    model.first = ''
    model.second = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['第一必填', '第二必填']))
    click(h.container, '.reset-first-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual(['第二必填'])
    model.first = 'X'
    model.second = 'Y'
    model.third = 'Z'
    model.nested.value = 'W'
    model.items[0]!.name = 'V'
    click(h.container, '.reset-all-trigger')
    await h.rerender()
    expect(model).toEqual({
      first: 'A',
      second: 'B',
      third: 'C',
      nested: { value: 'N' },
      disabled: 'D',
      items: [{ name: 'I' }],
    })
    expect(errors(h.container)).toEqual([])
    h.unmount()
  })
})

describe('FitForm 提交失败定位首个错误字段', () => {
  it('validate 失败滚动到首个错误 FormItem 并聚焦其控件', async () => {
    const model = makeModel()
    model.first = ''
    model.second = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    const firstItem = itemOf(h.container, '.first-input')
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(firstItem)
    expect(scrollSpy).toHaveBeenCalledWith({ block: 'center', inline: 'nearest' })
    expect(document.activeElement).toBe(h.container.querySelector('.first-input'))
    h.unmount()
  })

  it('首个字段通过时定位到下一个错误字段；禁用控件不聚焦但仍滚动', async () => {
    const model = makeModel()
    model.first = 'ok'
    model.second = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.second-input'))
    expect(document.activeElement).toBe(h.container.querySelector('.second-input'))
    h.unmount()

    const model2 = makeModel()
    model2.disabled = ''
    const h2 = mountVapor(OpsHost, { props: { model: model2, rules: requiredRules } })
    click(h2.container, '.validate-trigger')
    await vi.waitFor(() => expect(h2.container.querySelector('.result')?.textContent).toBe('false'))
    expect(scrollSpy.mock.contexts[1]).toBe(itemOf(h2.container, '.disabled-input'))
    expect(document.activeElement).not.toBe(h2.container.querySelector('.disabled-input'))
    h2.unmount()
  })

  it('validate 失败后在 nextTick 前发起新校验：过期调用不滚动且返回最新结果', async () => {
    const model = makeModel()
    model.first = ''
    const h = mountVapor(OpsHost, {
      props: { model, rules: requiredRules, revalidateOnInvalid: true },
    })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    expect(scrollSpy).not.toHaveBeenCalled()
    h.unmount()
  })

  it('scrollToField 可单独调用：滚动并聚焦指定字段（含嵌套路径与未知字段安全忽略）', async () => {
    const model = makeModel()
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.scroll-second-trigger')
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.second-input'))
    expect(document.activeElement).toBe(h.container.querySelector('.second-input'))
    click(h.container, '.scroll-nested-trigger')
    expect(scrollSpy).toHaveBeenCalledTimes(2)
    expect(scrollSpy.mock.contexts[1]).toBe(itemOf(h.container, '.nested-input'))
    expect(document.activeElement).toBe(h.container.querySelector('.nested-input'))
    click(h.container, '.scroll-unknown-trigger')
    expect(scrollSpy).toHaveBeenCalledTimes(2)
    h.unmount()
  })
})
