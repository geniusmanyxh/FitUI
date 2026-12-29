import { computed, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY } from '../../form/context'
import FitSelect from '../select.vue'
import SelectExposeHost from './select-expose-host.vue'
import type { FitSelectOption } from '../types'
import {
  cleanupDropdowns,
  click,
  combobox,
  formItemContext,
  isOpen,
  key,
  type,
} from './select-test-utils'

const options: FitSelectOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' },
]

afterEach(() => {
  cleanupDropdowns()
})

describe('FitSelect 只读', () => {
  it('readonly：可聚焦查看、不可打开、隐藏清空按钮', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, readonly: true, clearable: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    expect(root.classList.contains('is-readonly')).toBe(true)
    const cb = combobox(h)
    expect(cb.getAttribute('tabindex')).toBe('0')
    expect(cb.getAttribute('aria-readonly')).toBe('true')
    expect(cb.getAttribute('aria-disabled')).toBeNull()
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('选项1')
    click(cb)
    await nextTick()
    expect(isOpen()).toBe(false)
    key(cb, 'ArrowDown')
    key(cb, 'Enter')
    key(cb, ' ')
    await nextTick()
    expect(isOpen()).toBe(false)
    root.dispatchEvent(new MouseEvent('mouseenter'))
    cb.dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    expect(root.querySelector('.fit-select__clear')).toBeNull()
    h.unmount()
  })

  it('readonly 多选：标签关闭按钮隐藏，点击不展开', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: ['1', '2'], options, multiple: true, readonly: true },
    })
    expect(h.container.querySelectorAll('.fit-select__tag')).toHaveLength(2)
    expect(h.container.querySelectorAll('.fit-select__tag-close')).toHaveLength(0)
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('readonly + filterable：输入框只读、不可输入/打开', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, filterable: true, readonly: true },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    expect(input.hasAttribute('readonly')).toBe(true)
    expect(input.getAttribute('aria-readonly')).toBe('true')
    expect(input.value).toBe('选项1')
    click(input)
    await nextTick()
    expect(isOpen()).toBe(false)
    type(input, '选项2')
    await nextTick()
    expect(isOpen()).toBe(false)
    expect(h.emitted().search).toBeUndefined()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('readonly 下 expose clear 不发出事件', () => {
    const h = mountVapor(SelectExposeHost, {
      props: { modelValue: '1', options, readonly: true },
    })
    click(h.container.querySelector('.clear-trigger')!)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().clear).toBeUndefined()
    h.unmount()
  })

  it('FormItem readonly 上下文继承与显式 prop 覆盖', async () => {
    const ctx = formItemContext({ readonly: computed(() => true) })
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, clearable: true },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    expect(root.classList.contains('is-readonly')).toBe(true)
    expect(combobox(h).getAttribute('aria-readonly')).toBe('true')
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(false)
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(root.querySelector('.fit-select__clear')).toBeNull()
    h.unmount()

    const explicit = mountVapor(FitSelect, {
      props: { modelValue: '1', options, readonly: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(explicit.container.querySelector('.fit-select.is-readonly')).toBeNull()
    click(combobox(explicit))
    await nextTick()
    expect(isOpen()).toBe(true)
    explicit.unmount()
  })

  it('readonly 动态切换：置真时关闭已打开浮层，置假后恢复可打开', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options, readonly: false },
    })
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(true)
    await h.setProps({ readonly: true })
    expect(isOpen()).toBe(false)
    expect(h.container.querySelector('.fit-select.is-readonly')).not.toBeNull()
    await h.setProps({ readonly: false })
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(true)
    h.unmount()
  })

  it('readonly 聚焦时也不显示清空按钮', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, readonly: true, clearable: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    combobox(h).dispatchEvent(new FocusEvent('focus'))
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(root.querySelector('.fit-select__clear')).toBeNull()
    h.unmount()
  })
})
