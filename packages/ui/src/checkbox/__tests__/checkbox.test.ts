import { computed, createComponent } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import { CHECKBOX_GROUP_CONTEXT_KEY } from '../context'
import type { FitCheckboxValue } from '../types'
import FitCheckbox from '../checkbox.vue'
import FitCheckboxGroup from '../checkbox-group.vue'
import ExposeHost from './expose-host.vue'

function box(container: HTMLElement): HTMLInputElement {
  const el = container.querySelector('input[type="checkbox"]')
  expect(el).not.toBeNull()
  return el as HTMLInputElement
}

function root(container: HTMLElement): HTMLLabelElement {
  const el = container.querySelector('label.fit-checkbox')
  expect(el).not.toBeNull()
  return el as HTMLLabelElement
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'err-1',
    describedBy: computed(() => 'err-1'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

/** 组插槽：以 Vapor createComponent 渲染带 props 的子复选框。 */
function groupItems(items: Array<Record<string, unknown>>) {
  return () =>
    items.map((props) => {
      const raw: Record<string, () => unknown> = {}
      for (const [key, value] of Object.entries(props)) raw[key] = () => value
      return createComponent(FitCheckbox, raw, null, true)
    })
}

describe('FitCheckbox', () => {
  it('默认渲染：label 根 + 视觉隐藏原生 input + md 尺寸', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false } })
    const label = root(h.container)
    expect(label.classList.contains('fit-checkbox--md')).toBe(true)
    const input = box(h.container)
    expect(label.contains(input)).toBe(true)
    expect(input.classList.contains('fit-checkbox__input')).toBe(true)
    expect(input.checked).toBe(false)
    h.unmount()
  })

  it('label 属性与默认插槽渲染标签文本（插槽优先）', () => {
    const h = mountVapor(FitCheckbox, {
      props: { modelValue: false, label: '属性标签' },
      slots: { default: '插槽标签' },
    })
    const label = h.container.querySelector('.fit-checkbox__label')
    expect(label?.textContent).toBe('插槽标签')
    h.unmount()
    const h2 = mountVapor(FitCheckbox, { props: { modelValue: false, label: '属性标签' } })
    expect(h2.container.querySelector('.fit-checkbox__label')?.textContent).toBe('属性标签')
    h2.unmount()
  })

  it('disabled：is-disabled、aria-disabled、原生 disabled', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(root(h.container).getAttribute('aria-disabled')).toBe('true')
    expect(box(h.container).disabled).toBe(true)
    h.unmount()
  })

  it('点击发出 update:modelValue 与 change（受控回流后视觉同步）', async () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false } })
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    expect(h.emitted().change).toEqual([[true]])
    await h.setProps({ modelValue: true })
    expect(box(h.container).checked).toBe(true)
    expect(root(h.container).classList.contains('is-checked')).toBe(true)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([false])
    h.unmount()
  })

  it('disabled 点击不发出事件', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, disabled: true } })
    root(h.container).click()
    box(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('Enter 键切换（原生 checkbox 不响应 Enter，组件补齐）', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false } })
    box(h.container).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    )
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    h.unmount()
  })

  it('原生语义：input type=checkbox 承载选中态（Space 由原生 click 冒泡）', async () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: true } })
    const input = box(h.container)
    expect(input.checked).toBe(true)
    // 模拟 Space 激活产生的原生 click：冒泡到 label 统一处理且默认行为被拦截
    input.click()
    expect(h.emitted()['update:modelValue']).toEqual([[false]])
    expect(input.checked).toBe(true) // 受控：未回流前保持
    h.unmount()
  })

  it('indeterminate：is-indeterminate、原生 indeterminate、aria-checked=mixed', async () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, indeterminate: true } })
    const input = box(h.container)
    expect(root(h.container).classList.contains('is-indeterminate')).toBe(true)
    expect(input.indeterminate).toBe(true)
    expect(input.getAttribute('aria-checked')).toBe('mixed')
    await h.setProps({ indeterminate: false })
    expect(input.indeterminate).toBe(false)
    expect(input.getAttribute('aria-checked')).toBeNull()
    h.unmount()
  })

  it('border：is-bordered 状态类', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, border: true } })
    expect(root(h.container).classList.contains('is-bordered')).toBe(true)
    h.unmount()
  })

  it('trueValue/falseValue 自定义值', async () => {
    const h = mountVapor(FitCheckbox, {
      props: { modelValue: 'no', trueValue: 'yes', falseValue: 'no' },
    })
    expect(box(h.container).checked).toBe(false)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([['yes']])
    await h.setProps({ modelValue: 'yes' })
    expect(box(h.container).checked).toBe(true)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual(['no'])
    h.unmount()
  })

  it('readonly：aria-readonly、阻断切换但保持可聚焦', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, readonly: true } })
    const input = box(h.container)
    expect(input.getAttribute('aria-readonly')).toBe('true')
    expect(input.disabled).toBe(false)
    expect(root(h.container).classList.contains('is-readonly')).toBe(true)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('size/status 显式属性生效', async () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false, size: 'sm', status: 'error' } })
    const label = root(h.container)
    expect(label.classList.contains('fit-checkbox--sm')).toBe(true)
    expect(label.classList.contains('is-error')).toBe(true)
    await h.setProps({ size: 'lg', status: 'success' })
    expect(label.classList.contains('fit-checkbox--lg')).toBe(true)
    expect(label.classList.contains('is-success')).toBe(true)
    expect(label.classList.contains('is-error')).toBe(false)
    h.unmount()
  })

  it('尺寸继承 ConfigProvider（无显式 size 时）', () => {
    const h = mountVapor(FitCheckbox, {
      props: { modelValue: false },
      provide: {
        [CONFIG_CONTEXT_KEY]: { size: computed(() => 'sm' as const) },
      },
    })
    expect(root(h.container).classList.contains('fit-checkbox--sm')).toBe(true)
    h.unmount()
  })

  it('FormItem 上下文：aria-describedby/aria-invalid/size/disabled 与 change 校验回报', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitCheckbox, {
      props: { modelValue: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const input = box(h.container)
    expect(input.getAttribute('aria-describedby')).toBe('err-1')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(root(h.container).classList.contains('fit-checkbox--lg')).toBe(true)
    root(h.container).click()
    expect(ctx.validate).toHaveBeenCalledWith('change')
    h.unmount()

    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitCheckbox, {
      props: { modelValue: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(box(h2.container).disabled).toBe(true)
    root(h2.container).click()
    expect(disabledCtx.validate).not.toHaveBeenCalled()
    h2.unmount()
  })

  it('对齐计时器：连续变化仅保留最新一次，卸载时清理无残留回调', async () => {
    vi.useFakeTimers()
    try {
      const h = mountVapor(FitCheckbox, { props: { modelValue: false } })
      await h.setProps({ modelValue: true })
      await h.setProps({ modelValue: false })
      expect(vi.getTimerCount()).toBe(1)
      vi.runAllTimers()
      expect(box(h.container).checked).toBe(false)
      await h.setProps({ modelValue: true })
      h.unmount()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('defineExpose：focus/blur 操作原生 input', () => {
    const h = mountVapor(ExposeHost)
    const target = box(h.container)
    expect(document.activeElement).not.toBe(target)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(target)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(target)
    h.unmount()
  })
})

describe('FitCheckboxGroup', () => {
  it('渲染 div role=group，子复选框按数组勾选', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: ['a'] },
      slots: {
        default: groupItems([
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]),
      },
    })
    const group = h.container.querySelector('.fit-checkbox-group')
    expect(group?.tagName).toBe('DIV')
    expect(group?.getAttribute('role')).toBe('group')
    const inputs = h.container.querySelectorAll('input[type="checkbox"]')
    expect((inputs[0] as HTMLInputElement).checked).toBe(true)
    expect((inputs[1] as HTMLInputElement).checked).toBe(false)
    h.unmount()
  })

  it('点击增删选中值并发出 update:modelValue 与 change', async () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: ['a'] },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b' }]) },
    })
    const labels = h.container.querySelectorAll('label.fit-checkbox')
    ;(labels[1] as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toEqual([[['a', 'b']]])
    expect(h.emitted().change).toEqual([[['a', 'b']]])
    ;(labels[0] as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([[]])
    h.unmount()
  })

  it('value 缺省回退 label 作为组标识', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: ['选项A'] },
      slots: { default: groupItems([{ label: '选项A' }, { label: '选项B' }]) },
    })
    const inputs = h.container.querySelectorAll('input[type="checkbox"]')
    expect((inputs[0] as HTMLInputElement).checked).toBe(true)
    expect((inputs[1] as HTMLInputElement).checked).toBe(false)
    h.unmount()
  })

  it('min 截断：达到下限后取消勾选不生效', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: ['a', 'b'], min: 2 },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b' }]) },
    })
    ;(h.container.querySelector('label.fit-checkbox') as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('max 截断：达到上限后新增勾选不生效', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: ['a'], max: 1 },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b' }]) },
    })
    const labels = h.container.querySelectorAll('label.fit-checkbox')
    ;(labels[1] as HTMLLabelElement).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('整组禁用：子复选框原生 disabled 且点击不发出事件', async () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: [], disabled: true },
      slots: { default: groupItems([{ value: 'a' }]) },
    })
    expect(box(h.container).disabled).toBe(true)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    await h.setProps({ disabled: false })
    expect(box(h.container).disabled).toBe(false)
    h.unmount()
  })

  it('组 size 继承与显式 props 优先', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: [], size: 'sm' },
      slots: { default: groupItems([{ value: 'a' }, { value: 'b', size: 'lg' }]) },
    })
    const labels = h.container.querySelectorAll('label.fit-checkbox')
    expect(labels[0]?.classList.contains('fit-checkbox--sm')).toBe(true)
    expect(labels[1]?.classList.contains('fit-checkbox--lg')).toBe(true)
    h.unmount()
  })

  it('显式 disabled=false 覆盖分组禁用（Boolean casting 回归）', () => {
    const h = mountVapor(FitCheckboxGroup, {
      props: { modelValue: [], disabled: true },
      slots: { default: groupItems([{ value: 'a', disabled: false }]) },
    })
    expect(box(h.container).disabled).toBe(false)
    h.unmount()
  })

  it('注入组上下文：独立挂载的子复选框按组 model 勾选并经 toggle 回报', () => {
    const toggle = vi.fn()
    const h = mountVapor(FitCheckbox, {
      props: { value: 'x' },
      provide: {
        [CHECKBOX_GROUP_CONTEXT_KEY]: {
          model: computed<FitCheckboxValue[]>(() => ['x']),
          size: computed(() => undefined),
          disabled: computed(() => false),
          toggle,
        },
      },
    })
    expect(box(h.container).checked).toBe(true)
    root(h.container).click()
    expect(toggle).toHaveBeenCalledWith('x')
    h.unmount()
  })
})

describe('FitCheckbox 边界补充（E02）', () => {
  it('无 value/label 时组标识回退空串，独立使用可正常切换', () => {
    const h = mountVapor(FitCheckbox, { props: { modelValue: false } })
    expect(root(h.container).classList.contains('fit-checkbox--md')).toBe(true)
    root(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    h.unmount()
  })
})
