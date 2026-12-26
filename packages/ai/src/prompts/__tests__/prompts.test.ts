import { computed } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiPrompt } from '../../types'
import FitAiPrompts from '../prompts.vue'
import type { FitAiPromptGroup } from '../types'

const p1: FitAiPrompt = {
  id: 'p1',
  label: '总结要点',
  content: '请总结以下内容的要点',
  description: '长文快速摘要',
}
const p2: FitAiPrompt = { id: 'p2', label: '翻译成英文', content: '请把以下内容翻译成英文' }
const p3: FitAiPrompt = { id: 'p3', label: '写周报', content: '请帮我写一份周报', disabled: true }

const items: FitAiPrompt[] = [p1, p2, p3]

const groups: FitAiPromptGroup[] = [
  { id: 'g1', label: '写作', items: [p1, p3] },
  { id: 'g2', label: '翻译', items: [p2] },
]

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-prompts')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('button.fit-ai-prompts__item')]
}

function button(container: HTMLElement, index: number): HTMLButtonElement {
  const el = buttons(container)[index]
  expect(el).toBeDefined()
  return el as HTMLButtonElement
}

function at(list: NodeListOf<Element>, index: number): Element {
  const el = list[index]
  expect(el).toBeDefined()
  return el as Element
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

describe('FitAiPrompts', () => {
  it('默认渲染：md 尺寸 + 扁平 items 列表 + label/description', () => {
    const h = mountVapor(FitAiPrompts, { props: { items } })
    expect(root(h.container).classList.contains('fit-ai-prompts--md')).toBe(true)
    expect(buttons(h.container)).toHaveLength(3)
    expect(button(h.container, 0).querySelector('.fit-ai-prompts__item-label')?.textContent).toBe(
      '总结要点',
    )
    expect(button(h.container, 0).querySelector('.fit-ai-prompts__item-desc')?.textContent).toBe(
      '长文快速摘要',
    )
    expect(button(h.container, 1).querySelector('.fit-ai-prompts__item-desc')).toBeNull()
    h.unmount()
  })

  it('点击 emit select：载荷为整项', () => {
    const h = mountVapor(FitAiPrompts, { props: { items } })
    button(h.container, 1).click()
    expect(h.emitted().select).toEqual([[p2]])
    h.unmount()
  })

  it('disabled 项：aria-disabled + is-disabled，点击不 emit', () => {
    const h = mountVapor(FitAiPrompts, { props: { items } })
    const disabled = button(h.container, 2)
    expect(disabled.getAttribute('aria-disabled')).toBe('true')
    expect(disabled.classList.contains('is-disabled')).toBe(true)
    disabled.click()
    expect(h.emitted().select).toBeUndefined()
    h.unmount()
  })

  it('键盘可达：原生 button（type=button）保留 Tab 序列，可聚焦', () => {
    const h = mountVapor(FitAiPrompts, { props: { items } })
    for (const btn of buttons(h.container)) {
      expect(btn.type).toBe('button')
      expect(btn.getAttribute('tabindex')).toBeNull()
    }
    button(h.container, 0).focus()
    expect(document.activeElement).toBe(button(h.container, 0))
    h.unmount()
  })

  it('分组：groups 优先于 items，组标题关联列表 aria-labelledby', () => {
    const h = mountVapor(FitAiPrompts, { props: { items, groups } })
    const sections = h.container.querySelectorAll('.fit-ai-prompts__group')
    expect(sections).toHaveLength(2)
    const titles = h.container.querySelectorAll('.fit-ai-prompts__group-title')
    expect(at(titles, 0).textContent).toBe('写作')
    expect(at(titles, 1).textContent).toBe('翻译')
    const lists = h.container.querySelectorAll('ul.fit-ai-prompts__list')
    expect(at(lists, 0).getAttribute('aria-labelledby')).toBe(at(titles, 0).id)
    expect(buttons(h.container)).toHaveLength(3)
    // 分组内 disabled 项同样不可触发
    button(h.container, 1).click()
    expect(h.emitted().select).toBeUndefined()
    button(h.container, 2).click()
    expect(h.emitted().select).toEqual([[p2]])
    h.unmount()
  })

  it('items 受控：更新后列表同步', async () => {
    const h = mountVapor(FitAiPrompts, { props: { items } })
    await h.setProps({ items: [p1] })
    expect(buttons(h.container)).toHaveLength(1)
    h.unmount()
  })

  it('size：显式 sm/lg 修饰类；缺省继承 ConfigProvider', () => {
    const h = mountVapor(FitAiPrompts, { props: { items, size: 'sm' } })
    expect(root(h.container).classList.contains('fit-ai-prompts--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitAiPrompts, {
      props: { items },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(h2.container).classList.contains('fit-ai-prompts--lg')).toBe(true)
    h2.unmount()
  })

  it('label：根节点 group 语义与可访问名称', () => {
    const h = mountVapor(FitAiPrompts, { props: { items, label: '快捷提示词' } })
    expect(root(h.container).getAttribute('role')).toBe('group')
    expect(root(h.container).getAttribute('aria-label')).toBe('快捷提示词')
    h.unmount()
  })

  it('空 items：渲染空列表不报错', () => {
    const h = mountVapor(FitAiPrompts, { props: { items: [] } })
    expect(buttons(h.container)).toHaveLength(0)
    h.unmount()
  })
})
