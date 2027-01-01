import { computed, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY } from '../../form/context'
import FitSelect from '../select.vue'
import SelectExposeHost from './select-expose-host.vue'
import type { FitSelectOption } from '../types'

const options: FitSelectOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' },
]

function combobox(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('[role="combobox"]')
  expect(el).not.toBeNull()
  return el!
}

function dropdown(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-select__dropdown')
  expect(el).not.toBeNull()
  return el!
}

function isOpen(): boolean {
  return dropdown().style.display !== 'none'
}

function optionEls(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.fit-select__option'))
}

function click(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

function key(el: HTMLElement | Document, k: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

function type(input: HTMLInputElement, value: string): void {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function darkConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => 'md' as const),
      teleportProps: computed(() => ({
        'data-fit-theme': 'dark' as const,
        style: { '--fit-color-primary': '#123456' },
      })),
    },
  }
}

function formItemContext(overrides: Record<string, unknown> = {}) {
  return {
    errorId: 'fit-form-item-error-test',
    describedBy: computed(() => 'fit-form-item-error-test'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  document.querySelectorAll('.fit-select__dropdown').forEach((el) => el.remove())
})

describe('FitSelect', () => {
  it('默认渲染：根节点 + md 尺寸档（旧用例1 对照，medium→md）', () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const root = h.container.querySelector('.fit-select')
    expect(root).not.toBeNull()
    expect(root!.classList.contains('fit-select--md')).toBe(true)
    // 占位文本默认「请选择」
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('请选择')
    h.unmount()
  })

  it('单选 v-model：点击选项发出 update:modelValue 与 change 并关闭（旧用例2 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(true)
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([['1']])
    expect(h.emitted().change).toEqual([['1']])
    expect(h.emitted()['visible-change']).toEqual([[true], [false]])
    await nextTick()
    expect(isOpen()).toBe(false)
    // 受控回流后展示选中 label
    await h.setProps({ modelValue: '1' })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('选项1')
    h.unmount()
  })

  it('多选 v-model：逐次追加且浮层保持打开（旧用例3 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: [], options, multiple: true } })
    click(combobox(h))
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([[['1']]])
    await h.setProps({ modelValue: ['1'] })
    click(optionEls()[1]!)
    expect(h.emitted()['update:modelValue']![1]).toEqual([['1', '2']])
    await nextTick()
    expect(isOpen()).toBe(true)
    h.unmount()
  })

  it('多选：再次点击已选选项取消选中', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: ['1', '2'], options, multiple: true } })
    click(combobox(h))
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([[['2']]])
    expect(h.emitted().change).toEqual([[['2']]])
    h.unmount()
  })

  it('尺寸类：sm/lg（旧用例4 对照，small/large→sm/lg）', () => {
    const sm = mountVapor(FitSelect, { props: { modelValue: '', options, size: 'sm' } })
    expect(sm.container.querySelector('.fit-select--sm')).not.toBeNull()
    sm.unmount()
    const lg = mountVapor(FitSelect, { props: { modelValue: '', options, size: 'lg' } })
    expect(lg.container.querySelector('.fit-select--lg')).not.toBeNull()
    lg.unmount()
  })

  it('禁用：is-disabled 类且点击不展开（旧用例5 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, disabled: true } })
    expect(h.container.querySelector('.fit-select.is-disabled')).not.toBeNull()
    expect(combobox(h).getAttribute('aria-disabled')).toBe('true')
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('可清空：悬停显示清空按钮，点击发出 clear 并置空（旧用例6 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '1', options, clearable: true } })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    expect(root.querySelector('.fit-select__clear')).toBeNull()
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    const clearBtn = root.querySelector<HTMLElement>('.fit-select__clear')
    expect(clearBtn).not.toBeNull()
    expect(clearBtn!.getAttribute('aria-label')).toBe('清空')
    click(clearBtn!)
    expect(h.emitted().clear).toEqual([[]])
    expect(h.emitted()['update:modelValue']).toEqual([['']])
    expect(h.emitted().change).toEqual([['']])
    h.unmount()
  })

  it('多选清空：置为空数组', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: ['1'], options, multiple: true, clearable: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    root.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    click(root.querySelector<HTMLElement>('.fit-select__clear')!)
    expect(h.emitted()['update:modelValue']).toEqual([[[]]])
    h.unmount()
  })

  it('可搜索：内嵌输入框存在，输入按 label 过滤（旧用例7 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    const input = h.container.querySelector<HTMLInputElement>('input.fit-select__input')
    expect(input).not.toBeNull()
    expect(input!.getAttribute('role')).toBe('combobox')
    expect(input!.getAttribute('aria-autocomplete')).toBe('list')
    click(combobox(h))
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    type(input!, '选项2')
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项2')
    // 无匹配提示
    type(input!, 'zzz')
    await nextTick()
    expect(optionEls()).toHaveLength(0)
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('无匹配数据')
    h.unmount()
  })

  it('无数据提示：options 为空展示 noDataText', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: [] } })
    click(combobox(h))
    await nextTick()
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('暂无数据')
    h.unmount()
  })

  it('自定义 filterMethod 优先于默认过滤', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '',
        options,
        filterable: true,
        filterMethod: (query: string, option: FitSelectOption) => option.value === query,
      },
    })
    click(combobox(h))
    await nextTick()
    type(h.container.querySelector<HTMLInputElement>('.fit-select__input')!, '3')
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项3')
    h.unmount()
  })

  it('IME：composition 期间不过滤，compositionend 一次性提交', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    click(combobox(h))
    await nextTick()
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    type(input, 'xuan')
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    type(input, '选项1')
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    input.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项1')
    h.unmount()
  })

  it('IME：组合期 Enter 不选中不关闭浮层，组合结束后 Enter 恢复选中', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    click(combobox(h))
    await nextTick()
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    type(input, 'xuan')
    await nextTick()
    // 真实 IME 确认回车：keydown Enter 携带 isComposing=true（keyCode 229）
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    })
    input.dispatchEvent(enter)
    await nextTick()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(isOpen()).toBe(true)
    // 不得 preventDefault 干预 IME 组合确认
    expect(enter.defaultPrevented).toBe(false)
    // 组合结束一次性提交过滤后，Enter 恢复正常选中
    type(input, '选项1')
    input.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    key(input, 'Enter')
    expect(h.emitted()['update:modelValue']).toEqual([['1']])
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('IME：event.isComposing=true 的 Enter 不选中（无 compositionstart 的 229 场景）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    click(combobox(h))
    await nextTick()
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    })
    input.dispatchEvent(enter)
    await nextTick()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(isOpen()).toBe(true)
    expect(enter.defaultPrevented).toBe(false)
    h.unmount()
  })

  it('IME：组合期 Esc 不关闭浮层（Esc 经全局栈路径），组合结束后 Esc 恢复关闭', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    click(combobox(h))
    await nextTick()
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    type(input, 'xuan')
    await nextTick()
    // IME 取消候选的 Esc：经 useEscapeStack 文档级监听，不得关闭浮层
    const esc = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    })
    input.dispatchEvent(esc)
    await nextTick()
    expect(isOpen()).toBe(true)
    // 组合结束后 Esc 恢复正常关闭
    input.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('移除标签：点击标签关闭按钮发出 update 与 remove-tag（旧用例8 对照）', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: ['1', '2'], options, multiple: true },
    })
    const tags = h.container.querySelectorAll('.fit-select__tag')
    expect(tags).toHaveLength(2)
    const close = tags[0]!.querySelector<HTMLElement>('.fit-select__tag-close')!
    expect(close.getAttribute('aria-label')).toBe('移除 选项1')
    click(close)
    expect(h.emitted()['update:modelValue']).toEqual([[['2']]])
    expect(h.emitted()['remove-tag']).toEqual([['1']])
    h.unmount()
  })

  it('multipleLimit：超限不截断已选值，且阻止继续新增（旧用例9 对照）', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: ['1', '2', '3'], options, multiple: true, multipleLimit: 2 },
    })
    expect(h.container.querySelectorAll('.fit-select__tag')).toHaveLength(3)
    h.unmount()

    const h2 = mountVapor(FitSelect, {
      props: { modelValue: ['1', '2'], options, multiple: true, multipleLimit: 2 },
    })
    click(combobox(h2))
    await nextTick()
    click(optionEls()[2]!)
    expect(h2.emitted()['update:modelValue']).toBeUndefined()
    // 已选项仍可取消
    click(optionEls()[0]!)
    expect(h2.emitted()['update:modelValue']).toEqual([[['2']]])
    h2.unmount()
  })

  it('禁用选项：点击不更新值且 aria-disabled 标注（旧用例10 对照）', async () => {
    const disabledOptions: FitSelectOption[] = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2', disabled: true },
    ]
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: disabledOptions } })
    click(combobox(h))
    await nextTick()
    expect(optionEls()[1]!.getAttribute('aria-disabled')).toBe('true')
    click(optionEls()[1]!)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('分组选项：分组标题不可选，子选项正常选中（旧用例11 对照）', async () => {
    const grouped: FitSelectOption[] = [
      {
        value: 'group-1',
        label: '分组1',
        children: [
          { value: '1', label: '选项1' },
          { value: '2', label: '选项2' },
        ],
      },
      { value: 'group-2', label: '分组2', children: [{ value: '3', label: '选项3' }] },
    ]
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: grouped } })
    click(combobox(h))
    await nextTick()
    const groups = document.querySelectorAll('.fit-select__group')
    expect(groups).toHaveLength(2)
    expect(groups[0]!.getAttribute('role')).toBe('group')
    expect(groups[0]!.querySelector('.fit-select__group-title')!.textContent).toBe('分组1')
    expect(optionEls()).toHaveLength(3)
    click(optionEls()[2]!)
    expect(h.emitted()['update:modelValue']).toEqual([['3']])
    h.unmount()
  })

  it('分组过滤：仅保留命中子选项的分组', async () => {
    const grouped: FitSelectOption[] = [
      { value: 'g1', label: '分组1', children: [{ value: '1', label: '苹果' }] },
      { value: 'g2', label: '分组2', children: [{ value: '2', label: '香蕉' }] },
    ]
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: grouped, filterable: true },
    })
    click(combobox(h))
    await nextTick()
    type(h.container.querySelector<HTMLInputElement>('.fit-select__input')!, '香蕉')
    await nextTick()
    expect(document.querySelectorAll('.fit-select__group')).toHaveLength(1)
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('香蕉')
    h.unmount()
  })

  it('键盘：ArrowDown 展开并移动 active、Enter 选中、Esc 关闭（旧用例12 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    // 展开即高亮首个可用选项
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    key(cb, 'Enter')
    expect(h.emitted()['update:modelValue']).toEqual([['2']])
    await nextTick()
    expect(isOpen()).toBe(false)
    // Esc 关闭
    key(cb, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('键盘：ArrowUp/Home/End 循环并跳过禁用项', async () => {
    const opts: FitSelectOption[] = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2', disabled: true },
      { value: '3', label: '选项3' },
    ]
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: opts } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    // 首个 → 跳过禁用 → 末项
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[2]!.id)
    // 循环回首个
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(cb, 'ArrowUp')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[2]!.id)
    key(cb, 'Home')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(cb, 'End')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[2]!.id)
    h.unmount()
  })

  it('键盘：展开时 active 初始定位到已选项', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '3', options } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[2]!.id)
    h.unmount()
  })

  it('focus/blur 事件（旧用例13 对照）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    input.dispatchEvent(new FocusEvent('focus'))
    expect(h.emitted().focus).toHaveLength(1)
    input.dispatchEvent(new FocusEvent('blur'))
    expect(h.emitted().blur).toHaveLength(1)
    h.unmount()
  })

  it('ARIA：combobox/listbox/option 语义与 aria-expanded/controls/selected', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '1', options } })
    const cb = combobox(h)
    expect(cb.getAttribute('aria-haspopup')).toBe('listbox')
    expect(cb.getAttribute('aria-expanded')).toBe('false')
    const listboxId = cb.getAttribute('aria-controls')!
    expect(listboxId).toMatch(/^fit-select-listbox-\d+$/)
    click(cb)
    await nextTick()
    expect(cb.getAttribute('aria-expanded')).toBe('true')
    const listbox = document.getElementById(listboxId)!
    expect(listbox.getAttribute('role')).toBe('listbox')
    const opts = optionEls()
    expect(opts[0]!.getAttribute('role')).toBe('option')
    expect(opts[0]!.getAttribute('aria-selected')).toBe('true')
    expect(opts[1]!.getAttribute('aria-selected')).toBe('false')
    h.unmount()
  })

  it('ARIA：多选 listbox 标注 aria-multiselectable', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: [], options, multiple: true } })
    click(combobox(h))
    await nextTick()
    const listbox = document.querySelector('[role="listbox"]')!
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    h.unmount()
  })

  it('id 属性响应式更新（与 Input 显式 id 优先 O-2 行为一致）', async () => {
    const h = mountVapor(FitSelect, { props: { id: 'sel-a', options } })
    expect(combobox(h).id).toBe('sel-a')
    await h.setProps({ id: 'sel-b' })
    await nextTick()
    expect(combobox(h).id).toBe('sel-b')
    h.unmount()
  })

  it('外部点击关闭；Tab 关闭', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const cb = combobox(h)
    click(cb)
    await nextTick()
    expect(isOpen()).toBe(true)
    click(document.body)
    await nextTick()
    expect(isOpen()).toBe(false)
    // Tab 关闭
    key(cb, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    key(cb, 'Tab')
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('关闭后焦点还原：焦点回落 body 时还原到组合框；焦点在他处时不抢占', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const cb = combobox(h)
    cb.focus()
    click(cb)
    await nextTick()
    cb.blur()
    expect(document.activeElement).toBe(document.body)
    key(document, 'Escape')
    await nextTick()
    expect(document.activeElement).toBe(cb)
    // 焦点在外部输入框时外部点击关闭不抢占
    const foreign = document.createElement('input')
    document.body.appendChild(foreign)
    click(cb)
    await nextTick()
    foreign.focus()
    click(document.body)
    await nextTick()
    expect(document.activeElement).toBe(foreign)
    foreign.remove()
    h.unmount()
  })

  it('单选重复选择同值：不重复发出 change，仅关闭', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '1', options } })
    click(combobox(h))
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().change).toBeUndefined()
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('Teleport 浮层继承局部主题（teleportProps + 定位样式合并）', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options },
      provide: darkConfig(),
    })
    click(combobox(h))
    await nextTick()
    const panel = dropdown()
    expect(panel.getAttribute('data-fit-theme')).toBe('dark')
    expect(panel.style.getPropertyValue('--fit-color-primary')).toBe('#123456')
    expect(panel.style.position).toBe('fixed')
    h.unmount()
  })

  it('teleport=false 内联渲染：absolute 定位且不绑主题属性', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options, teleport: false },
      provide: darkConfig(),
    })
    click(combobox(h))
    await nextTick()
    const panel = h.container.querySelector<HTMLElement>('.fit-select__dropdown')!
    expect(panel.style.position).toBe('absolute')
    expect(panel.classList.contains('is-inline')).toBe(true)
    expect(panel.getAttribute('data-fit-theme')).toBeNull()
    h.unmount()
  })

  it('表单上下文：size/status/disabled 继承与 aria-invalid/describedby 合并', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options, describedBy: 'hint-1' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    expect(h.container.querySelector('.fit-select--lg.is-error')).not.toBeNull()
    const cb = combobox(h)
    expect(cb.getAttribute('aria-invalid')).toBe('true')
    expect(cb.getAttribute('aria-describedby')).toBe('hint-1 fit-form-item-error-test')
    // 显式 props 优先于上下文
    await h.setProps({ size: 'sm' })
    expect(h.container.querySelector('.fit-select--sm')).not.toBeNull()
    h.unmount()

    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitSelect, {
      props: { modelValue: '', options },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(h2.container.querySelector('.fit-select.is-disabled')).not.toBeNull()
    h2.unmount()
  })

  it('表单校验：选择回报 change、失焦回报 blur；validateEvent=false 关闭', async () => {
    const ctx = formItemContext()
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options, filterable: true },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    click(combobox(h))
    await nextTick()
    click(optionEls()[0]!)
    expect(ctx.validate).toHaveBeenCalledWith('change')
    h.container
      .querySelector<HTMLInputElement>('.fit-select__input')!
      .dispatchEvent(new FocusEvent('blur'))
    expect(ctx.validate).toHaveBeenCalledWith('blur')
    h.unmount()

    const ctx2 = formItemContext()
    const h2 = mountVapor(FitSelect, {
      props: { modelValue: '', options, validateEvent: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx2 },
    })
    click(combobox(h2))
    await nextTick()
    click(optionEls()[0]!)
    expect(ctx2.validate).not.toHaveBeenCalled()
    h2.unmount()
  })

  it('name 渲染 hidden input 承载表单值', () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '1', options, name: 'city' } })
    const hidden = h.container.querySelector<HTMLInputElement>('input[type="hidden"]')!
    expect(hidden.name).toBe('city')
    expect(hidden.value).toBe('1')
    h.unmount()
  })

  it('禁用中途置真：浮层随之关闭', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, disabled: false } })
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(true)
    await h.setProps({ disabled: true })
    expect(isOpen()).toBe(false)
    h.unmount()
  })
})

