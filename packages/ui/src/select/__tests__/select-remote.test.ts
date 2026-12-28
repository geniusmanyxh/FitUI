import { computed, nextTick } from 'vue'
import type { Block } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSelect from '../select.vue'
import SelectSlotsHost from './select-slots-host.vue'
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

const options: FitSelectOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' },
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
  vi.restoreAllMocks()
})

describe('FitSelect 远程搜索', () => {
  it('remote 开启时渲染搜索输入框且不做本地过滤，输入发出 search 事件', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('input.fit-select__input')
    expect(input).not.toBeNull()
    expect(input!.getAttribute('role')).toBe('combobox')
    click(input!)
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(optionEls()).toHaveLength(3)
    type(input!, '选项2')
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    expect(h.emitted().search).toEqual([['选项2']])
    type(input!, '')
    await nextTick()
    expect(h.emitted().search).toEqual([['选项2'], ['']])
    h.unmount()
  })

  it('remote 与 filterable 同时开启仍不做本地过滤', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options, remote: true, filterable: true },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, '选项2')
    await nextTick()
    expect(optionEls()).toHaveLength(3)
    expect(h.emitted().search).toEqual([['选项2']])
    h.unmount()
  })

  it('非 remote 输入不发出 search 事件（本地过滤保持兼容）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, filterable: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, '选项2')
    await nextTick()
    expect(optionEls()).toHaveLength(1)
    expect(h.emitted().search).toBeUndefined()
    h.unmount()
  })

  it('IME 组合期间不发出 search，组合结束后一次性发出', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    type(input, 'xuan')
    await nextTick()
    type(input, '张')
    await nextTick()
    expect(h.emitted().search).toBeUndefined()
    expect(optionEls()).toHaveLength(3)
    input.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    expect(h.emitted().search).toEqual([['张']])
    expect(optionEls()).toHaveLength(3)
    h.unmount()
  })

  it('相同查询值不重复发出 search', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, '张')
    await nextTick()
    type(input, '张')
    await nextTick()
    expect(h.emitted().search).toEqual([['张']])
    h.unmount()
  })

  it('单选选中后重置查询词并发出 search("")', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, '选项1')
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([['1']])
    expect(h.emitted().search).toEqual([['选项1'], ['']])
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })

  it('多选选中后保持打开并重置查询词发出 search("")', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: [], options, remote: true, multiple: true },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, '选项1')
    await nextTick()
    click(optionEls()[0]!)
    expect(h.emitted()['update:modelValue']).toEqual([[['1']]])
    expect(h.emitted().search).toEqual([['选项1'], ['']])
    await nextTick()
    expect(isOpen()).toBe(true)
    h.unmount()
  })

  it('关闭浮层重置查询词并发出 search("")，重新打开不重复发出', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    type(input, 'abc')
    await nextTick()
    expect(h.emitted().search).toEqual([['abc']])
    key(document, 'Escape')
    await nextTick()
    expect(isOpen()).toBe(false)
    expect(h.emitted().search).toEqual([['abc'], ['']])
    click(input)
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(h.emitted().search).toEqual([['abc'], ['']])
    h.unmount()
  })

  it('remote 键盘交互与选择正常（不产生多余 search）', async () => {
    const h = mountVapor(FitSelect, { props: { modelValue: '', options, remote: true } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-select__input')!
    key(input, 'ArrowDown')
    await nextTick()
    expect(isOpen()).toBe(true)
    expect(input.getAttribute('aria-activedescendant')).toBe(optionEls()[0]!.id)
    key(input, 'ArrowDown')
    await nextTick()
    expect(input.getAttribute('aria-activedescendant')).toBe(optionEls()[1]!.id)
    key(input, 'Enter')
    expect(h.emitted()['update:modelValue']).toEqual([['2']])
    expect(h.emitted().search).toBeUndefined()
    await nextTick()
    expect(isOpen()).toBe(false)
    h.unmount()
  })
})

