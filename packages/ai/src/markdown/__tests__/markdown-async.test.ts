// E02 优先补测：Markdown 异步高亮失败、在途竞态与组件卸载清理。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitAiMarkdown from '../markdown.vue'

type TokenLine = Array<{
  content: string
  explanation?: Array<{ scopes: Array<{ scopeName: string }> }>
}>

function keywordLine(text: string): TokenLine[] {
  return [[{ content: text, explanation: [{ scopes: [{ scopeName: 'keyword' }] }] }]]
}

afterEach(() => {
  vi.doUnmock('shiki')
})

describe('FitAiMarkdown 异步高亮失败与卸载（补充）', () => {
  it('卸载时在途 codeToTokensBase 完成后不写回状态、不抛错', async () => {
    let release: ((lines: TokenLine[]) => void) | undefined
    const codeToTokensBase = vi.fn(
      () =>
        new Promise<TokenLine[]>((resolve) => {
          release = resolve
        }),
    )
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, { props: { content: '```js\nconst a = 1\n```' } })
    await vi.waitFor(() => expect(codeToTokensBase).toHaveBeenCalledTimes(1))
    h.unmount()
    expect(() => release?.(keywordLine('const'))).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.querySelector('.fit-ai-markdown')).toBeNull()
  })

  it('在途高亮期间内容变更：旧结果丢弃，仅最新内容生效', async () => {
    const resolvers: Record<string, (lines: TokenLine[]) => void> = {}
    const codeToTokensBase = vi.fn(
      (code: string) =>
        new Promise<TokenLine[]>((resolve) => {
          resolvers[code] = resolve
        }),
    )
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, { props: { content: '```js\nconst a = 1\n```' } })
    await vi.waitFor(() => expect(resolvers['const a = 1']).toBeTypeOf('function'))
    await h.setProps({ content: '```js\nconst b = 2\n```' })
    await vi.waitFor(() => expect(resolvers['const b = 2']).toBeTypeOf('function'))
    const el = h.container.querySelector('.fit-ai-markdown') as HTMLElement
    // 旧内容先返回：序号不匹配，丢弃
    resolvers['const a = 1']?.(keywordLine('const'))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(el.textContent).toContain('const b = 2')
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    // 新内容返回：生效
    resolvers['const b = 2']?.(keywordLine('const'))
    await vi.waitFor(() =>
      expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull(),
    )
    expect(el.querySelector('.fit-ai-markdown__token--keyword')?.textContent).toBe('const')
    h.unmount()
  })

  it('codeToTokensBase 拒绝时优雅降级为纯文本，无未处理 rejection', async () => {
    const codeToTokensBase = vi.fn(() => Promise.reject(new Error('tokenize failed')))
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, { props: { content: '```js\nconst a = 1\n```' } })
    await vi.waitFor(() => expect(codeToTokensBase).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 50))
    const el = h.container.querySelector('.fit-ai-markdown') as HTMLElement
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    expect(el.querySelector('pre')?.textContent).toContain('const a = 1')
    h.unmount()
  })

  it('相同语言与代码块复用缓存：新增相同块不重复高亮', async () => {
    const codeToTokensBase = vi.fn(async (code: string) => keywordLine(code))
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, { props: { content: '```js\nconst a = 1\n```' } })
    await vi.waitFor(() =>
      expect(h.container.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull(),
    )
    expect(codeToTokensBase).toHaveBeenCalledTimes(1)
    await h.setProps({ content: '```js\nconst a = 1\n```\n\n```js\nconst b = 2\n```' })
    await vi.waitFor(() => expect(codeToTokensBase).toHaveBeenCalledTimes(2))
    expect(h.container.querySelectorAll('.fit-ai-markdown__token--keyword')).toHaveLength(2)
    h.unmount()
  })

  it('空 alt 图片与不安全协议图片降级为文本', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '![](https://example.com/a.png)\n\n![危险](mailto:a@b.com)' },
    })
    const el = h.container.querySelector('.fit-ai-markdown') as HTMLElement
    const imgs = el.querySelectorAll('img')
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.getAttribute('alt')).toBe('')
    expect(el.textContent).toContain('危险')
    h.unmount()
  })
})
