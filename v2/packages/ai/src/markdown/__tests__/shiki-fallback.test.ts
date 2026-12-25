import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitAiMarkdown from '../markdown.vue'

// shiki 动态 import 的两条防御路径：
// 1) 语言在本地白名单但不在 bundledLanguages → 纯文本兜底（不调用 codeToTokensBase）
// 2) chunk 加载失败 → catch 优雅降级，不产生未处理 rejection
afterEach(() => {
  vi.doUnmock('shiki')
})

describe('FitAiMarkdown shiki 降级路径', () => {
  it('bundledLanguages 不含该语言时纯文本兜底', async () => {
    const codeToTokensBase = vi.fn()
    vi.doMock('shiki', () => ({ bundledLanguages: {}, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst a = 1\n```' },
    })
    await new Promise((resolve) => setTimeout(resolve, 100))
    const el = h.container.querySelector('.fit-ai-markdown') as HTMLElement
    expect(codeToTokensBase).not.toHaveBeenCalled()
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    expect(el.querySelector('pre')?.textContent).toContain('const a = 1')
    h.unmount()
  })

  it('shiki chunk 加载失败优雅降级为纯文本', async () => {
    vi.doMock('shiki', () => {
      throw new Error('chunk load failed')
    })
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```ts\nconst x: number = 1\n```' },
    })
    await new Promise((resolve) => setTimeout(resolve, 100))
    const el = h.container.querySelector('.fit-ai-markdown') as HTMLElement
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    expect(el.querySelector('pre')?.textContent).toContain('const x: number = 1')
    h.unmount()
  })
})
