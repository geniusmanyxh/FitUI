import { computed, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSelect from '../select.vue'
import SelectSlotsHost from './select-slots-host.vue'
import type { FitSelectOption } from '../types'
import { cleanupDropdowns, click, combobox, el, key, optionEls, type } from './select-test-utils'

const options: FitSelectOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' },
]

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳' },
  { value: 'hz', label: '杭州' },
]

function enConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      locale: computed(() => 'en-US' as const),
      size: computed(() => 'md' as const),
      teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
    },
  }
}

afterEach(() => {
  cleanupDropdowns()
})

describe('FitSelect #option 插槽', () => {
  it('接收 { option, selected, active } 并随状态更新', async () => {
    const h = mountVapor(SelectSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-option"]')!
    const cb = host.querySelector<HTMLElement>('[role="combobox"]')!
    click(cb)
    await nextTick()
    const listbox = document.getElementById(cb.getAttribute('aria-controls')!)!
    const customOptions = () =>
      Array.from(listbox.querySelectorAll<HTMLElement>('.fit-select__option .custom-option'))
    expect(customOptions()[0]!.textContent).toBe('选项1|sel|active')
    expect(customOptions()[1]!.textContent).toBe('选项2|unsel|idle')
    key(cb, 'ArrowDown')
    await nextTick()
    expect(customOptions()[0]!.textContent).toBe('选项1|sel|idle')
    expect(customOptions()[1]!.textContent).toBe('选项2|unsel|active')
    h.unmount()
  })

  it('分组选项内同样生效', async () => {
    const grouped: FitSelectOption[] = [
      { value: 'g1', label: '分组', children: [{ value: '1', label: '选项1' }] },
    ]
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: grouped },
      slots: {
        option: (p?: unknown) => {
          const { option } = p as { option: FitSelectOption }
          return el('strong', `自定义:${option.label}`)
        },
      },
    })
    click(combobox(h))
    await nextTick()
    expect(optionEls()[0]!.textContent).toBe('自定义:选项1')
    h.unmount()
  })
})

describe('FitSelect #selected 插槽', () => {
  it('单选触发器展示自定义内容并接收 { option, value, label }', () => {
    const h = mountVapor(SelectSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-option"]')!
    expect(host.querySelectorAll('.custom-selected')).toHaveLength(1)
    expect(host.querySelector('.custom-selected')!.textContent).toBe('已选:选项1:1:选项1')
    h.unmount()
  })

  it('单选未知值回退值本身并传入插槽', () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: 'missing', options },
      slots: {
        selected: (p?: unknown) => {
          const { option, value, label } = p as {
            option: FitSelectOption
            value: string | number
            label: string
          }
          return el('span', `已选:${label}:${value}:${option.label}`)
        },
      },
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe(
      '已选:missing:missing:missing',
    )
    h.unmount()
  })

  it('无值时展示占位文本，不渲染 #selected 插槽', () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options },
      slots: {
        selected: (p?: unknown) => el('span', `已选:${(p as { label: string }).label}`),
      },
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('请选择')
    h.unmount()
  })

  it('多选标签内容自定义，关闭按钮保留', () => {
    const h = mountVapor(SelectSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-multiple"]')!
    const tags = Array.from(host.querySelectorAll<HTMLElement>('.fit-select__tag'))
    expect(tags).toHaveLength(2)
    expect(tags[0]!.textContent).toContain('标签:选项1')
    expect(tags[1]!.textContent).toContain('标签:选项2')
    expect(tags[0]!.querySelector('.fit-select__tag-close')?.getAttribute('aria-label')).toBe(
      '移除 选项1',
    )
    h.unmount()
  })

  it('filterable 单选：关闭态显示插槽，展开态显示查询输入', async () => {
    const h = mountVapor(SelectSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-filter-selected"]')!
    const input = host.querySelector<HTMLInputElement>('.fit-select__input')!
    expect(host.querySelector('.custom-filter-selected')!.textContent).toBe('自定义:选项1')
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('')
    expect(input.classList.contains('is-selected-slot')).toBe(true)
    click(input)
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(host.querySelector('.fit-select__selected')).toBeNull()
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('选项1')
    type(input, '选项2')
    await nextTick()
    expect(input.value).toBe('选项2')
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!
    const filtered = listbox.querySelectorAll<HTMLElement>('.fit-select__option')
    expect(filtered).toHaveLength(1)
    click(filtered[0]!)
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(host.querySelector('.custom-filter-selected')!.textContent).toBe('自定义:选项2')
    expect(input.value).toBe('')
    h.unmount()
  })

  it('filterable 单选未提供 #selected 插槽时保持输入框回显 label', () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, filterable: true },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    expect(input.value).toBe('选项1')
    expect(h.container.querySelector('.fit-select__selected')).toBeNull()
    h.unmount()
  })
})