describe('FitSelect 加载与错误状态', () => {
  it('loading：浮层显示本地化加载文案与 status 语义，隐藏空态与列表', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], loading: true },
    })
    click(combobox(h))
    await nextTick()
    const loading = document.querySelector<HTMLElement>('.fit-select__loading')
    expect(loading).not.toBeNull()
    expect(loading!.getAttribute('role')).toBe('status')
    expect(loading!.textContent).toContain('加载中…')
    expect(loading!.querySelector('.fit-select__spinner')?.getAttribute('aria-hidden')).toBe('true')
    expect(document.querySelector('.fit-select__empty')).toBeNull()
    expect(document.querySelector<HTMLElement>('.fit-select__listbox')!.style.display).toBe('none')
    expect(document.querySelector('.fit-select__dropdown')!.getAttribute('aria-busy')).toBe('true')
    expect(h.container.querySelector('.fit-select.is-loading')).not.toBeNull()
    h.unmount()
  })

  it('error：显示默认错误文案与重试按钮，点击发出 retry，隐藏空态与列表', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], error: true },
    })
    click(combobox(h))
    await nextTick()
    const errorText = document.querySelector<HTMLElement>('.fit-select__error-text')
    expect(errorText).not.toBeNull()
    expect(errorText!.textContent).toBe('加载失败')
    expect(errorText!.getAttribute('role')).toBe('alert')
    const retry = document.querySelector<HTMLButtonElement>('.fit-select__retry')
    expect(retry).not.toBeNull()
    expect(retry!.textContent).toBe('重试')
    expect(retry!.type).toBe('button')
    click(retry!)
    expect(h.emitted().retry).toEqual([[]])
    expect(document.querySelector('.fit-select__empty')).toBeNull()
    expect(document.querySelector<HTMLElement>('.fit-select__listbox')!.style.display).toBe('none')
    h.unmount()
  })

  it('errorText 自定义错误文案；loading 与 error 同时为真时优先展示 loading', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], error: true, errorText: '请求超时' },
    })
    click(combobox(h))
    await nextTick()
    expect(document.querySelector('.fit-select__error-text')!.textContent).toBe('请求超时')
    await h.setProps({ loading: true })
    expect(document.querySelector('.fit-select__loading')).not.toBeNull()
    expect(document.querySelector('.fit-select__error')).toBeNull()
    h.unmount()
  })

  it('loading/error 状态切换响应式：恢复后列表与空态正常', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], loading: true },
    })
    click(combobox(h))
    await nextTick()
    expect(document.querySelector('.fit-select__loading')).not.toBeNull()
    await h.setProps({ loading: false, error: true })
    expect(document.querySelector('.fit-select__loading')).toBeNull()
    expect(document.querySelector('.fit-select__error')).not.toBeNull()
    await h.setProps({ error: false, options })
    expect(document.querySelector('.fit-select__error')).toBeNull()
    expect(optionEls()).toHaveLength(3)
    expect(document.querySelector('.fit-select__empty')).toBeNull()
    await h.setProps({ options: [] })
    expect(document.querySelector('.fit-select__empty')!.textContent).toBe('暂无数据')
    h.unmount()
  })

  it('en-US 语言字典：loading/error/retry 文案', async () => {
    const loading = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], loading: true },
      provide: enConfig(),
    })
    click(combobox(loading))
    await nextTick()
    expect(document.querySelector('.fit-select__loading')!.textContent).toContain('Loading…')
    loading.unmount()

    const error = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], error: true },
      provide: enConfig(),
    })
    click(combobox(error))
    await nextTick()
    expect(document.querySelector('.fit-select__error-text')!.textContent).toBe('Failed to load')
    expect(document.querySelector('.fit-select__retry')!.textContent).toBe('Retry')
    error.unmount()
  })

  it('#empty 插槽自定义空态并接收 query', async () => {
    const h = mountVapor(SelectSlotsHost)
    const host = h.container.querySelector<HTMLElement>('[data-testid="host-empty"]')!
    const input = host.querySelector<HTMLInputElement>('.fit-select__input')!
    click(input)
    await nextTick()
    expect(document.querySelector('.fit-select__empty .custom-empty')!.textContent).toBe('无结果:')
    type(input, 'zzz')
    await nextTick()
    expect(document.querySelector('.fit-select__empty .custom-empty')!.textContent).toBe(
      '无结果:zzz',
    )
    h.unmount()
  })

  it('#error 插槽自定义错误态并可调用 retry', async () => {
    const h = mountVapor(FitSelect, {
      props: { modelValue: '', options: [], error: true },
      slots: {
        error: (p?: unknown) => {
          const { errorText, retry } = p as { errorText: string; retry: () => void }
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'custom-retry'
          button.textContent = `重试:${errorText}`
          button.addEventListener('click', retry)
          return button as unknown as Block
        },
      },
    })
    click(combobox(h))
    await nextTick()
    const custom = document.querySelector<HTMLButtonElement>('.fit-select__error .custom-retry')
    expect(custom).not.toBeNull()
    expect(custom!.textContent).toBe('重试:加载失败')
    expect(document.querySelector('.fit-select__retry')).toBeNull()
    click(custom!)
    expect(h.emitted().retry).toEqual([[]])
    h.unmount()
  })
})