describe('FitSelect 键盘/搜索/异步状态（补充）', () => {
  it('键盘：关闭态 ArrowUp/Enter 展开；Space 非搜索态切换开合；搜索态 Space 不拦截', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const cb = combobox(h)
    key(cb, 'ArrowUp')
    await nextTick()
    expect(isOpen()).toBe(true)
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    key(cb, 'Enter')
    await nextTick()
    expect(isOpen()).toBe(true)
    const space = key(cb, ' ')
    expect(space.defaultPrevented).toBe(true)
    await nextTick()
    expect(isOpen()).toBe(false)
    key(cb, ' ')
    await nextTick()
    expect(isOpen()).toBe(true)
    key(document, 'Escape')
    await nextTick()
    const home = key(cb, 'Home')
    const end = key(cb, 'End')
    const tab = key(cb, 'Tab')
    expect(home.defaultPrevented).toBe(false)
    expect(end.defaultPrevented).toBe(false)
    expect(tab.defaultPrevented).toBe(false)
    expect(isOpen()).toBe(false)
    key(cb, 'a')
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()

    const f = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    const input = f.container.querySelector<HTMLInputElement>('.fit-select__input')!
    const spaceFilter = key(input, ' ')
    expect(spaceFilter.defaultPrevented).toBe(false)
    await nextTick()
    expect(isOpen()).toBe(false)
    f.unmount()
  })

  it('键盘：禁用态忽略按键；全禁用选项时方向键/Home/End/Enter 安全无操作', async () => {
    const disabled = mountVapor(FitSelect, { props: { modelValue: '', options, disabled: true } })
    key(combobox(disabled), 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(false)
    disabled.unmount()

    const allDisabled: FitSelectOption[] = [
      { value: '1', label: '一', disabled: true },
      { value: '2', label: '二', disabled: true },
    ]
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: allDisabled } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(cb.getAttribute('aria-activedescendant')).toBeNull()
    key(cb, 'ArrowDown')
    key(cb, 'ArrowUp')
    key(cb, 'Home')
    key(cb, 'End')
    key(cb, 'Enter')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()

    const empty = mountVapor(FitSelect, { props: { modelValue: '', options: [] } })
    const cb2 = combobox(empty)
    key(cb2, 'ArrowDown')
    await nextTick()
    key(cb2, 'Enter')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(empty.emitted()['update:modelValue']).toBeUndefined()
    empty.unmount()
  })

  it('键盘：active 落在禁用项时方向键回到可用项（pos<0 双向）', async () => {
    const opts: FitSelectOption[] = [
      { value: '1', label: '一' },
      { value: '2', label: '二', disabled: true },
      { value: '3', label: '三' },
    ]
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: opts } })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    optionEls()[1]!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    optionEls()[1]!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    key(cb, 'ArrowUp')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[2]!.id)
    h.unmount()
  })

  it('搜索：输入即展开并过滤；再次点击已展开的搜索框保持展开并聚焦输入', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    type(input, '选项3')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项3')
    click(combobox(h))
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(document.activeElement).toBe(input)
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    click(combobox(h))
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    h.unmount()
  })

  it('搜索：大小写不敏感、自定义 noMatchText、分组内禁用子项 aria 标注与选中态', async () => {
    const grouped: FitSelectOption[] = [
      {
        value: 'g1',
        label: '水果',
        children: [
          { value: '1', label: 'Apple' },
          { value: '2', label: 'Banana', disabled: true },
        ],
      },
    ]
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '1',
        options: grouped,
        filterable: true,
        noMatchText: '没有匹配项',
      },
    })
    click(combobox(h))
    await nextTick()
    const opts = optionEls()
    expect(opts[0]!.getAttribute('aria-selected')).toBe('true')
    expect(opts[1]!.getAttribute('aria-disabled')).toBe('true')
    type(h.container.querySelector<HTMLInputElement>('.fit-select__input')!, 'apple')
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('Apple')
    type(h.container.querySelector<HTMLInputElement>('.fit-select__input')!, 'zzz')
    await nextTick()
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('没有匹配项')
    h.unmount()
  })

  it('多选：非数组 modelValue 回退空集合；未知值标签回退 String(value)；隐藏域 join', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, multiple: true, name: 'tags' },
    })
    expect(h.container.querySelectorAll('.fit-select__tag')).toHaveLength(0)
    expect(h.container.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('1')
    await h.setProps({ modelValue: ['1', 'missing'] })
    const tags = h.container.querySelectorAll('.fit-select__tag')
    expect(tags).toHaveLength(2)
    expect(tags[1]!.textContent).toContain('missing')
    expect(h.container.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe(
      '1,missing',
    )
    const f = mountVapor(FitSelect, {
      props: {
        modelValue: ['1'],
        options,
        multiple: true,
        filterable: true,
        placeholder: '请选择',
      },
    })
    expect(f.container.querySelector<HTMLInputElement>('.fit-select__input')!.placeholder).toBe('')
    await f.setProps({ modelValue: [] })
    expect(f.container.querySelector<HTMLInputElement>('.fit-select__input')!.placeholder).toBe(
      '请选择',
    )
    f.unmount()
    h.unmount()
  })

  it('异步状态：打开后 options/modelValue 异步更新同步到浮层与展示', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: [] } })
    click(combobox(h))
    await nextTick()
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('暂无数据')
    await h.setProps({ options })
    expect(optionEls()).toHaveLength(3)
    expect(document.querySelector('.fit-select__empty')).toBeNull()
    await h.setProps({ modelValue: '1' })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('选项1')
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    key(cb, 'Enter')
    expect(h.emitted()['update:modelValue']).toEqual([['2']])
    h.unmount()
  })

  it('异步状态：搜索中 options 异步更新后过滤结果重算', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options: [], filterable: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    type(input, '新')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(optionEls()).toHaveLength(0)
    await h.setProps({
      options: [
        { value: 'n1', label: '新选项一' },
        { value: 'o1', label: '旧选项' },
      ],
    })
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('新选项一')
    h.unmount()
  })

  it('浮层宽度：打开后按触发器宽度设置 minWidth', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    Object.defineProperty(root, 'offsetWidth', { value: 180, configurable: true })
    click(combobox(h))
    await nextTick()
    await nextTick()
    expect(dropdown().style.minWidth).toBe('180px')
    h.unmount()
  })

  it('关闭态 Esc/外部点击/禁用切换不产生副作用；disabled 置真再置假', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, disabled: false } })
    key(document, 'Escape')
    click(document.body)
    await nextTick()
    expect(h.emitted()['visible-change']).toBeUndefined()
    await h.setProps({ disabled: true })
    await h.setProps({ disabled: false })
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('aria-required/label/id 与 status 状态类；size 回退 md', () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '',
        options,
        required: true,
        label: '城市',
        id: 'city-select',
        status: 'success',
      },
    })
    const cb = combobox(h)
    expect(cb.getAttribute('aria-required')).toBe('true')
    expect(cb.getAttribute('aria-label')).toBe('城市')
    expect(cb.id).toBe('city-select')
    expect(h.container.querySelector('.fit-select.is-success')).not.toBeNull()
    h.unmount()
    const fallback = mountVapor(FitSelect, {
      props: { modelValue: '', options },
      provide: {
        [CONFIG_CONTEXT_KEY]: {
          size: computed(() => undefined),
          teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
        },
      },
    })
    expect(fallback.container.querySelector('.fit-select--md')).not.toBeNull()
    fallback.unmount()
  })

  it('defineExpose：focus/blur/clear 在搜索与非搜索模式均生效', async () => {
    const h = mountVapor(SelectExposeHost, { props: { modelValue: '1', options } })
    click(h.container.querySelector('.focus-trigger') as HTMLElement)
    expect(document.activeElement).toBe(combobox(h))
    click(h.container.querySelector('.blur-trigger') as HTMLElement)
    expect(document.activeElement).not.toBe(combobox(h))
    click(h.container.querySelector('.clear-trigger') as HTMLElement)
    expect(h.emitted()['update:modelValue']).toEqual([['']])
    expect(h.emitted().clear).toEqual([[]])
    h.unmount()

    const f = mountVapor(SelectExposeHost, {
      props: { modelValue: '1', options, filterable: true },
    })
    const input = f.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(f.container.querySelector('.focus-trigger') as HTMLElement)
    expect(document.activeElement).toBe(input)
    click(f.container.querySelector('.blur-trigger') as HTMLElement)
    expect(document.activeElement).not.toBe(input)
    f.unmount()
  })

  it('defineExpose clear：禁用（含 FormItem 上下文禁用）时忽略，与 DatePicker/TimePicker locked 防护一致', async () => {
    const h = mountVapor(SelectExposeHost, {
      props: { modelValue: '1', options, disabled: true },
    })
    click(h.container.querySelector('.clear-trigger') as HTMLElement)
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().clear).toBeUndefined()
    h.unmount()
  })

  it('焦点还原：焦点在浮层内时关闭还原到打开前元素；activeElement 非 HTMLElement 不报错', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options } })
    const cb = combobox(h)
    cb.focus()
    click(cb)
    await nextTick()
    const opt = optionEls()[0]!
    opt.setAttribute('tabindex', '-1')
    opt.focus()
    expect(document.activeElement).toBe(opt)
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(cb)
    h.unmount()

    Object.defineProperty(document, 'activeElement', { get: () => null, configurable: true })
    try {
      const h2 = mountVapor(FitSelect, { props: { modelValue: '', options } })
      click(combobox(h2))
      await nextTick()
      key(document, 'Escape')
      await nextTick()
      expect(isOpen()).toBe(false)
      h2.unmount()
    } finally {
      delete (document as unknown as { activeElement?: unknown }).activeElement
    }
  })
})
