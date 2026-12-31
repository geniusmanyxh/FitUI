import { createComponent, type Block, type VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiWelcome from '../welcome.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-welcome')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function text(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? ''
}

function el(tag: string, content: string, className: string): Block {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = content
  return node as unknown as Block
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

describe('FitAiWelcome', () => {
  it('默认渲染：section 语义与无障碍名称、默认标题/描述/图标、无额外内容区', () => {
    const h = mountVapor(FitAiWelcome, {})
    const section = root(h.container)
    expect(section.tagName).toBe('SECTION')
    expect(section.getAttribute('aria-label')).toBe('有什么可以帮你？')
    const title = h.container.querySelector('.fit-ai-welcome__title')
    expect(title?.tagName).toBe('H2')
    expect(text(title)).toBe('有什么可以帮你？')
    expect(text(h.container.querySelector('.fit-ai-welcome__description'))).toBe(
      '开始新的对话，或从下方建议快速开始。',
    )
    const icon = h.container.querySelector('.fit-ai-welcome__icon svg')
    expect(icon).not.toBeNull()
    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(h.container.querySelector('.fit-ai-welcome__extra')).toBeNull()
    h.unmount()
  })

  it('title/description 可覆盖默认文案；description 为空且无插槽时隐藏描述', () => {
    const h = mountVapor(FitAiWelcome, {
      props: { title: '自定义标题', description: '自定义描述' },
    })
    expect(root(h.container).getAttribute('aria-label')).toBe('自定义标题')
    expect(text(h.container.querySelector('.fit-ai-welcome__title'))).toBe('自定义标题')
    expect(text(h.container.querySelector('.fit-ai-welcome__description'))).toBe('自定义描述')
    h.unmount()

    const empty = mountVapor(FitAiWelcome, { props: { title: '仅标题', description: '' } })
    expect(root(empty.container).getAttribute('aria-label')).toBe('仅标题')
    expect(empty.container.querySelector('.fit-ai-welcome__description')).toBeNull()
    empty.unmount()
  })

  it('插槽：icon/title/description/default 分别替换或追加内容', () => {
    const h = mountVapor(FitAiWelcome, {
      props: { title: '标题属性', description: '描述属性' },
      slots: {
        icon: () => el('span', 'ICON', 'icon-probe'),
        title: () => el('span', 'SLOT TITLE', 'title-probe'),
        description: () => el('span', 'SLOT DESC', 'desc-probe'),
        default: () => el('div', 'EXTRA', 'default-probe'),
      },
    })
    const icon = h.container.querySelector('.fit-ai-welcome__icon')
    expect(text(icon?.querySelector('.icon-probe'))).toBe('ICON')
    expect(icon?.querySelector('svg')).toBeNull()
    expect(text(h.container.querySelector('.fit-ai-welcome__title .title-probe'))).toBe(
      'SLOT TITLE',
    )
    expect(text(h.container.querySelector('.fit-ai-welcome__description .desc-probe'))).toBe(
      'SLOT DESC',
    )
    expect(text(h.container.querySelector('.fit-ai-welcome__extra .default-probe'))).toBe('EXTRA')
    expect(root(h.container).getAttribute('aria-label')).toBe('标题属性')
    h.unmount()

    const descOnly = mountVapor(FitAiWelcome, {
      props: { description: '' },
      slots: { description: () => el('span', '自定义描述', 'desc-only') },
    })
    expect(text(descOnly.container.querySelector('.fit-ai-welcome__description .desc-only'))).toBe(
      '自定义描述',
    )
    descOnly.unmount()
  })

  it('i18n：en-US 默认文案、运行时切换、显式 props 优先', async () => {
    const h = mountWithLocale(FitAiWelcome, {})
    expect(root(h.container).getAttribute('aria-label')).toBe('How can I help you?')
    expect(text(h.container.querySelector('.fit-ai-welcome__title'))).toBe('How can I help you?')
    expect(text(h.container.querySelector('.fit-ai-welcome__description'))).toBe(
      'Start a new conversation or pick a suggestion below.',
    )
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('有什么可以帮你？')
    expect(text(h.container.querySelector('.fit-ai-welcome__title'))).toBe('有什么可以帮你？')
    h.unmount()

    const overridden = mountWithLocale(FitAiWelcome, {
      title: 'Custom title',
      description: 'Custom description',
    })
    expect(text(overridden.container.querySelector('.fit-ai-welcome__title'))).toBe('Custom title')
    expect(text(overridden.container.querySelector('.fit-ai-welcome__description'))).toBe(
      'Custom description',
    )
    overridden.unmount()
  })
})
