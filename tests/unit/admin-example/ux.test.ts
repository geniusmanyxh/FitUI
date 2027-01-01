import { describe, expect, it } from 'vitest'
import { focusFirstErrorField } from '../../../apps/admin-example/src/utils/error-focus'
import { priorityDisplay } from '../../../apps/admin-example/src/utils/format'

// N02 订单管理体验：优先级展示规则与校验失败后的错误字段聚焦目标。
// 展示规则：仅高优先级与异常值突出（标签），普通/低以次级文本呈现，不做无差别强调。

describe('priorityDisplay：优先级展示模式', () => {
  it('高优先级突出为 danger 标签', () => {
    expect(priorityDisplay('high')).toEqual({ mode: 'highlight', label: '高' })
  })

  it('普通与低优先级以普通文本呈现，不突出', () => {
    expect(priorityDisplay('normal')).toEqual({ mode: 'plain', label: '普通' })
    expect(priorityDisplay('low')).toEqual({ mode: 'plain', label: '低' })
  })

  it('未知值为异常值，需突出并保留原始文本', () => {
    expect(priorityDisplay('urgent')).toEqual({ mode: 'anomaly', label: 'urgent' })
    expect(priorityDisplay(42)).toEqual({ mode: 'anomaly', label: '42' })
    expect(priorityDisplay(undefined)).toEqual({ mode: 'anomaly', label: '未知' })
    expect(priorityDisplay('')).toEqual({ mode: 'anomaly', label: '未知' })
  })
})

// 校验失败后聚焦：首个 .fit-form-item.is-error 内的可交互控件。
// 选择器需覆盖 Input / Textarea / Select / InputNumber / DatePicker 的真实内部结构。

function formItemHtml(controlHtml: string, error = false): string {
  return `<div class="fit-form-item${error ? ' is-error' : ''}"><label class="fit-form-item__label">字段</label><div class="fit-form-item__content">${controlHtml}</div></div>`
}

function mount(html: string): HTMLElement {
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)
  return container
}

describe('focusFirstErrorField：错误字段聚焦目标选择', () => {
  it('聚焦首个错误表单项内的 Input 内部输入框', () => {
    const container = mount(
      formItemHtml('<span class="fit-input"><input class="fit-input__inner" /></span>', true) +
        formItemHtml('<span class="fit-input"><input class="fit-input__inner" /></span>', true),
    )
    const target = focusFirstErrorField(container)
    expect(target).not.toBeNull()
    expect(target!.className).toBe('fit-input__inner')
    expect(document.activeElement).toBe(target)
    container.remove()
  })

  it('支持 Textarea 与 Select 内部输入框', () => {
    const container = mount(
      formItemHtml('<textarea class="fit-textarea__inner"></textarea>', true) +
        formItemHtml('<span class="fit-select"><input class="fit-select__input" /></span>', true),
    )
    const target = focusFirstErrorField(container)
    expect(target!.className).toBe('fit-textarea__inner')
    expect(document.activeElement).toBe(target)
    container.remove()
  })

  it('支持 Select 触发输入、InputNumber 与 DatePicker 触发按钮', () => {
    const container = mount(
      formItemHtml('<span class="fit-select"><input class="fit-select__input" /></span>', true),
    )
    expect(focusFirstErrorField(container)!.className).toBe('fit-select__input')
    container.remove()

    const number = mount(
      formItemHtml(
        '<span class="fit-input-number"><input class="fit-input-number__inner" /></span>',
        true,
      ),
    )
    expect(focusFirstErrorField(number)!.className).toBe('fit-input-number__inner')
    number.remove()

    const date = mount(
      formItemHtml('<button type="button" class="fit-date-picker__trigger">触发</button>', true),
    )
    expect(focusFirstErrorField(date)!.className).toBe('fit-date-picker__trigger')
    date.remove()
  })

  it('无错误表单项时返回 null 且不改变焦点', () => {
    const container = mount(formItemHtml('<input class="fit-input__inner" />', false))
    expect(focusFirstErrorField(container)).toBeNull()
    expect(document.activeElement).toBe(document.body)
    container.remove()
  })
})
