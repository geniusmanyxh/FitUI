import { computed, createComponent } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import { RADIO_GROUP_CONTEXT_KEY } from '../context'
import FitRadio from '../radio.vue'
import FitRadioGroup from '../radio-group.vue'
import ExposeHost from './expose-host.vue'

function input(container: HTMLElement): HTMLInputElement {
  const el = container.querySelector('input[type="radio"]')
  expect(el).not.toBeNull()
  return el as HTMLInputElement
}

function root(container: HTMLElement): HTMLLabelElement {
  const el = container.querySelector('label.fit-radio')
  expect(el).not.toBeNull()
  return el as HTMLLabelElement
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'err-1',
    describedBy: computed(() => 'err-1'),
    status: computed(() => 'error' as const),
    size: computed(() => 'sm' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

/** 组插槽：以 Vapor createComponent 渲染带 props 的子单选框。 */
function groupItems(items: Array<Record<string, unknown>>) {
  return () =>
    items.map((props) => {
      const raw: Record<string, () => unknown> = {}
      for (const [key, value] of Object.entries(props)) raw[key] = () => value
      return createComponent(FitRadio, raw, null, true)
    })
}

describe('FitRadio', () => {
  it('默认渲染：label 根 + 视觉隐藏原生 radio + md 尺寸', () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a' } })
    const label = root(h.container)
    expect(label.classList.contains('fit-radio--md')).toBe(true)
    const el = input(h.container)
    expect(label.contains(el)).toBe(true)
    expect(el.classList.contains('fit-radio__input')).toBe(true)
    h.unmount()
  })

  it('label 属性与默认插槽渲染标签文本（插槽优先）', () => {
    const h = mountVapor(FitRadio, {
      props: { modelValue: 'a', value: 'a', label: '属性标签' },
      slots: { default: '插槽标签' },
    })
    expect(h.container.querySelector('.fit-radio__label')?.textContent).toBe('插槽标签')
    h.unmount()
    const h2 = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a', label: '属性标签' } })
    expect(h2.container.querySelector('.fit-radio__label')?.textContent).toBe('属性标签')
    h2.unmount()
  })

  it('disabled：is-disabled、aria-disabled、原生 disabled', () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a', disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(root(h.container).getAttribute('aria-disabled')).toBe('true')
    expect(input(h.container).disabled).toBe(true)
    h.unmount()
  })

  it('点击发出 update:modelValue 与 change（值为选项 value）', async () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'b' } })
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([['b']])
    expect(h.emitted().change).toEqual([['b']])
    await h.setProps({ modelValue: 'b' })
    expect(input(h.container).checked).toBe(true)
    h.unmount()
  })

  it('disabled 点击不发出事件', () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'b', disabled: true } })
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('value === modelValue 时选中（is-checked + 原生 checked）', async () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a' } })
    expect(root(h.container).classList.contains('is-checked')).toBe(true)
    expect(input(h.container).checked).toBe(true)
    await h.setProps({ modelValue: 'b' })
    expect(root(h.container).classList.contains('is-checked')).toBe(false)
    expect(input(h.container).checked).toBe(false)
    h.unmount()
  })

  it('原生语义：input type=radio 承载选中态；已选中再点击不发出事件', () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a' } })
    const el = input(h.container)
    expect(el.type).toBe('radio')
    expect(el.checked).toBe(true)
    root(h.container).click()
    el.click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('Enter 键选择（组件补齐；方向键走原生同名组，浏览器验证）', () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'b' } })
    input(h.container).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    )
    expect(h.emitted()['update:modelValue']).toEqual([['b']])
    h.unmount()
  })

  it('readonly：is-readonly + aria-disabled，阻断选择但保持可聚焦（radio 不支持 aria-readonly）', async () => {
    const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'b', readonly: true } })
    const el = input(h.container)
    expect(root(h.container).classList.contains('is-readonly')).toBe(true)
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.hasAttribute('aria-readonly')).toBe(false)
    expect(el.disabled).toBe(false)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    await h.setProps({ readonly: false })
    expect(el.hasAttribute('aria-disabled')).toBe(false)
    h.unmount()
  })

  it('对齐计时器：连续变化仅保留最新一次，卸载时清理无残留回调', async () => {
    vi.useFakeTimers()
    try {
      const h = mountVapor(FitRadio, { props: { modelValue: 'a', value: 'a' } })
      await h.setProps({ modelValue: 'b' })
      await h.setProps({ modelValue: 'a' })
      expect(vi.getTimerCount()).toBe(1)
      vi.runAllTimers()
      expect(input(h.container).checked).toBe(true)
      await h.setProps({ modelValue: 'b' })
      h.unmount()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('size/status 显式属性生效并继承 ConfigProvider', async () => {
    const h = mountVapor(FitRadio, {
      props: { modelValue: 'a', value: 'a', size: 'lg', status: 'warning' },
    })
    expect(root(h.container).classList.contains('fit-radio--lg')).toBe(true)
    expect(root(h.container).classList.contains('is-warning')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitRadio, {
      props: { modelValue: 'a', value: 'a' },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm' as const) } },
    })
    expect(root(h2.container).classList.contains('fit-radio--sm')).toBe(true)
    h2.unmount()
  })

  it('FormItem 上下文：aria-describedby/aria-invalid/size 与 change 校验回报', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitRadio, {
      props: { modelValue: 'a', value: 'b' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const el = input(h.container)
    expect(el.getAttribute('aria-describedby')).toBe('err-1')
    expect(el.getAttribute('aria-invalid')).toBe('true')
    expect(root(h.container).classList.contains('fit-radio--sm')).toBe(true)
    root(h.container).click()
    expect(ctx.validate).toHaveBeenCalledWith('change')
    h.unmount()
  })

  it('defineExpose：focus/blur 操作原生 input', () => {
    const h = mountVapor(ExposeHost)
    const target = input(h.container)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(target)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(target)
    h.unmount()
  })
})

describe('FitRadioGroup', () => {
  it('渲染 div role=radiogroup，子单选框按 model 互斥勾选', async () => {
    const h = mountVapor(FitRadioGroup, {
      props: { modelValue: 'a' },
      slots: {
        default: groupItems([
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]),
      },
    })
    const group = h.container.querySelector('.fit-radio-group')
    expect(group?.tagName).toBe('DIV')
    expect(group?.getAttribute('role')).toBe('radiogroup')
    const inputs = h.container.querySelectorAll('input[type="radio"]')
    expect((inputs[0] as HTMLInputElement).checked).toBe(true)
    expect((inputs[1] as HTMLInputElement).checked).toBe(false)
    ;(h.container.querySelectorAll('label.fit-radio')[1] as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toEqual([['b']])
    expect(h.emitted().change).toEqual([['b']])
    h.unmount()
  })

  it('组内共享自动唯一 name（原生方向键互斥基础），显式 name 优先', () => {
    const slots = groupItems([{ value: 'a' }, { value: 'b' }])
    const h1 = mountVapor(FitRadioGroup, { props: { modelValue: 'a' }, slots: { default: slots } })
    const h2 = mountVapor(FitRadioGroup, { props: { modelValue: 'a' }, slots: { default: slots } })
    const name1 = input(h1.container).name
    const name2 = input(h2.container).name
    expect(name1).not.toBe('')
    expect(name1).not.toBe(name2)
    const inputs1 = h1.container.querySelectorAll('input[type="radio"]')
    expect((inputs1[1] as HTMLInputElement).name).toBe(name1)
    h1.unmount()
    h2.unmount()
    const h3 = mountVapor(FitRadioGroup, {
      props: { modelValue: 'a', name: 'custom' },
      slots: { default: groupItems([{ value: 'a' }]) },
    })
    expect(input(h3.container).name).toBe('custom')
    h3.unmount()
  })

  it('已选中项再点击不发出事件（互斥 no-op）', () => {
    const h = mountVapor(FitRadioGroup, {
      props: { modelValue: 'a' },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b' }]) },
    })
    ;(h.container.querySelector('label.fit-radio') as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('整组禁用与显式 disabled=false 覆盖（Boolean casting 回归）', () => {
    const h = mountVapor(FitRadioGroup, {
      props: { modelValue: 'a', disabled: true },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b', disabled: false }]) },
    })
    const inputs = h.container.querySelectorAll('input[type="radio"]')
    expect((inputs[0] as HTMLInputElement).disabled).toBe(true)
    expect((inputs[1] as HTMLInputElement).disabled).toBe(false)
    ;(h.container.querySelector('label.fit-radio') as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('组 size 继承与显式 props 优先', () => {
    const h = mountVapor(FitRadioGroup, {
      props: { modelValue: 'a', size: 'sm' },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b', size: 'lg' }]) },
    })
    const labels = h.container.querySelectorAll('label.fit-radio')
    expect(labels[0]?.classList.contains('fit-radio--sm')).toBe(true)
    expect(labels[1]?.classList.contains('fit-radio--lg')).toBe(true)
    h.unmount()
  })

  it('注入组上下文：独立挂载的子单选框按组 model 勾选并经 select 回报', () => {
    const select = vi.fn()
    const h = mountVapor(FitRadio, {
      props: { value: 'x' },
      provide: {
        [RADIO_GROUP_CONTEXT_KEY]: {
          model: computed(() => 'x' as const),
          size: computed(() => undefined),
          disabled: computed(() => undefined),
          name: computed(() => 'g'),
          select,
        },
      },
    })
    expect(input(h.container).checked).toBe(true)
    expect(input(h.container).name).toBe('g')
    h.unmount()
    const h2 = mountVapor(FitRadio, {
      props: { value: 'y' },
      provide: {
        [RADIO_GROUP_CONTEXT_KEY]: {
          model: computed(() => 'x' as const),
          size: computed(() => undefined),
          disabled: computed(() => undefined),
          name: computed(() => 'g'),
          select,
        },
      },
    })
    root(h2.container).click()
    expect(select).toHaveBeenCalledWith('y')
    h2.unmount()
  })
})
