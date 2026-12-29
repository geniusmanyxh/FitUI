import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule } from '../types'
import OpsHost from './form-field-ops-host.vue'

// C16 性能回归守卫：
// 1) validate 失败后的自动滚动延迟到下一帧（不在校验微任务内强制布局），新校验/卸载取消待执行帧；
// 2) form-item 复用已解析路径段，validate/fieldValue 不再重复 parseFormPath。

const parseCalls = vi.hoisted(() => ({ count: 0 }))

vi.mock('../path', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../path')>()
  return {
    ...actual,
    parseFormPath: (prop: string) => {
      parseCalls.count += 1
      return actual.parseFormPath(prop)
    },
  }
})

function click(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector)
  expect(el).not.toBeNull()
  ;(el as HTMLButtonElement).click()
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

async function flushUntil(predicate: () => boolean, max = 500): Promise<void> {
  for (let i = 0; i < max && !predicate(); i++) await Promise.resolve()
  expect(predicate()).toBe(true)
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

describe('FitForm 校验失败自动滚动延迟到下一帧', () => {
  it('validate 失败后不立即滚动，下一帧滚动到首个错误字段并聚焦', async () => {
    const model = makeModel()
    model.first = ''
    model.second = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    expect(scrollSpy).not.toHaveBeenCalled()
    await nextFrame()
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.first-input'))
    expect(document.activeElement).toBe(h.container.querySelector('.first-input'))
    h.unmount()
  })

  it('滚动帧执行前发起新校验：过期滚动被取消，仅最新校验滚动一次', async () => {
    const model = makeModel()
    model.first = ''
    model.second = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    expect(scrollSpy).not.toHaveBeenCalled()
    await nextFrame()
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.first-input'))
    h.unmount()
  })

  it('卸载时取消待执行的滚动帧', async () => {
    const model = makeModel()
    model.first = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    expect(scrollSpy).not.toHaveBeenCalled()
    h.unmount()
    await nextFrame()
    expect(scrollSpy).not.toHaveBeenCalled()
  })

  it('显式 scrollToField 取消待执行的自动滚动帧（显式调用优先）', async () => {
    const model = makeModel()
    model.first = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    click(h.container, '.scroll-second-trigger')
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.second-input'))
    await nextFrame()
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    h.unmount()
  })

  it('clearValidate 取消待执行的自动滚动帧', async () => {
    const model = makeModel()
    model.first = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    click(h.container, '.clear-first-trigger')
    await nextFrame()
    expect(scrollSpy).not.toHaveBeenCalled()
    h.unmount()
  })

  it('环境不提供 requestAnimationFrame 时回退为同步滚动', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    const model = makeModel()
    model.first = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(itemOf(h.container, '.first-input'))
    h.unmount()
  })
})

describe('FitForm 校验路径解析复用', () => {
  it('validate 期间不重复解析字段路径（复用 parsedPath 缓存）', async () => {
    const model = makeModel()
    model.nested.value = ''
    const h = mountVapor(OpsHost, { props: { model, rules: requiredRules } })
    parseCalls.count = 0
    click(h.container, '.validate-trigger')
    await flushUntil(() => h.container.querySelector('.result')?.textContent === 'false')
    expect(parseCalls.count).toBe(0)
    h.unmount()
  })
})
