import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSelect from '../select.vue'
import SelectVirtualSlotsHost from './select-virtual-slots-host.vue'
import type { FitSelectOption } from '../types'
import {
  cleanupDropdowns,
  click,
  combobox,
  isOpen,
  key,
  optionEls,
  type,
} from './select-test-utils'

const options10000: FitSelectOption[] = Array.from({ length: 10000 }, (_, index) => ({
  value: index + 1,
  label: `选项 ${index + 1}`,
}))

const grouped: FitSelectOption[] = [
  {
    value: 'g1',
    label: '分组1',
    children: [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2' },
    ],
  },
  {
    value: 'g2',
    label: '分组2',
    children: [{ value: '3', label: '选项3' }],
  },
]

function listbox(): HTMLElement {
  const node = document.querySelector<HTMLElement>('.fit-select__listbox')
  expect(node).not.toBeNull()
  return node!
}

function spacers(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.fit-select__spacer'))
}

function scrollTo(node: HTMLElement, top: number): void {
  node.scrollTop = top
  node.dispatchEvent(new Event('scroll'))
}

afterEach(() => {
  cleanupDropdowns()
  vi.restoreAllMocks()
})

describe('FitSelect 虚拟滚动', () => {
  it('仅渲染可视区 + overscan，滚动更新窗口与上下占位高度', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 32 },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    expect(root.classList.contains('is-virtual')).toBe(true)
    expect(root.style.getPropertyValue('--_fit-select-option-height')).toBe('32px')
    click(combobox(h))
    await nextTick()
    expect(listbox().style.height).toBe('264px')
    expect(optionEls()).toHaveLength(12)
    expect(optionEls()[0]!.textContent).toBe('选项 1')
    expect(optionEls()[11]!.textContent).toBe('选项 12')
    expect(spacers()).toHaveLength(1)
    expect(spacers()[0]!.style.height).toBe('319616px')

    scrollTo(listbox(), 3200)
    await nextTick()
    expect(optionEls()).toHaveLength(15)
    expect(optionEls()[0]!.textContent).toBe('选项 98')
    expect(optionEls()[14]!.textContent).toBe('选项 112')
    expect(spacers()).toHaveLength(2)
    expect(spacers()[0]!.style.height).toBe('3104px')
    expect(spacers()[1]!.style.height).toBe('316416px')
    // active 项滚出渲染窗口时不输出悬空 aria-activedescendant
    expect(combobox(h).getAttribute('aria-activedescendant')).toBeNull()

    scrollTo(listbox(), 319736)
    await nextTick()
    expect(optionEls()).toHaveLength(12)
    expect(optionEls()[0]!.textContent).toBe('选项 9989')
    expect(optionEls()[11]!.textContent).toBe('选项 10000')
    expect(spacers()).toHaveLength(1)
    expect(spacers()[0]!.style.height).toBe('319616px')

    scrollTo(listbox(), 999999)
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项 10000')
    h.unmount()
  })

  it('默认 optionHeight=32；自定义 optionHeight 生效', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-select')!
    expect(root.style.getPropertyValue('--_fit-select-option-height')).toBe('32px')
    click(combobox(h))
    await nextTick()
    expect(optionEls()).toHaveLength(12)
    h.unmount()

    const custom = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 40 },
    })
    const customRoot = custom.container.querySelector<HTMLElement>('.fit-select')!
    expect(customRoot.style.getPropertyValue('--_fit-select-option-height')).toBe('40px')
    click(combobox(custom))
    await nextTick()
    expect(listbox().style.height).toBe('264px')
    expect(optionEls()).toHaveLength(10)
    expect(optionEls()[0]!.textContent).toBe('选项 1')
    expect(optionEls()[9]!.textContent).toBe('选项 10')
    custom.unmount()
  })

  it('非法 optionHeight 开发期告警并回退默认 32px', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const zero = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 0 },
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('[FitSelect]')
    expect(warn.mock.calls[0]?.[0]).toContain('optionHeight')
    expect(
      zero.container
        .querySelector<HTMLElement>('.fit-select')!
        .style.getPropertyValue('--_fit-select-option-height'),
    ).toBe('32px')
    zero.unmount()

    const nan = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: Number.NaN },
    })
    expect(warn).toHaveBeenCalledTimes(2)
    nan.unmount()
  })

  it('分组选项回退普通渲染并开发期告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: grouped, virtual: true },
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('[FitSelect]')
    expect(warn.mock.calls[0]?.[0]).toContain('分组')
    expect(h.container.querySelector('.fit-select.is-virtual')).toBeNull()
    click(combobox(h))
    await nextTick()
    expect(document.querySelectorAll('.fit-select__group')).toHaveLength(2)
    expect(optionEls()).toHaveLength(3)
    expect(spacers()).toHaveLength(0)
    h.unmount()
  })

  it('空选项虚拟模式：不渲染占位，展示空态', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], virtual: true },
    })
    expect(h.container.querySelector('.fit-select.is-virtual')).not.toBeNull()
    click(combobox(h))
    await nextTick()
    expect(listbox().style.height).toBe('0px')
    expect(optionEls()).toHaveLength(0)
    expect(spacers()).toHaveLength(0)
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('暂无数据')
    h.unmount()
  })

  it('键盘导航跨全量选项并滚动活动项可见', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 32 },
    })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(cb, 'End')
    await nextTick()
    const endId = cb.getAttribute('aria-activedescendant')!
    expect(endId).toBeTruthy()
    expect(document.getElementById(endId)?.textContent).toBe('选项 10000')
    expect(listbox().scrollTop).toBe(319736)
    expect(optionEls()[optionEls().length - 1]!.textContent).toBe('选项 10000')
    expect(spacers()).toHaveLength(1)

    key(cb, 'Home')
    await nextTick()
    expect(document.getElementById(cb.getAttribute('aria-activedescendant')!)?.textContent).toBe(
      '选项 1',
    )
    expect(listbox().scrollTop).toBe(0)
    expect(optionEls()[0]!.textContent).toBe('选项 1')

    key(cb, 'ArrowUp')
    await nextTick()
    expect(document.getElementById(cb.getAttribute('aria-activedescendant')!)?.textContent).toBe(
      '选项 10000',
    )
    key(cb, 'ArrowDown')
    await nextTick()
    expect(document.getElementById(cb.getAttribute('aria-activedescendant')!)?.textContent).toBe(
      '选项 1',
    )
    key(cb, 'ArrowDown')
    await nextTick()
    expect(document.getElementById(cb.getAttribute('aria-activedescendant')!)?.textContent).toBe(
      '选项 2',
    )
    key(cb, 'Enter')
    expect(h.emitted()['update:modelValue']).toEqual([[2]])
    h.unmount()
  })

  it('打开时定位到已选项并滚动可见', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: 5000, options: options10000, virtual: true, optionHeight: 32 },
    })
    const cb = combobox(h)
    key(cb, 'ArrowDown')
    await nextTick()
    const activeId = cb.getAttribute('aria-activedescendant')!
    expect(document.getElementById(activeId)?.textContent).toBe('选项 5000')
    expect(listbox().scrollTop).toBeGreaterThan(0)
    h.unmount()
  })

  it('与 filterable 组合：过滤后仅渲染命中项并重置滚动', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '',
        options: options10000,
        virtual: true,
        optionHeight: 32,
        filterable: true,
      },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    scrollTo(listbox(), 3200)
    await nextTick()
    expect(optionEls()[0]!.textContent).toBe('选项 98')
    type(input, '9999')
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(optionEls()[0]!.textContent).toBe('选项 9999')
    expect(spacers()).toHaveLength(0)
    expect(listbox().style.height).toBe('32px')
    expect(listbox().scrollTop).toBe(0)
    type(input, '')
    await nextTick()
    expect(optionEls()).toHaveLength(12)
    expect(optionEls()[0]!.textContent).toBe('选项 1')
    expect(listbox().style.height).toBe('264px')
    h.unmount()
  })

  it('与 multiple 组合：选择/取消选中正常', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: [],
        options: options10000,
        virtual: true,
        optionHeight: 32,
        multiple: true,
      },
    })
    click(combobox(h))
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([[[1]]])
    await h.setProps({ modelValue: [1] })
    click(optionEls()[1]!)
    expect(h.emitted()['update:modelValue']![1]).toEqual([[1, 2]])
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(optionEls()[0]!.getAttribute('aria-selected')).toBe('true')
    h.unmount()
  })

  it('与 remote 组合：远程结果替换后重新计算窗口', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '',
        options: [],
        virtual: true,
        optionHeight: 32,
        remote: true,
      },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, 'x')
    await nextTick()
    expect(h.emitted().search).toEqual([['x']])
    await h.setProps({ options: options10000 })
    expect(optionEls()).toHaveLength(12)
    expect(optionEls()[0]!.textContent).toBe('选项 1')
    await h.setProps({
      options: [
        { value: 'a', label: '甲' },
        { value: 'b', label: '乙' },
      ],
    })
    expect(optionEls()).toHaveLength(2)
    expect(listbox().style.height).toBe('64px')
    expect(spacers()).toHaveLength(0)
    h.unmount()
  })

  it('remote + virtual：输入变化重置 active 并滚动回顶部', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: '',
        options: options10000,
        virtual: true,
        optionHeight: 32,
        remote: true,
      },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    key(input, 'End')
    await nextTick()
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy()
    expect(listbox().scrollTop).toBe(319736)
    type(input, 'x')
    await nextTick()
    expect(listbox().scrollTop).toBe(0)
    expect(input.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    expect(optionEls()[0]!.textContent).toBe('选项 1')
    h.unmount()
  })

  it('与 #option 插槽组合：作用域状态随虚拟窗口渲染', async () => {
    const h = mountVapor(SelectVirtualSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-virtual-option"]')!
    const cb = host.querySelector<HTMLElement>('[role="combobox"]')!
    click(cb)
    await nextTick()
    const listboxId = cb.getAttribute('aria-controls')!
    const listbox = document.getElementById(listboxId)!
    const customOptions = () =>
      Array.from(listbox.querySelectorAll<HTMLElement>('.virtual-custom-option'))
    expect(customOptions()).toHaveLength(12)
    expect(customOptions()[0]!.textContent).toBe('选项 1|unsel|active')
    expect(customOptions()[1]!.textContent).toBe('选项 2|unsel|idle')
    key(cb, 'End')
    await nextTick()
    expect(customOptions()[customOptions().length - 1]!.textContent).toBe('选项 10000|unsel|active')
    h.unmount()
  })

  it('ARIA：虚拟模式标注 aria-setsize / aria-posinset', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 32 },
    })
    click(combobox(h))
    await nextTick()
    expect(optionEls()[0]!.getAttribute('aria-setsize')).toBe('10000')
    expect(optionEls()[0]!.getAttribute('aria-posinset')).toBe('1')
    scrollTo(listbox(), 3200)
    await nextTick()
    expect(optionEls()[0]!.getAttribute('aria-posinset')).toBe('98')
    h.unmount()
  })

  it('鼠标悬停更新 active 并点击选中', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: options10000, virtual: true, optionHeight: 32 },
    })
    const cb = combobox(h)
    click(cb)
    await nextTick()
    optionEls()[1]!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(cb.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    click(optionEls()[1]!)
    expect(h.emitted()['update:modelValue']).toEqual([[2]])
    h.unmount()
  })
})
