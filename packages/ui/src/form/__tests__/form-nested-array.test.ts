import { reactive } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitFormRule } from '../types'
import NestedHost from './form-nested-host.vue'
import PrototypeHost from './form-prototype-host.vue'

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
    user: { address: { city: 'Beijing', zip: '100000' } },
    items: [
      { id: 1, name: 'A' },
      { id: 2, name: 'B' },
    ],
    tags: ['x'],
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FitForm 嵌套字段路径', () => {
  it('嵌套路径读写与校验：validateField 与 validate 均按路径解析', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRule[]> = {
      'user.address.city': [{ required: true, message: '请输入城市' }],
      'user.address.zip': [{ pattern: /^\d{6}$/, message: '邮编需为 6 位数字' }],
    }
    const h = mountVapor(NestedHost, { props: { model, rules } })
    model.user.address.city = ''
    model.user.address.zip = 'abc'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([
        false,
        { 'user.address.city': '请输入城市', 'user.address.zip': '邮编需为 6 位数字' },
      ]),
    )
    expect(errors(h.container)).toEqual(['请输入城市', '邮编需为 6 位数字'])
    model.user.address.city = 'Shanghai'
    model.user.address.zip = '200000'
    click(h.container, '.validate-city-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    expect(errors(h.container)).toEqual(['邮编需为 6 位数字'])
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    await vi.waitFor(() => expect(errors(h.container)).toEqual([]))
    h.unmount()
  })

  it('嵌套路径重置与清除校验：仅作用于指定字段', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRule[]> = {
      'user.address.city': [{ required: true, message: '请输入城市' }],
      'user.address.zip': [{ required: true, message: '请输入邮编' }],
    }
    const h = mountVapor(NestedHost, { props: { model, rules } })
    model.user.address.city = ''
    model.user.address.zip = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['请输入城市', '请输入邮编']))
    click(h.container, '.clear-city-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual(['请输入邮编'])
    model.user.address.city = 'Changed'
    click(h.container, '.reset-city-trigger')
    await h.rerender()
    expect(model.user.address.city).toBe('Beijing')
    expect(model.user.address.zip).toBe('')
    expect(errors(h.container)).toEqual(['请输入邮编'])
    h.unmount()
  })

  it('原型相关路径段被拒绝：不读不写、开发期告警、校验不通过也不污染原型', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const model = reactive({ safe: 'ok' }) as Record<string, unknown>
    const h = mountVapor(PrototypeHost, {
      props: {
        model,
        rules: { '__proto__.polluted': [{ required: true, message: '不应生效' }] },
      },
    })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    click(h.container, '.validate-field-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    click(h.container, '.reset-trigger')
    click(h.container, '.clear-trigger')
    await h.rerender()
    expect(warn).toHaveBeenCalled()
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(model).toEqual({ safe: 'ok' })
    h.unmount()
  })

  it('constructor / prototype 路径段同样被拒绝', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const prop of ['constructor.prototype.polluted', 'user.prototype.x']) {
      const model = reactive({ user: { prototype: { x: 'keep' } } }) as Record<string, unknown>
      const h = mountVapor(PrototypeHost, {
        props: {
          model,
          prop,
          rules: { [prop]: [{ required: true, message: '不应生效' }] },
        },
      })
      click(h.container, '.validate-trigger')
      await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
      expect(model).toEqual({ user: { prototype: { x: 'keep' } } })
      h.unmount()
    }
    expect(warn).toHaveBeenCalled()
  })
})

