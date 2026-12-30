import { createComponent, nextTick, type Block, type VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiConversations from '../conversations.vue'
import type { FitAiConversation } from '../types'

const conversations: FitAiConversation[] = [
  { id: 'c1', title: '产品规划讨论', group: '今天', updatedAt: 1735600000000 },
  { id: 'c2', title: 'Vue Vapor 渲染排查', group: '今天', updatedAt: 1735590000000 },
  { id: 'c3', title: '旧会话', group: '更早', updatedAt: 1735000000000 },
]

const flatConversations: FitAiConversation[] = [
  { id: 'c1', title: '产品规划讨论', updatedAt: 1735600000000 },
  { id: 'c2', title: 'Vue Vapor 渲染排查', updatedAt: 1735590000000 },
  { id: 'c3', title: '旧会话', updatedAt: 1735000000000 },
]

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-conversations')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function mainButtons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('.fit-ai-conversations__item-main')]
}

function renameButtons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('.fit-ai-conversations__rename')]
}

function text(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? ''
}

function fireClick(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

function typeInto(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function pressKey(el: Element, key: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function el(tag: string, content: string, className: string): Block {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = content
  return node as unknown as Block
}

async function flush(h: { rerender: () => Promise<void> }) {
  await nextTick()
  await h.rerender()
  await nextTick()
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

describe('FitAiConversations', () => {
  it('默认渲染：nav 语义与无障碍名称、会话按钮与 title 属性、默认不可重命名', () => {
    const h = mountVapor(FitAiConversations, { props: { items: flatConversations } })
    const nav = root(h.container)
    expect(nav.tagName).toBe('NAV')
    expect(nav.getAttribute('aria-label')).toBe('历史会话')
    expect(nav.classList.contains('is-disabled')).toBe(false)
    const buttons = mainButtons(h.container)
    expect(buttons).toHaveLength(3)
    expect(
      buttons.map((button) => text(button.querySelector('.fit-ai-conversations__title'))),
    ).toEqual(['产品规划讨论', 'Vue Vapor 渲染排查', '旧会话'])
    expect(buttons.map((button) => button.getAttribute('title'))).toEqual([
      '产品规划讨论',
      'Vue Vapor 渲染排查',
      '旧会话',
    ])
    expect(buttons.every((button) => button.type === 'button' && !button.disabled)).toBe(true)
    expect(h.container.querySelector('.fit-ai-conversations__rename')).toBeNull()
    expect(h.container.querySelector('.fit-ai-conversations__group-toggle')).toBeNull()
    expect(h.container.querySelector('.fit-ai-conversations__empty')).toBeNull()
    h.unmount()
  })

  it('切换：modelValue 控制 aria-current/is-active，点击 emit update:modelValue 与 select', async () => {
    const h = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: 'c2' },
    })
    const buttons = mainButtons(h.container)
    expect(buttons.map((button) => button.getAttribute('aria-current'))).toEqual([
      null,
      'true',
      null,
    ])
    expect(buttons[1]?.classList.contains('is-active')).toBe(true)
    expect(buttons[0]?.classList.contains('is-active')).toBe(false)
    buttons[0]!.click()
    expect(h.emitted()['update:modelValue']).toEqual([['c1']])
    expect(h.emitted().select).toEqual([[conversations[0]]])
    // 再次点击当前项同样触发
    buttons[1]!.click()
    expect(h.emitted()['update:modelValue']).toEqual([['c1'], ['c2']])
    expect(h.emitted().select).toEqual([[conversations[0]], [conversations[1]]])
    await h.setProps({ modelValue: 'c1' })
    expect(buttons[0]?.getAttribute('aria-current')).toBe('true')
    expect(buttons[1]?.getAttribute('aria-current')).toBeNull()
    expect(buttons[0]?.classList.contains('is-active')).toBe(true)
    expect(buttons[1]?.classList.contains('is-active')).toBe(false)
    h.unmount()
  })

  it('分组：按首次出现顺序渲染分组标题，置顶项在组内置前，未分组项无标题区', async () => {
    const items: FitAiConversation[] = [
      { id: 'a', title: '未分组 A' },
      { id: 'b', title: '今天普通', group: '今天' },
      { id: 'c', title: '今天置顶', group: '今天', pinned: true },
      { id: 'd', title: '更早 1', group: '更早' },
      { id: 'e', title: '今天普通 2', group: '今天' },
      { id: 'f', title: '空白分组', group: '   ' },
    ]
    const h = mountVapor(FitAiConversations, { props: { items } })
    const sections = [...h.container.querySelectorAll<HTMLElement>('.fit-ai-conversations__group')]
    expect(sections).toHaveLength(3)
    expect(
      sections.map((section) => text(section.querySelector('.fit-ai-conversations__group-title'))),
    ).toEqual(['', '今天', '更早'])
    expect(sections[0]?.querySelector('.fit-ai-conversations__group-toggle')).toBeNull()
    expect(sections[1]?.querySelector('.fit-ai-conversations__group-toggle')).not.toBeNull()
    expect(sections[2]?.querySelector('.fit-ai-conversations__group-toggle')).not.toBeNull()
    // 未分组区：A 与空白分组 F（无标题区，无折叠按钮）
    const ungroupedTitles = [...sections[0]!.querySelectorAll('.fit-ai-conversations__title')].map(
      (node) => text(node),
    )
    expect(ungroupedTitles).toEqual(['未分组 A', '空白分组'])
    // 置顶项在组内置前，其余保持输入顺序
    const todayTitles = [...sections[1]!.querySelectorAll('.fit-ai-conversations__title')].map(
      (node) => text(node),
    )
    expect(todayTitles).toEqual(['今天置顶', '今天普通', '今天普通 2'])

    const toggle = sections[1]!.querySelector<HTMLButtonElement>(
      '.fit-ai-conversations__group-toggle',
    )!
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(text(toggle)).toBe('今天')
    toggle.click()
    await flush(h)
    expect(h.emitted()['group-toggle']).toEqual([[{ group: '今天', collapsed: true }]])
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(sections[1]!.querySelectorAll('.fit-ai-conversations__item')).toHaveLength(0)
    expect(sections[2]!.querySelectorAll('.fit-ai-conversations__item')).toHaveLength(1)
    toggle.click()
    await flush(h)
    expect(h.emitted()['group-toggle']).toEqual([
      [{ group: '今天', collapsed: true }],
      [{ group: '今天', collapsed: false }],
    ])
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(sections[1]!.querySelectorAll('.fit-ai-conversations__item')).toHaveLength(3)
    h.unmount()
  })

  it('置顶项：渲染置顶图标（aria-hidden）与读屏文本', () => {
    const items: FitAiConversation[] = [
      { id: 'n', title: '普通', group: '今天' },
      { id: 'p', title: '置顶', group: '今天', pinned: true },
    ]
    const h = mountVapor(FitAiConversations, { props: { items } })
    const buttons = mainButtons(h.container)
    expect(
      buttons.map((button) => text(button.querySelector('.fit-ai-conversations__title'))),
    ).toEqual(['置顶', '普通'])
    expect(buttons[0]?.classList.contains('is-pinned')).toBe(true)
    expect(
      buttons[0]?.querySelector('.fit-ai-conversations__pin')?.getAttribute('aria-hidden'),
    ).toBe('true')
    expect(text(buttons[0]?.querySelector('.fit-ai-conversations__pinned-text'))).toBe('已置顶')
    expect(buttons[1]?.querySelector('.fit-ai-conversations__pin')).toBeNull()
    expect(buttons[1]?.querySelector('.fit-ai-conversations__pinned-text')).toBeNull()
    h.unmount()
  })

  it('重命名：点击重命名进入行内输入并聚焦，Enter 提交非空标题并恢复焦点', async () => {
    const h = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: null, renameable: true },
    })
    const rename = renameButtons(h.container)
    expect(rename).toHaveLength(3)
    expect(rename[0]?.getAttribute('aria-label')).toBe('重命名 产品规划讨论')
    rename[0]!.click()
    await flush(h)
    const input = h.container.querySelector<HTMLInputElement>('.fit-ai-conversations__rename-input')
    expect(input).not.toBeNull()
    expect(input!.value).toBe('产品规划讨论')
    expect(input!.getAttribute('aria-label')).toBe('重命名 产品规划讨论')
    expect(document.activeElement).toBe(input)
    expect(mainButtons(h.container)).toHaveLength(2)
    expect(renameButtons(h.container)).toHaveLength(2)
    typeInto(input!, '  新标题  ')
    await h.rerender()
    pressKey(input!, 'Enter')
    await flush(h)
    expect(h.emitted().rename).toEqual([[{ id: 'c1', title: '新标题' }]])
    expect(h.container.querySelector('.fit-ai-conversations__rename-input')).toBeNull()
    expect(mainButtons(h.container)).toHaveLength(3)
    const restored = mainButtons(h.container)[0]!
    expect(restored.dataset.conversationId).toBe('c1')
    expect(document.activeElement).toBe(restored)
    h.unmount()
  })

  it('重命名：Esc 取消不提交并恢复焦点；失焦取消不提交', async () => {
    const h = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: null, renameable: true },
    })
    renameButtons(h.container)[0]!.click()
    await flush(h)
    let input = h.container.querySelector<HTMLInputElement>('.fit-ai-conversations__rename-input')!
    typeInto(input, '改了一半')
    await h.rerender()
    pressKey(input, 'Escape')
    await flush(h)
    expect(h.emitted().rename).toBeUndefined()
    expect(h.container.querySelector('.fit-ai-conversations__rename-input')).toBeNull()
    expect(document.activeElement).toBe(mainButtons(h.container)[0])

    renameButtons(h.container)[0]!.click()
    await flush(h)
    input = h.container.querySelector<HTMLInputElement>('.fit-ai-conversations__rename-input')!
    expect(document.activeElement).toBe(input)
    typeInto(input, '失焦修改')
    await h.rerender()
    input.blur()
    await flush(h)
    expect(h.emitted().rename).toBeUndefined()
    expect(h.container.querySelector('.fit-ai-conversations__rename-input')).toBeNull()
    expect(document.activeElement).not.toBe(input)
    h.unmount()
  })

  it('重命名：空/纯空白标题按 Enter 不提交并保持编辑态，随后可提交有效标题', async () => {
    const h = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: null, renameable: true },
    })
    renameButtons(h.container)[0]!.click()
    await flush(h)
    const input = h.container.querySelector<HTMLInputElement>(
      '.fit-ai-conversations__rename-input',
    )!
    typeInto(input, '   ')
    await h.rerender()
    pressKey(input, 'Enter')
    await flush(h)
    expect(h.emitted().rename).toBeUndefined()
    expect(h.container.querySelector('.fit-ai-conversations__rename-input')).not.toBeNull()
    typeInto(input, '有效标题')
    await h.rerender()
    pressKey(input, 'Enter')
    await flush(h)
    expect(h.emitted().rename).toEqual([[{ id: 'c1', title: '有效标题' }]])
    h.unmount()
  })

  it('禁用：禁止切换、重命名与分组折叠；重命名中禁用会取消编辑', async () => {
    const h = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: 'c1', renameable: true, disabled: true },
    })
    const nav = root(h.container)
    expect(nav.classList.contains('is-disabled')).toBe(true)
    const buttons = mainButtons(h.container)
    expect(buttons.every((button) => button.disabled)).toBe(true)
    const rename = renameButtons(h.container)
    expect(rename).toHaveLength(3)
    expect(rename.every((button) => button.disabled)).toBe(true)
    const toggles = [
      ...h.container.querySelectorAll<HTMLButtonElement>('.fit-ai-conversations__group-toggle'),
    ]
    expect(toggles.length).toBe(2)
    expect(toggles.every((button) => button.disabled)).toBe(true)
    for (const button of [...buttons, ...rename, ...toggles]) fireClick(button)
    expect(h.emitted().select).toBeUndefined()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    expect(h.emitted().rename).toBeUndefined()
    expect(h.emitted()['group-toggle']).toBeUndefined()
    expect(h.container.querySelector('.fit-ai-conversations__rename-input')).toBeNull()
    h.unmount()

    const h2 = mountVapor(FitAiConversations, {
      props: { items: conversations, modelValue: null, renameable: true },
    })
    renameButtons(h2.container)[0]!.click()
    await flush(h2)
    expect(h2.container.querySelector('.fit-ai-conversations__rename-input')).not.toBeNull()
    await h2.setProps({ disabled: true })
    await flush(h2)
    expect(h2.container.querySelector('.fit-ai-conversations__rename-input')).toBeNull()
    expect(h2.emitted().rename).toBeUndefined()
    h2.unmount()
  })

  it('空列表：保留根节点并渲染默认空态文案或 empty 插槽，header/footer 仍渲染', () => {
    const h = mountVapor(FitAiConversations, { props: { items: [] } })
    expect(root(h.container)).not.toBeNull()
    expect(text(h.container.querySelector('.fit-ai-conversations__empty'))).toBe('暂无历史会话')
    h.unmount()

    const h2 = mountVapor(FitAiConversations, {
      props: { items: [] },
      slots: {
        empty: () => el('span', '没有会话', 'empty-probe'),
        header: (p?: unknown) => {
          const { count, disabled } = p as { count: number; disabled: boolean }
          return el('span', `header:${count}:${String(disabled)}`, 'header-probe')
        },
        footer: (p?: unknown) => {
          const { count } = p as { count: number }
          return el('span', `footer:${count}`, 'footer-probe')
        },
      },
    })
    expect(text(h2.container.querySelector('.empty-probe'))).toBe('没有会话')
    expect(text(h2.container.querySelector('.header-probe'))).toBe('header:0:false')
    expect(text(h2.container.querySelector('.footer-probe'))).toBe('footer:0')
    const order = [...root(h2.container).children].map((child) => child.className)
    expect(order[0]).toContain('fit-ai-conversations__header')
    expect(order[order.length - 1]).toContain('fit-ai-conversations__footer')
    h2.unmount()
  })

  it('item 插槽：暴露 conversation/active/renaming/disabled/draft 与操作函数，替换整行内容', async () => {
    const items: FitAiConversation[] = [
      { id: 'c1', title: '会话一', updatedAt: 1000 },
      { id: 'c2', title: '会话二', updatedAt: 2000 },
    ]
    const slotProps: Record<string, Record<string, unknown>> = {}
    const h = mountVapor(FitAiConversations, {
      props: { items, modelValue: 'c1', renameable: true },
      slots: {
        item: (p?: unknown) => {
          const props = p as Record<string, unknown>
          const conversation = props.conversation as FitAiConversation
          slotProps[conversation.id] = props
          const node = document.createElement('button')
          node.type = 'button'
          node.className = 'slot-item'
          node.textContent = `${conversation.title}:${String(props.active)}:${String(props.renaming)}`
          return node as unknown as Block
        },
      },
    })
    const slotButtons = () => [...h.container.querySelectorAll<HTMLButtonElement>('.slot-item')]
    expect(slotButtons().map((button) => button.textContent)).toEqual([
      '会话一:true:false',
      '会话二:false:false',
    ])
    expect(h.container.querySelector('.fit-ai-conversations__item-main')).toBeNull()
    expect(h.container.querySelector('.fit-ai-conversations__rename')).toBeNull()
    expect(slotProps.c1?.disabled).toBe(false)
    expect((slotProps.c1!.conversation as FitAiConversation).updatedAt).toBe(1000)
    expect((slotProps.c2!.conversation as FitAiConversation).updatedAt).toBe(2000)

    const select = slotProps.c2!.select as (conversation: FitAiConversation) => void
    select(items[1]!)
    expect(h.emitted().select).toEqual([[items[1]]])
    expect(h.emitted()['update:modelValue']).toEqual([['c2']])

    const startRename = slotProps.c1!.startRename as (conversation: FitAiConversation) => void
    const setDraft = slotProps.c1!.setDraft as (value: string) => void
    const submitRename = slotProps.c1!.submitRename as (conversation: FitAiConversation) => void
    const cancelRename = slotProps.c1!.cancelRename as (
      conversation: FitAiConversation,
      restore?: boolean,
    ) => void
    startRename(items[0]!)
    await flush(h)
    expect(slotProps.c1?.renaming).toBe(true)
    expect(slotProps.c1?.draft).toBe('会话一')
    setDraft('重命名后')
    await flush(h)
    expect(slotProps.c1?.draft).toBe('重命名后')
    submitRename(items[0]!)
    await flush(h)
    expect(h.emitted().rename).toEqual([[{ id: 'c1', title: '重命名后' }]])
    expect(slotProps.c1?.renaming).toBe(false)
    startRename(items[0]!)
    await flush(h)
    expect(slotProps.c1?.renaming).toBe(true)
    cancelRename(items[0]!)
    await flush(h)
    expect(slotProps.c1?.renaming).toBe(false)
    expect(h.emitted().rename).toHaveLength(1)
    h.unmount()
  })

  it('i18n：en-US 文案、运行时切换与 label 覆盖优先', async () => {
    const h = mountWithLocale(FitAiConversations, {
      items: conversations,
      modelValue: null,
      renameable: true,
    })
    const nav = root(h.container)
    expect(nav.getAttribute('aria-label')).toBe('Conversation history')
    expect(renameButtons(h.container)[0]?.getAttribute('aria-label')).toBe('Rename 产品规划讨论')
    expect(text(h.container.querySelector('.fit-ai-conversations__group-title'))).toBe('今天')
    await h.setProps({ locale: 'zh-CN' })
    expect(nav.getAttribute('aria-label')).toBe('历史会话')
    expect(renameButtons(h.container)[0]?.getAttribute('aria-label')).toBe('重命名 产品规划讨论')
    h.unmount()

    const empty = mountWithLocale(FitAiConversations, { items: [] })
    expect(text(empty.container.querySelector('.fit-ai-conversations__empty'))).toBe(
      'No conversations yet',
    )
    empty.unmount()

    const pinned = mountWithLocale(FitAiConversations, {
      items: [{ id: 'p', title: 'Pinned one', pinned: true }],
    })
    expect(text(pinned.container.querySelector('.fit-ai-conversations__pinned-text'))).toBe(
      'Pinned',
    )
    pinned.unmount()

    const custom = mountVapor(FitAiConversations, {
      props: { items: conversations, label: '会话列表' },
    })
    expect(root(custom.container).getAttribute('aria-label')).toBe('会话列表')
    custom.unmount()
  })
})
