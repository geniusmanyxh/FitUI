import { createComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitInput } from '../../input'
import FitFormItem from '../form-item.vue'
import ReadonlyHost from './form-readonly-host.vue'

function byTestId(container: HTMLElement | Document, id: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  expect(el, id).not.toBeNull()
  return el!
}

describe('FitForm / FitFormItem readonly 上下文', () => {
  it('默认非只读：Form 无 is-readonly，FormItem 上下文 readonly=false', () => {
    const h = mountVapor(ReadonlyHost, { props: {} })
    expect(byTestId(h.container, 'form-readonly').classList.contains('is-readonly')).toBe(false)
    expect(byTestId(h.container, 'ro-probe').textContent).toBe('false')
    expect(byTestId(h.container, 'ro-probe-override').textContent).toBe('false')
    const input = byTestId(h.container, 'ro-input').querySelector('input') as HTMLInputElement
    expect(input.readOnly).toBe(false)
    h.unmount()
  })

  it('Form readonly=true 经上下文传导到全部带 readonly prop 的控件', async () => {
    const h = mountVapor(ReadonlyHost, { props: { readonly: true } })
    const form = byTestId(h.container, 'form-readonly')
    expect(form.classList.contains('is-readonly')).toBe(true)
    expect(byTestId(h.container, 'ro-probe').textContent).toBe('true')

    const input = byTestId(h.container, 'ro-input')
    expect(input.classList.contains('is-readonly')).toBe(true)
    expect((input.querySelector('input') as HTMLInputElement).readOnly).toBe(true)

    const textarea = byTestId(h.container, 'ro-textarea')
    expect(textarea.classList.contains('is-readonly')).toBe(true)
    expect((textarea.querySelector('textarea') as HTMLTextAreaElement).readOnly).toBe(true)

    const number = byTestId(h.container, 'ro-number')
    expect(number.classList.contains('is-readonly')).toBe(true)
    expect((number.querySelector('input') as HTMLInputElement).readOnly).toBe(true)

    const checkbox = byTestId(h.container, 'ro-checkbox')
    expect(checkbox.classList.contains('is-readonly')).toBe(true)
    expect(checkbox.querySelector('input')?.getAttribute('aria-readonly')).toBe('true')

    const radio = byTestId(h.container, 'ro-radio')
    expect(radio.classList.contains('is-readonly')).toBe(true)
    expect(radio.querySelector('input')?.getAttribute('aria-disabled')).toBe('true')

    const sw = byTestId(h.container, 'ro-switch')
    expect(sw.classList.contains('is-readonly')).toBe(true)
    expect(sw.getAttribute('aria-readonly')).toBe('true')

    const date = byTestId(h.container, 'ro-date')
    expect(date.classList.contains('is-readonly')).toBe(true)
    const dateTrigger = date.querySelector('.fit-date-picker__trigger') as HTMLButtonElement
    expect(dateTrigger.disabled).toBe(false)
    dateTrigger.click()
    await h.rerender()
    expect(dateTrigger.getAttribute('aria-expanded')).toBe('false')

    const range = byTestId(h.container, 'ro-range')
    expect(range.classList.contains('is-readonly')).toBe(true)
    const rangeTrigger = range.querySelector('.fit-date-range-picker__trigger') as HTMLButtonElement
    rangeTrigger.click()
    await h.rerender()
    expect(rangeTrigger.getAttribute('aria-expanded')).toBe('false')

    const time = byTestId(h.container, 'ro-time')
    expect(time.classList.contains('is-readonly')).toBe(true)
    const timeTrigger = time.querySelector('.fit-time-picker__trigger') as HTMLButtonElement
    timeTrigger.click()
    await h.rerender()
    expect(timeTrigger.getAttribute('aria-expanded')).toBe('false')

    const upload = byTestId(h.container, 'ro-upload')
    expect(upload.classList.contains('is-readonly')).toBe(true)
    expect((upload.querySelector('.fit-upload__trigger') as HTMLButtonElement).disabled).toBe(true)

    // 项级 readonly=false 覆盖 Form 上下文；控件显式 readonly=false 覆盖上下文
    expect(byTestId(h.container, 'ro-probe-override').textContent).toBe('false')
    const itemOverride = byTestId(h.container, 'ro-item-override')
    expect(itemOverride.classList.contains('is-readonly')).toBe(false)
    expect((itemOverride.querySelector('input') as HTMLInputElement).readOnly).toBe(false)
    const controlOverride = byTestId(h.container, 'ro-control-override')
    expect(controlOverride.classList.contains('is-readonly')).toBe(false)
    expect((controlOverride.querySelector('input') as HTMLInputElement).readOnly).toBe(false)
    // 控件显式 readonly=true 在非只读 Form 下仍生效
    const explicit = byTestId(h.container, 'ro-control-explicit')
    expect(explicit.classList.contains('is-readonly')).toBe(true)
    expect((explicit.querySelector('input') as HTMLInputElement).readOnly).toBe(true)

    // 关闭 Form readonly 后恢复可编辑
    await h.setProps({ readonly: false })
    expect(form.classList.contains('is-readonly')).toBe(false)
    expect(byTestId(h.container, 'ro-probe').textContent).toBe('false')
    expect(input.classList.contains('is-readonly')).toBe(false)
    expect((input.querySelector('input') as HTMLInputElement).readOnly).toBe(false)
    expect((upload.querySelector('.fit-upload__trigger') as HTMLButtonElement).disabled).toBe(false)
    h.unmount()
  })

  it('独立 FormItem 的 readonly prop 同样写入上下文并传导到控件', () => {
    const h = mountVapor(FitFormItem, {
      props: { label: '只读项', prop: 'name', readonly: true },
      slots: {
        default: () =>
          createComponent(
            FitInput,
            { modelValue: () => '值', 'onUpdate:modelValue': () => {} },
            null,
            true,
          ),
      },
    })
    expect(h.container.querySelector('.fit-form-item')?.classList.contains('is-readonly')).toBe(
      true,
    )
    expect((h.container.querySelector('.fit-input input') as HTMLInputElement).readOnly).toBe(true)
    h.unmount()
  })
})