describe('FitForm 数组字段与动态增删', () => {
  it('数组整体规则（type array / min / max / len）与子项规则并存', async () => {
    const model = makeModel()
    const h = mountVapor(NestedHost, { props: { model } })
    // 初始 2 项且名称非空：数组规则与子项规则均通过
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    // 子项为空：子项规则失败
    model.items[0]!.name = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[1]).toEqual([false, { 'items.0.name': '请输入项目名称' }]),
    )
    // 数组为空：数组整体规则失败
    model.items.splice(0, model.items.length)
    await h.rerender()
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[2]).toEqual([false, { items: '项目数量需为 1-3 个' }]),
    )
    // 超过 max：数组整体规则失败，子项规则同时生效
    model.items.push(
      { id: 10, name: 'A' },
      { id: 11, name: '' },
      { id: 12, name: 'C' },
      { id: 13, name: 'D' },
    )
    await h.rerender()
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[3]).toEqual([
        false,
        { items: '项目数量需为 1-3 个', 'items.1.name': '请输入项目名称' },
      ]),
    )
    // 数组整体规则单独校验
    model.items.splice(3, 1)
    model.items[1]!.name = 'B'
    await h.rerender()
    click(h.container, '.validate-items-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    h.unmount()
  })

  it('数组 len 精确长度规则与子项规则并存', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRule[]> = {
      items: [{ type: 'array', len: 2, message: '项目数量必须为 2 个' }],
    }
    const h = mountVapor(NestedHost, { props: { model, rules } })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    model.items.push({ id: 3, name: 'C' })
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[1]).toEqual([false, { items: '项目数量必须为 2 个' }]),
    )
    h.unmount()
  })

  it('动态增删 FormItem：注册/注销正确，索引变化后仍按当前路径校验', async () => {
    const model = makeModel()
    const h = mountVapor(NestedHost, { props: { model } })
    // 删除首项：剩余项索引前移，校验应作用于 items.0.name（原第二项）
    click(h.container, '.remove-item')
    await h.rerender()
    expect(model.items).toHaveLength(1)
    expect(model.items[0]!.name).toBe('B')
    model.items[0]!.name = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([false, { 'items.0.name': '请输入项目名称' }]),
    )
    // 新增项：新 FormItem 注册，校验包含新索引
    click(h.container, '.add-item')
    await h.rerender()
    expect(model.items).toHaveLength(2)
    model.items[0]!.name = 'B'
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[1]).toEqual([false, { 'items.1.name': '请输入项目名称' }]),
    )
    // 移除空项后校验通过
    const removeButtons = h.container.querySelectorAll('.remove-item')
    ;(removeButtons[1] as HTMLButtonElement).click()
    await h.rerender()
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('true'))
    h.unmount()
  })

  it('点/方括号路径归一化：validateField 与 rules 键匹配', async () => {
    const model = makeModel()
    const rules: Record<string, FitFormRule[]> = {
      'tags.0': [{ required: true, message: '标签必填' }],
      'items[0].name': [{ required: true, message: '首项名称必填' }],
    }
    const h = mountVapor(NestedHost, { props: { model, rules } })
    model.tags[0] = ''
    model.items[0]!.name = ''
    click(h.container, '.validate-item0-bracket-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    expect(errors(h.container)).toEqual(['请输入项目名称'])
    click(h.container, '.validate-item0-dot-trigger')
    await vi.waitFor(() => expect(h.container.querySelector('.result')?.textContent).toBe('false'))
    click(h.container, '.validate-trigger')
    await vi.waitFor(() =>
      expect(h.emitted().validate?.[0]).toEqual([
        false,
        { 'tags[0]': '标签必填', 'items.0.name': '请输入项目名称' },
      ]),
    )
    h.unmount()
  })

  it('数组子项重置与清除校验：支持方括号路径过滤', async () => {
    const model = makeModel()
    const h = mountVapor(NestedHost, { props: { model } })
    model.items[0]!.name = ''
    click(h.container, '.validate-trigger')
    await vi.waitFor(() => expect(errors(h.container)).toEqual(['请输入项目名称']))
    click(h.container, '.clear-item0-trigger')
    await h.rerender()
    expect(errors(h.container)).toEqual([])
    model.items[0]!.name = 'Changed'
    click(h.container, '.reset-item0-trigger')
    await h.rerender()
    expect(model.items[0]!.name).toBe('A')
    expect(model.items[1]!.name).toBe('B')
    h.unmount()
  })
})
