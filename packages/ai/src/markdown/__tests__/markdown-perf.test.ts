// A07 Markdown 性能优化行为测试：帧批处理（合并/同步语义/清理）、块复用与增量解析、
// 高亮按块缓存（未变化不重复高亮、同内容去重）、无代码块零 shiki 加载、流式与完整渲染等价。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { IncrementalMarkdownParser } from '../incremental'
import FitAiMarkdown from '../markdown.vue'

type TokenLine = Array<{
  content: string
  explanation?: Array<{ scopes: Array<{ scopeName: string }> }>
}>

function keywordLine(text: string): TokenLine[] {
  return [[{ content: text, explanation: [{ scopes: [{ scopeName: 'keyword' }] }] }]]
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-markdown')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

afterEach(() => {
  vi.useRealTimers()
  vi.doUnmock('shiki')
  vi.restoreAllMocks()
})

describe('FitAiMarkdown 帧批处理', () => {
  it('同任务内 await nextTick 循环逐次同步提交（基准场景最终 DOM 立即可见）', async () => {
    const parseSpy = vi.spyOn(IncrementalMarkdownParser.prototype, 'parse')
    const h = mountVapor(FitAiMarkdown, { props: { content: '初始' } })
    expect(parseSpy).toHaveBeenCalledTimes(1)
    const el = root(h.container)
    const parts = ['第一段', '第一段\n\n第二段', '第一段\n\n第二段\n\n第三段']
    for (const content of parts) {
      await h.setProps({ content })
    }
    expect(el.textContent).toContain('第三段')
    expect(parseSpy).toHaveBeenCalledTimes(1 + parts.length)
    h.unmount()
  })

  it('跨任务同帧连续更新：首个立即提交，其余合并为帧末一次提交', async () => {
    vi.useFakeTimers({ now: 0 })
    const parseSpy = vi.spyOn(IncrementalMarkdownParser.prototype, 'parse')
    const h = mountVapor(FitAiMarkdown, { props: { content: '初始内容' } })
    const el = root(h.container)
    expect(parseSpy).toHaveBeenCalledTimes(1)

    // 任务 1：首个更新立即提交并开启帧窗口（rAF 在 t=16，任务标记在 t=0）
    await h.setProps({ content: '初始内容\n\n更新一' })
    expect(el.textContent).toContain('更新一')
    expect(parseSpy).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)

    // 同一帧内后续任务更新：合并到帧末
    await h.setProps({ content: '初始内容\n\n更新一\n\n更新二' })
    await vi.advanceTimersByTimeAsync(1)
    await h.setProps({ content: '初始内容\n\n更新一\n\n更新二\n\n更新三' })
    expect(el.textContent).toContain('更新一')
    expect(el.textContent).not.toContain('更新三')
    expect(parseSpy).toHaveBeenCalledTimes(2)

    // 帧末 rAF：一次提交合并后的最新内容
    await vi.advanceTimersByTimeAsync(16)
    expect(el.textContent).toContain('更新三')
    expect(parseSpy).toHaveBeenCalledTimes(3)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('卸载时取消挂起的帧与任务回调，不产生悬空计时器', async () => {
    vi.useFakeTimers({ now: 0 })
    const h = mountVapor(FitAiMarkdown, { props: { content: '初始内容' } })
    await h.setProps({ content: '初始内容\n\n更新一' })
    await vi.advanceTimersByTimeAsync(1)
    await h.setProps({ content: '初始内容\n\n更新一\n\n更新二' })
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(32)
    expect(document.querySelector('.fit-ai-markdown')).toBeNull()
  })
})

describe('FitAiMarkdown 块缓存与增量解析', () => {
  it('追加内容时未变化块 DOM 节点保留，且使用增量解析复用稳定前缀', async () => {
    const original = IncrementalMarkdownParser.prototype.parse
    const modes: string[] = []
    vi.spyOn(IncrementalMarkdownParser.prototype, 'parse').mockImplementation(function (
      this: IncrementalMarkdownParser,
      content: string,
    ) {
      const result = original.call(this, content)
      modes.push(this.lastStats.mode)
      return result
    })
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '# 标题\n\n正文一\n\n```text\nline1\nline2\n```',
      },
    })
    const el = root(h.container)
    const heading = el.querySelector('h1')
    const paragraph = el.querySelector('p')
    const pre = el.querySelector('pre')
    expect(heading).not.toBeNull()
    expect(paragraph).not.toBeNull()
    expect(pre).not.toBeNull()
    await h.setProps({
      content: '# 标题\n\n正文一\n\n```text\nline1\nline2\n```\n\n正文二追加',
    })
    expect(modes).toContain('incremental')
    expect(el.querySelector('h1')).toBe(heading)
    expect(el.querySelector('p')).toBe(paragraph)
    expect(el.querySelector('pre')).toBe(pre)
    expect(el.textContent).toContain('正文二追加')
    h.unmount()
  })

  it('流式增量渲染 DOM 与一次性完整解析渲染一致（代码块/表格/列表/段落）', async () => {
    const full = [
      '# 标题',
      '',
      '段落一，含 `行内代码` 与 **加粗**。',
      '',
      '- 甲',
      '- 乙',
      '',
      '```text',
      'const a = 1',
      'const b = 2',
      '```',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '| 3 | 4 |',
      '',
      '结尾段落。',
    ].join('\n')
    const h = mountVapor(FitAiMarkdown, { props: { content: '' } })
    for (let end = 16; end < full.length; end += 16) {
      await h.setProps({ content: full.slice(0, end) })
    }
    await h.setProps({ content: full })
    const streamed = root(h.container).innerHTML
    h.unmount()

    const fresh = mountVapor(FitAiMarkdown, { props: { content: full } })
    expect(streamed).toBe(root(fresh.container).innerHTML)
    fresh.unmount()
  })
})

