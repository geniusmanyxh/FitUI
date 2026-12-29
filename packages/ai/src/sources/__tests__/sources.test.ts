import { createComponent, type Block, type VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiSources from '../sources.vue'
import type { FitAiSource } from '../types'

const sources: FitAiSource[] = [
  {
    id: 's1',
    title: '设计系统规范',
    url: 'https://example.com/design',
    site: 'example.com',
    snippet: '设计令牌与语义变量使用规范。',
  },
  { id: 's2', title: '站内文档', url: '/ai/installation' },
]

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-sources')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-ai-sources__item')]
}

function el(tag: string, text: string): Block {
  const node = document.createElement(tag)
  node.textContent = text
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

describe('FitAiSources', () => {
  it('默认渲染：role=group、ol/li 列表语义、序号、标题链接与站点/摘要', () => {
    const h = mountVapor(FitAiSources, { props: { sources } })
    const container = root(h.container)
    expect(container.getAttribute('role')).toBe('group')
    expect(container.getAttribute('aria-label')).toBe('来源')
    const list = container.querySelector('ol.fit-ai-sources__list')
    expect(list).not.toBeNull()
    const lis = items(h.container)
    expect(lis).toHaveLength(2)
    const indexes = [...h.container.querySelectorAll('.fit-ai-sources__index')]
    expect(indexes.map((node) => node.textContent)).toEqual(['1', '2'])
    expect(indexes.every((node) => node.getAttribute('aria-hidden') === 'true')).toBe(true)

    const links = [...h.container.querySelectorAll<HTMLAnchorElement>('a.fit-ai-sources__link')]
    expect(links).toHaveLength(2)
    expect(links[0]?.textContent?.trim()).toBe('设计系统规范')
    expect(links[0]?.getAttribute('href')).toBe('https://example.com/design')
    expect(links[0]?.getAttribute('target')).toBe('_blank')
    expect(links[0]?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(links[1]?.getAttribute('href')).toBe('/ai/installation')
    expect(h.container.querySelector('.fit-ai-sources__site')?.textContent).toBe('example.com')
    expect(h.container.querySelector('.fit-ai-sources__snippet')?.textContent).toBe(
      '设计令牌与语义变量使用规范。',
    )
    // 第二条无 site/snippet：不渲染 meta
    expect(lis[1]?.querySelector('.fit-ai-sources__meta')).toBeNull()
    h.unmount()
  })

  it('仅 site 或仅 snippet 时分别渲染元信息', () => {
    const h = mountVapor(FitAiSources, {
      props: {
        sources: [
          { id: 'a', title: '仅站点', url: 'https://example.com', site: '站点' },
          { id: 'b', title: '仅摘要', snippet: '摘要文本' },
        ],
      },
    })
    expect(h.container.querySelectorAll('.fit-ai-sources__meta')).toHaveLength(2)
    expect(h.container.querySelector('.fit-ai-sources__site')?.textContent).toBe('站点')
    expect(h.container.querySelectorAll('.fit-ai-sources__snippet')).toHaveLength(1)
    h.unmount()
  })

  it('安全 URL 渲染为链接（http/https/相对路径），点击 emit source-click 载荷为来源对象', () => {
    const list: FitAiSource[] = [
      { id: 'a', title: 'HTTPS', url: 'https://example.com/a' },
      { id: 'b', title: 'HTTP', url: 'http://example.com/b' },
      { id: 'c', title: '相对', url: '/guide/intro' },
      { id: 'd', title: '裸路径', url: 'guide/intro' },
    ]
    const h = mountVapor(FitAiSources, { props: { sources: list } })
    const anchors = [...h.container.querySelectorAll<HTMLAnchorElement>('a.fit-ai-sources__link')]
    expect(anchors).toHaveLength(4)
    expect(anchors.map((anchor) => anchor.getAttribute('href'))).toEqual([
      'https://example.com/a',
      'http://example.com/b',
      '/guide/intro',
      'guide/intro',
    ])
    expect(h.container.querySelector('.fit-ai-sources__trigger')).toBeNull()
    h.container.addEventListener('click', (event) => event.preventDefault())
    anchors[0]!.click()
    expect(h.emitted()['source-click']).toEqual([[list[0]]])
    anchors[2]!.click()
    expect(h.emitted()['source-click']).toEqual([[list[0]], [list[2]]])
    h.unmount()
  })

  it('危险 URL 降级为按钮：不渲染 href、不导航，仅触发 source-click 事件', () => {
    const list: FitAiSource[] = [
      { id: 'x', title: 'JS 协议', url: 'javascript:alert(1)' },
      { id: 'd', title: 'Data 协议', url: 'data:text/html,<script>alert(1)</script>' },
      { id: 'p', title: '协议相对', url: '//evil.example/x' },
      { id: 'n', title: '无链接' },
    ]
    const h = mountVapor(FitAiSources, { props: { sources: list } })
    expect(h.container.querySelectorAll('a')).toHaveLength(0)
    const triggers = [
      ...h.container.querySelectorAll<HTMLButtonElement>('.fit-ai-sources__trigger'),
    ]
    expect(triggers).toHaveLength(4)
    expect(triggers.every((trigger) => trigger.type === 'button')).toBe(true)
    expect(triggers.slice(0, 3).every((trigger) => trigger.classList.contains('is-unsafe'))).toBe(
      true,
    )
    expect(triggers[3]?.classList.contains('is-unsafe')).toBe(false)
    expect(h.container.innerHTML).not.toContain('javascript:')
    expect(h.container.innerHTML).not.toContain('href=')
    triggers[0]!.click()
    triggers[3]!.click()
    expect(h.emitted()['source-click']).toEqual([[list[0]], [list[3]]])
    h.unmount()
  })

  it('url 首尾空白被裁剪后再渲染', () => {
    const h = mountVapor(FitAiSources, {
      props: { sources: [{ id: 's', title: '带空白', url: '  https://example.com/x  ' }] },
    })
    expect(h.container.querySelector('a')?.getAttribute('href')).toBe('https://example.com/x')
    h.unmount()
  })

  it('max 折叠：默认展示前 max 条，展开/收起按钮带 aria-expanded 与数量文案', async () => {
    const list: FitAiSource[] = Array.from({ length: 5 }, (_, i) => ({
      id: `s${i}`,
      title: `来源 ${i + 1}`,
    }))
    const h = mountVapor(FitAiSources, { props: { sources: list, max: 2 } })
    expect(items(h.container)).toHaveLength(2)
    const toggle = h.container.querySelector<HTMLButtonElement>('.fit-ai-sources__toggle')
    expect(toggle).not.toBeNull()
    expect(toggle?.type).toBe('button')
    expect(toggle?.textContent?.trim()).toBe('展开其余 3 条来源')
    expect(toggle?.getAttribute('aria-expanded')).toBe('false')
    toggle!.click()
    await h.rerender()
    expect(items(h.container)).toHaveLength(5)
    expect(
      h.container.querySelector<HTMLButtonElement>('.fit-ai-sources__toggle')?.textContent?.trim(),
    ).toBe('收起来源')
    expect(
      h.container.querySelector('.fit-ai-sources__toggle')?.getAttribute('aria-expanded'),
    ).toBe('true')
    h.container.querySelector<HTMLButtonElement>('.fit-ai-sources__toggle')!.click()
    await h.rerender()
    expect(items(h.container)).toHaveLength(2)
    expect(
      h.container.querySelector('.fit-ai-sources__toggle')?.getAttribute('aria-expanded'),
    ).toBe('false')
    h.unmount()
  })

  it('max 边界：缺省/非正数/NaN/向下取整为 0 不限；max ≥ 长度不渲染切换；小数向下取整', () => {
    const list: FitAiSource[] = Array.from({ length: 4 }, (_, i) => ({
      id: `s${i}`,
      title: `来源 ${i + 1}`,
    }))
    for (const max of [undefined, 0, 0.5, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const h = mountVapor(FitAiSources, {
        props: max === undefined ? { sources: list } : { sources: list, max },
      })
      expect(items(h.container), String(max)).toHaveLength(4)
      expect(h.container.querySelector('.fit-ai-sources__toggle')).toBeNull()
      h.unmount()
    }
    const equal = mountVapor(FitAiSources, { props: { sources: list, max: 4 } })
    expect(items(equal.container)).toHaveLength(4)
    expect(equal.container.querySelector('.fit-ai-sources__toggle')).toBeNull()
    equal.unmount()
    const fraction = mountVapor(FitAiSources, { props: { sources: list, max: 1.9 } })
    expect(items(fraction.container)).toHaveLength(1)
    expect(fraction.container.querySelector('.fit-ai-sources__toggle')?.textContent?.trim()).toBe(
      '展开其余 3 条来源',
    )
    fraction.unmount()
  })

  it('max 响应式更新：隐藏数量与列表同步', async () => {
    const list: FitAiSource[] = Array.from({ length: 5 }, (_, i) => ({
      id: `s${i}`,
      title: `来源 ${i + 1}`,
    }))
    const h = mountVapor(FitAiSources, { props: { sources: list, max: 2 } })
    expect(items(h.container)).toHaveLength(2)
    await h.setProps({ max: 1 })
    expect(items(h.container)).toHaveLength(1)
    expect(h.container.querySelector('.fit-ai-sources__toggle')?.textContent?.trim()).toBe(
      '展开其余 4 条来源',
    )
    await h.setProps({ max: 10 })
    expect(items(h.container)).toHaveLength(5)
    expect(h.container.querySelector('.fit-ai-sources__toggle')).toBeNull()
    h.unmount()
  })

  it('空数组：无 empty 插槽时隐藏根节点；提供 empty 插槽时渲染插槽内容', async () => {
    const hidden = mountVapor(FitAiSources, { props: { sources: [] } })
    expect(hidden.container.querySelector('.fit-ai-sources')).toBeNull()
    hidden.unmount()

    const h = mountVapor(FitAiSources, {
      props: { sources: [] },
      slots: { empty: '暂无来源' },
    })
    expect(root(h.container)).not.toBeNull()
    expect(h.container.querySelector('ol')).toBeNull()
    expect(h.container.querySelector('.fit-ai-sources__empty')?.textContent).toBe('暂无来源')
    await h.setProps({ sources: [{ id: 's', title: '恢复来源' }] })
    expect(items(h.container)).toHaveLength(1)
    expect(h.container.querySelector('.fit-ai-sources__empty')).toBeNull()
    h.unmount()
  })

  it('item 插槽：作用域 { source, index } 替换默认内容，保留列表项与序号', () => {
    const h = mountVapor(FitAiSources, {
      props: { sources },
      slots: {
        item: (p?: unknown) => {
          const { source, index } = p as { source: FitAiSource; index: number }
          return el('span', `${source.title}@${index}`)
        },
      },
    })
    const lis = items(h.container)
    expect(lis).toHaveLength(2)
    expect(lis[0]?.querySelector('.fit-ai-sources__content span')?.textContent).toBe(
      '设计系统规范@0',
    )
    expect(lis[1]?.querySelector('.fit-ai-sources__content span')?.textContent).toBe('站内文档@1')
    expect(h.container.querySelector('a.fit-ai-sources__link')).toBeNull()
    expect(h.container.querySelectorAll('.fit-ai-sources__index')).toHaveLength(2)
    h.unmount()
  })

  it('i18n：en-US 文案、运行时切换 zh-CN、label 覆盖优先', async () => {
    const list: FitAiSource[] = Array.from({ length: 4 }, (_, i) => ({
      id: `s${i}`,
      title: `来源 ${i + 1}`,
    }))
    const h = mountWithLocale(FitAiSources, { sources: list, max: 1 })
    expect(root(h.container).getAttribute('aria-label')).toBe('Sources')
    expect(h.container.querySelector('.fit-ai-sources__toggle')?.textContent?.trim()).toBe(
      'Show 3 more sources',
    )
    h.container.querySelector<HTMLButtonElement>('.fit-ai-sources__toggle')!.click()
    await h.rerender()
    expect(h.container.querySelector('.fit-ai-sources__toggle')?.textContent?.trim()).toBe(
      'Show fewer sources',
    )
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('来源')
    expect(h.container.querySelector('.fit-ai-sources__toggle')?.textContent?.trim()).toBe(
      '收起来源',
    )
    h.unmount()

    const custom = mountWithLocale(FitAiSources, { sources: list, label: 'References' })
    expect(root(custom.container).getAttribute('aria-label')).toBe('References')
    custom.unmount()
  })
})
