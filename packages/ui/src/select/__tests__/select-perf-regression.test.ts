import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSelect from '../select.vue'
import type { FitSelectOption } from '../types'
import { cleanupDropdowns, combobox, el, key, optionEls } from './select-test-utils'

// C16 性能回归守卫：未提供 #option 插槽时，选项不得为每个条目创建依赖 activeIndex 的插槽 props
// 求值（旧实现每次 ArrowDown 触发 N 个 slot-props effect 重跑）。用 value getter 计数观测
// 键盘导航期间每个选项的选中态求值次数。

function countingOptions(count: number) {
  const reads: number[] = []
  const options: FitSelectOption[] = []
  for (let i = 0; i < count; i++) {
    reads.push(0)
    const value = String(i + 1)
    const option = { label: `选项${i + 1}` } as FitSelectOption
    Object.defineProperty(option, 'value', {
      enumerable: true,
      get() {
        reads[i] = (reads[i] ?? 0) + 1
        return value
      },
    })
    options.push(option)
  }
  return { options, reads }
}

function optionAttrs(): string[] {
  return optionEls().map((node) =>
    Array.from(node.attributes)
      .map((attr) => `${attr.name}=${attr.value.replace(/fit-select-listbox-\d+/g, 'listbox')}`)
      .join(' '),
  )
}

afterEach(() => {
  cleanupDropdowns()
})

describe('FitSelect 默认路径不依赖 activeIndex 的插槽 props', () => {
  it('无 #option 插槽：ArrowDown 移动活动项时每个选项至多求值两次选中态', async () => {
    const { options, reads } = countingOptions(50)
    const h = mountVapor(FitSelect, { props: { modelValue: '1', options } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-expanded')).toBe('true')
    reads.fill(0)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    // 默认路径仅 optionClass 与 aria-selected 各求值一次；旧实现额外为插槽 props 求值一次（3 次）
    expect(Math.max(...reads)).toBeLessThanOrEqual(2)
    expect(reads.every((count) => count <= 2)).toBe(true)
    h.unmount()
  })

  it('无 #option 插槽：选项文本直接渲染且不含插槽出口注释锚点', async () => {
    const { options } = countingOptions(20)
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    key(combobox(h), 'ArrowDown')
    await nextTick()
    const els = optionEls()
    expect(els).toHaveLength(20)
    expect(els[0]!.textContent).toBe('选项1')
    for (const node of els) {
      expect(node.querySelectorAll('*')).toHaveLength(0)
      expect(node.childNodes).toHaveLength(1)
      expect(node.firstChild?.nodeType).toBe(Node.TEXT_NODE)
    }
    h.unmount()
  })

  it('有/无 #option 插槽两条分支的选项属性与无障碍契约一致', async () => {
    const options: FitSelectOption[] = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2', disabled: true },
      { value: '3', label: '选项3' },
    ]
    const plain = mountVapor(FitSelect, { props: { modelValue: '1', options } })
    key(combobox(plain), 'ArrowDown')
    await nextTick()
    key(combobox(plain), 'ArrowDown')
    await nextTick()
    const plainAttrs = optionAttrs()
    plain.unmount()
    cleanupDropdowns()

    const slotted = mountVapor(FitSelect, {
      props: { modelValue: '1', options },
      slots: {
        option: (p?: unknown) => {
          const { option } = p as { option: FitSelectOption }
          return el('span', option.label)
        },
      },
    })
    key(combobox(slotted), 'ArrowDown')
    await nextTick()
    key(combobox(slotted), 'ArrowDown')
    await nextTick()
    const slottedAttrs = optionAttrs()
    slotted.unmount()
    expect(slottedAttrs).toEqual(plainAttrs)
  })
})