describe('FitSelect 已选标签缓存', () => {
  it('options 被远程结果替换后单选已选标签保留，新结果同值更新缓存', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: 'a',
        options: [
          { value: 'a', label: '甲' },
          { value: 'b', label: '乙' },
        ],
      },
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('甲')
    await h.setProps({ options: [{ value: 'c', label: '丙' }] })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('甲')
    await h.setProps({
      options: [
        { value: 'a', label: '甲（新）' },
        { value: 'c', label: '丙' },
      ],
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('甲（新）')
    h.unmount()
  })

  it('多选已选标签保留，新结果同值更新，未见值回退值本身', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: ['a', 'b', 'x'],
        options: [
          { value: 'a', label: '甲' },
          { value: 'b', label: '乙' },
        ],
        multiple: true,
      },
    })
    const tagTexts = () =>
      Array.from(h.container.querySelectorAll<HTMLElement>('.fit-select__tag')).map(
        (tag) => tag.textContent?.trim() ?? '',
      )
    expect(tagTexts()).toEqual(['甲', '乙', 'x'])
    await h.setProps({
      options: [
        { value: 'a', label: '甲新' },
        { value: 'c', label: '丙' },
      ],
    })
    expect(tagTexts()).toEqual(['甲新', '乙', 'x'])
    await h.setProps({ modelValue: ['a', 'b', 'x', 'y'] })
    expect(tagTexts()).toEqual(['甲新', '乙', 'x', 'y'])
    h.unmount()
  })

  it('初始 options 为空后加载更新缓存；分组子项也缓存', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: 'g1', options: [] },
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('g1')
    await h.setProps({
      options: [
        {
          value: 'grp',
          label: '组',
          children: [{ value: 'g1', label: '组内一' }],
        },
      ],
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('组内一')
    await h.setProps({ options: [] })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('组内一')
    h.unmount()
  })

  it('单选未知值回退 String(value)', () => {
    const h = mountVapor(FitSelect, { props: { modelValue: 'missing', options } })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('missing')
    h.unmount()
    const numeric = mountVapor(FitSelect, { props: { modelValue: 42, options } })
    expect(numeric.container.querySelector('.fit-select__label')!.textContent).toBe('42')
    numeric.unmount()
  })
})

describe('FitSelect 多选标签折叠', () => {
  it('超出显示前 N 个标签 + +M 标签，可访问名称/提示包含隐藏项', () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: ['bj', 'sh', 'gz', 'sz', 'hz'],
        options: cities,
        multiple: true,
        maxTagCount: 3,
      },
    })
    const tags = Array.from(h.container.querySelectorAll<HTMLElement>('.fit-select__tag'))
    expect(tags).toHaveLength(4)
    expect(tags.slice(0, 3).map((tag) => tag.textContent?.trim())).toEqual(['北京', '上海', '广州'])
    const more = h.container.querySelector<HTMLElement>('.fit-select__tag--more')!
    expect(more).not.toBeNull()
    expect(more.textContent).toContain('+2')
    expect(more.getAttribute('title')).toBe('还有 2 项未显示：深圳、杭州')
    expect(more.textContent).toContain('还有 2 项未显示：深圳、杭州')
    expect(more.querySelector('.fit-select__sr-only')?.textContent).toBe(
      '还有 2 项未显示：深圳、杭州',
    )
    expect(more.querySelector('[aria-hidden="true"]')?.textContent).toBe('+2')
    h.unmount()
  })

  it('0/缺省/负数不限制；等于或大于已选数不显示 +M', () => {
    for (const maxTagCount of [0, undefined, -1, 5, 10]) {
      const h = mountVapor(FitSelect, {
        props: {
          modelValue: ['bj', 'sh', 'gz', 'sz', 'hz'],
          options: cities,
          multiple: true,
          ...(maxTagCount === undefined ? {} : { maxTagCount }),
        },
      })
      expect(h.container.querySelectorAll('.fit-select__tag')).toHaveLength(5)
      expect(h.container.querySelector('.fit-select__tag--more')).toBeNull()
      h.unmount()
    }
  })

  it('移除标签后折叠数量更新', async () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: ['bj', 'sh', 'gz', 'sz', 'hz'],
        options: cities,
        multiple: true,
        maxTagCount: 3,
      },
    })
    click(h.container.querySelector('.fit-select__tag-close')!)
    expect(h.emitted()['update:modelValue']).toEqual([[['sh', 'gz', 'sz', 'hz']]])
    await h.setProps({ modelValue: ['sh', 'gz', 'sz', 'hz'] })
    const tags = Array.from(h.container.querySelectorAll<HTMLElement>('.fit-select__tag'))
    expect(tags).toHaveLength(4)
    expect(tags.slice(0, 3).map((tag) => tag.textContent?.trim())).toEqual(['上海', '广州', '深圳'])
    const more = h.container.querySelector<HTMLElement>('.fit-select__tag--more')!
    expect(more.textContent).toContain('+1')
    expect(more.getAttribute('title')).toBe('还有 1 项未显示：杭州')
    h.unmount()
  })

  it('单选模式忽略 maxTagCount', () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '1', options, maxTagCount: 1 },
    })
    expect(h.container.querySelector('.fit-select__label')!.textContent).toBe('选项1')
    expect(h.container.querySelector('.fit-select__tag--more')).toBeNull()
    h.unmount()
  })

  it('en-US 隐藏项文案', () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: ['1', '2', '3'],
        options,
        multiple: true,
        maxTagCount: 1,
      },
      provide: enConfig(),
    })
    const more = h.container.querySelector<HTMLElement>('.fit-select__tag--more')!
    expect(more.getAttribute('title')).toBe('2 more selected: 选项2, 选项3')
    expect(more.textContent).toContain('2 more selected: 选项2, 选项3')
    h.unmount()
  })

  it('与自定义 #selected 插槽组合：仅前 N 个标签使用插槽内容', () => {
    const h = mountVapor(FitSelect, {
      props: {
        modelValue: ['1', '2', '3'],
        options,
        multiple: true,
        maxTagCount: 2,
      },
      slots: {
        selected: (p?: unknown) => el('span', `自定义:${(p as { label: string }).label}`),
      },
    })
    const tags = Array.from(h.container.querySelectorAll<HTMLElement>('.fit-select__tag'))
    expect(tags).toHaveLength(3)
    expect(tags[0]!.textContent).toContain('自定义:选项1')
    expect(tags[1]!.textContent).toContain('自定义:选项2')
    expect(tags[2]!.classList.contains('fit-select__tag--more')).toBe(true)
    expect(tags[2]!.textContent).toContain('+1')
    h.unmount()
  })
})
