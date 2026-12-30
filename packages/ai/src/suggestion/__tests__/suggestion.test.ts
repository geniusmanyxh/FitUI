import { computed, createComponent, type Block, type VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiSuggestion from '../suggestion.vue'
import type { FitAiSuggestionItem } from '../types'

const items: FitAiSuggestionItem[] = [
  { id: 's1', label: '总结要点' },
  { id: 's2', label: '翻译成英文', description: '保留专业术语' },
  { id: 's3', label: '润色文案', disabled: true },
]

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-suggestion')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('.fit-ai-suggestion__item')]
}

function text(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? ''
}

function fireClick(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

function el(tag: string, content: string, className: string): Block {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = content
  return node as unknown as Block
}

function configContext(size: 'sm' | 'md' | 'lg'): FitConfigContext {
  return {
    size: computed(() => size),
    locale: computed(() => 'zh-CN'),
    primaryColor: computed(() => undefined),
    resolvedTheme: computed(() => 'light' as const),
    teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
  }
}

function mountWithLocale(
  Component: VaporComponent,
  props: Record<string, unknown>,
  locale: 'zh-CN' | 'en-US' = 'en-US',
) {
  const rawProps = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, () => value]),
  )
  return mountVapor(FitAiConfigProvider, {
    props: { locale },
    slots: { default: () => createComponent(Component, rawProps, null, true) },
  })
}

describe('FitAiSuggestion', () => {
  it('默认渲染：group 语义、ul/li 列表、按钮与描述、默认 md 尺寸', () => {
    const h = mountVapor(FitAiSuggestion, { props: { items } })
    const container = root(h.container)
    expect(container.getAttribute('role')).toBe('group')
    expect(container.getAttribute('aria-label')).toBe('推荐操作')
    expect(container.classList.contains('fit-ai-suggestion--md')).toBe(true)
    expect(h.container.querySelector('ul.fit-ai-suggestion__list')).not.toBeNull()
    expect(h.container.querySelectorAll('li.fit-ai-suggestion__entry')).toHaveLength(3)
    const list = buttons(h.container)
    expect(list).toHaveLength(3)
    expect(list.every((button) => button.type === 'button')).toBe(true)
    expect(
      list.map((button) => text(button.querySelector('.fit-ai-suggestion__item-label'))),
    ).toEqual(['总结要点', '翻译成英文', '润色文案'])
    expect(text(list[1]?.querySelector('.fit-ai-suggestion__item-desc'))).toBe('保留专业术语')
    expect(list[0]?.querySelector('.fit-ai-suggestion__item-desc')).toBeNull()
    expect(list[2]?.disabled).toBe(true)
    expect(list[2]?.classList.contains('is-disabled')).toBe(true)
    expect(list[0]?.disabled).toBe(false)
    h.unmount()
  })

  it('select：点击 emit 整项；禁用项原生禁用且不触发', () => {
    const h = mountVapor(FitAiSuggestion, { props: { items } })
    const list = buttons(h.container)
    list[0]!.click()
    expect(h.emitted().select).toEqual([[items[0]]])
    list[1]!.click()
    expect(h.emitted().select).toEqual([[items[0]], [items[1]]])
    fireClick(list[2]!)
    expect(h.emitted().select).toHaveLength(2)
    h.unmount()
  })

  it('size：sm/lg 修饰类，缺省继承 ConfigProvider，显式优先', () => {
    const sm = mountVapor(FitAiSuggestion, { props: { items, size: 'sm' } })
    expect(root(sm.container).classList.contains('fit-ai-suggestion--sm')).toBe(true)
    sm.unmount()

    const lg = mountVapor(FitAiSuggestion, { props: { items, size: 'lg' } })
    expect(root(lg.container).classList.contains('fit-ai-suggestion--lg')).toBe(true)
    lg.unmount()

    const inherited = mountVapor(FitAiSuggestion, {
      props: { items },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(inherited.container).classList.contains('fit-ai-suggestion--lg')).toBe(true)
    inherited.unmount()

    const explicit = mountVapor(FitAiSuggestion, {
      props: { items, size: 'sm' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(explicit.container).classList.contains('fit-ai-suggestion--sm')).toBe(true)
    explicit.unmount()
  })

  it('item 插槽：暴露 item/index/disabled 并替换按钮内容，保留按钮语义与禁用阻断', () => {
    const h = mountVapor(FitAiSuggestion, {
      props: { items },
      slots: {
        item: (p?: unknown) => {
          const { item, index, disabled } = p as {
            item: FitAiSuggestionItem
            index: number
            disabled: boolean
          }
          const node = document.createElement('span')
          node.className = 'slot-item'
          node.textContent = `${index}:${item.label}:${String(disabled)}`
          return node as unknown as Block
        },
      },
    })
    const list = buttons(h.container)
    expect(list).toHaveLength(3)
    expect(text(list[0]?.querySelector('.slot-item'))).toBe('0:总结要点:false')
    expect(text(list[1]?.querySelector('.slot-item'))).toBe('1:翻译成英文:false')
    expect(text(list[2]?.querySelector('.slot-item'))).toBe('2:润色文案:true')
    expect(list[0]?.querySelector('.fit-ai-suggestion__item-label')).toBeNull()
    list[0]!.click()
    expect(h.emitted().select).toEqual([[items[0]]])
    fireClick(list[2]!)
    expect(h.emitted().select).toHaveLength(1)
    h.unmount()
  })

  it('空列表：无 empty 插槽时隐藏根节点，提供 empty 插槽时渲染空态', () => {
    const hidden = mountVapor(FitAiSuggestion, { props: { items: [] } })
    expect(hidden.container.querySelector('.fit-ai-suggestion')).toBeNull()
    hidden.unmount()

    const shown = mountVapor(FitAiSuggestion, {
      props: { items: [] },
      slots: { empty: () => el('span', '暂无推荐', 'empty-probe') },
    })
    const container = root(shown.container)
    expect(text(container.querySelector('.fit-ai-suggestion__empty .empty-probe'))).toBe('暂无推荐')
    expect(shown.container.querySelector('.fit-ai-suggestion__list')).toBeNull()
    shown.unmount()
  })

  it('i18n：en-US 标签、运行时切换、label 覆盖优先', async () => {
    const h = mountWithLocale(FitAiSuggestion, { items })
    expect(root(h.container).getAttribute('aria-label')).toBe('Suggestions')
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('推荐操作')
    h.unmount()

    const custom = mountVapor(FitAiSuggestion, { props: { items, label: '后续问题' } })
    expect(root(custom.container).getAttribute('aria-label')).toBe('后续问题')
    custom.unmount()
  })
})