describe('FitAiMarkdown 高亮按块缓存与按需加载', () => {
  it('未变化代码块不重复高亮（其他块更新仅解析新内容）', async () => {
    const codeToTokensBase = vi.fn(async (code: string) => keywordLine(code))
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst a = 1\n```\n\n第一段' },
    })
    const el = root(h.container)
    await vi.waitFor(
      () => expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull(),
      { timeout: 15000 },
    )
    expect(codeToTokensBase).toHaveBeenCalledTimes(1)
    const pre = el.querySelector('pre')
    await h.setProps({ content: '```js\nconst a = 1\n```\n\n第一段追加' })
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(codeToTokensBase).toHaveBeenCalledTimes(1)
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull()
    expect(el.querySelector('pre')).toBe(pre)
    expect(el.textContent).toContain('第一段追加')
    h.unmount()
  })

  it('同一内容中重复的相同代码块只高亮一次并复用结果', async () => {
    const codeToTokensBase = vi.fn(async (code: string) => keywordLine(code))
    vi.doMock('shiki', () => ({ bundledLanguages: { javascript: {} }, codeToTokensBase }))
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst a = 1\n```\n\n```js\nconst a = 1\n```' },
    })
    const el = root(h.container)
    await vi.waitFor(
      () => expect(el.querySelectorAll('.fit-ai-markdown__token--keyword')).toHaveLength(2),
      { timeout: 15000 },
    )
    expect(codeToTokensBase).toHaveBeenCalledTimes(1)
    h.unmount()
  })

  it('无代码块或仅纯文本/未知语言代码块时不加载 shiki 模块', async () => {
    let importCount = 0
    const codeToTokensBase = vi.fn(async (code: string) => keywordLine(code))
    vi.doMock('shiki', () => {
      importCount += 1
      return { bundledLanguages: { javascript: {} }, codeToTokensBase }
    })
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '# 纯文本\n\n```plaintext\nconst a = 1\n```\n\n```unknown\nfoo\n```\n\n段落',
      },
    })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(importCount).toBe(0)
    expect(codeToTokensBase).not.toHaveBeenCalled()
    h.unmount()
  })
})
