import { afterEach, describe, expect, it, vi } from 'vitest'
import { LruBlockCache } from '../cache'
import { IncrementalMarkdownParser } from '../incremental'
import { markdownEngine, parseMarkdownBlocks } from '../parse'
import type { FitAiMarkdownBlock } from '../parse'

afterEach(() => {
  vi.restoreAllMocks()
})

function chunkSteps(full: string, size: number): string[] {
  const steps: string[] = []
  for (let end = size; end < full.length; end += size) steps.push(full.slice(0, end))
  steps.push(full)
  return steps
}

/** 每一步增量解析结果必须与一次性完整解析深度相等。 */
function runSequence(
  steps: string[],
  parser = new IncrementalMarkdownParser(),
): {
  parser: IncrementalMarkdownParser
  snapshots: Array<{ blocks: FitAiMarkdownBlock[]; mode: string; fallback: string }>
} {
  const snapshots: Array<{ blocks: FitAiMarkdownBlock[]; mode: string; fallback: string }> = []
  for (const content of steps) {
    const blocks = parser.parse(content)
    expect(blocks, `等价失败于内容：${JSON.stringify(content)}`).toEqual(
      parseMarkdownBlocks(content),
    )
    snapshots.push({ blocks, mode: parser.lastStats.mode, fallback: parser.lastStats.fallback })
  }
  return { parser, snapshots }
}

function htmlOf(blocks: FitAiMarkdownBlock[]): string {
  return blocks
    .map((block) => (block.type === 'html' ? block.html : `[code:${block.lang}]`))
    .join('')
}

describe('IncrementalMarkdownParser 增量与完整解析等价', () => {
  it('纯文本逐字追加：等价、前缀块引用复用、解析字符数显著下降', () => {
    const full = '第一段文字，用于验证增量解析。\n\n第二段文字，继续追加内容。\n\n第三段结束。'
    const steps: string[] = []
    for (let i = 1; i <= full.length; i++) steps.push(full.slice(0, i))
    const { parser, snapshots } = runSequence(steps)
    const incremental = snapshots.filter((s) => s.mode === 'incremental')
    expect(incremental.length).toBeGreaterThan(0)
    // 找到完成第一段后的快照：后续追加第二段时第一段块对象应被复用
    const index = steps.indexOf('第一段文字，用于验证增量解析。\n\n第二')
    const next = snapshots[index + 1]
    expect(next?.mode).toBe('incremental')
    expect(next?.blocks[0]).toBe(snapshots[index]?.blocks[0])
    expect(parser.lastStats.parsedChars).toBeLessThan(parser.lastStats.totalChars)
    expect(parser.lastStats.reusedBlocks).toBeGreaterThanOrEqual(1)
  })

  it('围栏代码块流式：未闭合 → 闭合 → 后续段落，代码块完成后作为稳定前缀复用', () => {
    const steps = [
      '前置段落\n\n```js\nconst a = 1',
      '前置段落\n\n```js\nconst a = 1\nconst b = 2',
      '前置段落\n\n```js\nconst a = 1\nconst b = 2\n```',
      '前置段落\n\n```js\nconst a = 1\nconst b = 2\n```\n\n后置段落',
      '前置段落\n\n```js\nconst a = 1\nconst b = 2\n```\n\n后置段落继续',
    ]
    const { snapshots } = runSequence(steps)
    expect(snapshots[3]?.mode).toBe('incremental')
    expect(snapshots[3]?.blocks[1]).toBe(snapshots[2]?.blocks[1])
    expect(snapshots[3]?.blocks[1]).toEqual({
      type: 'code',
      lang: 'javascript',
      code: 'const a = 1\nconst b = 2',
    })
  })

  it('未闭合代码块在末尾：始终与完整解析一致', () => {
    const full = '```js\nconst a = 1\nconst b = 2\nconst c = 3'
    const { snapshots } = runSequence(chunkSteps(full, 5))
    for (const snapshot of snapshots) {
      expect(snapshot.blocks).toHaveLength(1)
      expect(snapshot.blocks[0]?.type).toBe('code')
    }
    // 只有单块文档无可复用前缀 → 走完整解析
    expect(snapshots[snapshots.length - 1]?.mode).toBe('full')
    expect(snapshots[snapshots.length - 1]?.fallback).toBe('prefix')
  })

  it('前有稳定段落的未闭合代码块：前缀复用，仅尾部代码块重解析', () => {
    const steps = [
      '前言段落\n\n```ts\nconst a = 1',
      '前言段落\n\n```ts\nconst a = 1\nconst b = 2',
      '前言段落\n\n```ts\nconst a = 1\nconst b = 2\n```',
    ]
    const { parser, snapshots } = runSequence(steps)
    expect(snapshots[1]?.mode).toBe('incremental')
    expect(snapshots[1]?.blocks[0]).toBe(snapshots[0]?.blocks[0])
    expect(parser.lastStats.parsedChars).toBeLessThan(parser.lastStats.totalChars)
  })

  it('表格逐行追加：表头/分隔行/行数据/表格后段落，表格完成后复用', () => {
    const tableDone = [
      '# 表格',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '| 3 | 4 |',
      '| 5 | 6 |',
    ].join('\n')
    const withPara = `${tableDone}\n\n表格后段落`
    const steps = [...chunkSteps(tableDone, 7), withPara, `${withPara}\n\n结尾`]
    const { snapshots } = runSequence(steps)
    const before = snapshots[steps.indexOf(withPara) - 1]?.blocks
    const after = snapshots[steps.indexOf(withPara)]?.blocks
    // 表格块与标题块在后续段落流式追加时被复用
    expect(before).toHaveLength(2)
    expect(after?.[0]).toBe(before?.[0])
    expect(after?.[1]).toBe(before?.[1])
    expect(snapshots[steps.indexOf(withPara)]?.mode).toBe('incremental')
  })

  it('表格被非行文本打断：与完整解析一致', () => {
    const steps = [
      '| A | B |\n| - | - |\n| 1 | 2 |',
      '| A | B |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |',
      '| A | B |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |\n\n普通段落',
      '| A | B |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |\n\n普通段落\n\n| C | D |\n| - | - |\n| 5 | 6 |',
    ]
    runSequence(steps)
  })

  it('列表流式：紧凑列表、松散列表跨空行合并、嵌套与有序列表', () => {
    runSequence([
      '- 项目一',
      '- 项目一\n- 项目二',
      '- 项目一\n- 项目二\n  - 子项 A',
      '- 项目一\n- 项目二\n  - 子项 A\n  - 子项 B',
    ])
    runSequence(['- a', '- a\n\n', '- a\n\n- b', '- a\n\n- b\n\npara', '- a\n\n- b\n\npara\n\n- c'])
    runSequence(['1. 甲', '1. 甲\n2. 乙', '1. 甲\n2. 乙\n3. 丙'])
  })

  it('列表与后续列表项跨空行合并边界：替换段落为列表项时回退完整解析且等价', () => {
    const parser = new IncrementalMarkdownParser()
    const first = parser.parse('- a\n\npara')
    expect(first).toEqual(parseMarkdownBlocks('- a\n\npara'))
    const second = parser.parse('- a\n\n- c')
    expect(parser.lastStats.mode).toBe('full')
    expect(second).toEqual(parseMarkdownBlocks('- a\n\n- c'))
    expect(second).toHaveLength(1)
  })

  it('缩进代码块跨空行合并边界：与完整解析一致', () => {
    const parser = new IncrementalMarkdownParser()
    parser.parse('    a\n\npara')
    const next = parser.parse('    a\n\n    b')
    expect(next).toEqual(parseMarkdownBlocks('    a\n\n    b'))
    expect(next).toHaveLength(1)
    expect(next[0]?.type).toBe('code')
  })

  it('行内代码/加粗/斜体/链接未闭合到闭合流式', () => {
    runSequence([
      '这是 `code',
      '这是 `code` 与 **bold',
      '这是 `code` 与 **bold** 以及 *italic*',
      '这是 `code` 与 **bold** 以及 *italic* 和 [链接](https://example.com',
      '这是 `code` 与 **bold** 以及 *italic* 和 [链接](https://example.com)',
    ])
  })

  it('setext 标题与 ATX 标题边界：与完整解析一致', () => {
    runSequence(['标题文字', '标题文字\n---', '标题文字\n---\n\n正文'])
    runSequence(['# 标题', '# 标题\n正文', '# 标题\n正文\n\n第二段'])
    // 非追加编辑：标题行替换为普通文本（无空行相邻 → 不得错误复用）
    const parser = new IncrementalMarkdownParser()
    parser.parse('foo\n# h')
    const next = parser.parse('foo\nbar')
    expect(next).toEqual(parseMarkdownBlocks('foo\nbar'))
    expect(next).toHaveLength(1)
  })

  it('引用 lazy continuation 流式：与完整解析一致', () => {
    runSequence(['> 引用', '> 引用\n续行', '> 引用\n续行\n\n新段', '> 引用\n续行\n\n新段\n\n结尾'])
  })

  it('原始 HTML 与未闭合 HTML 块流式：与完整解析一致', () => {
    runSequence([
      '<div>raw</div>',
      '<div>raw</div>\n\ntext',
      '<!-- comment',
      '<!-- comment -->\n\n后续',
    ])
  })

  it('引用定义引入或已存在时回退完整解析，结果与完整解析一致', () => {
    const parser = new IncrementalMarkdownParser()
    parser.parse('第一段\n\n[x][ref]')
    const withDef = '第一段\n\n[x][ref]\n\n[ref]: https://example.com'
    const blocks = parser.parse(withDef)
    expect(parser.lastStats.mode).toBe('full')
    expect(parser.lastStats.fallback).toBe('references')
    expect(blocks).toEqual(parseMarkdownBlocks(withDef))
    expect(htmlOf(blocks)).toContain('href="https://example.com"')

    const appended = `${withDef}\n\n新增段落`
    const next = parser.parse(appended)
    expect(parser.lastStats.mode).toBe('full')
    expect(parser.lastStats.fallback).toBe('references')
    expect(next).toEqual(parseMarkdownBlocks(appended))

    runSequence(chunkSteps('[Foo\n  bar]: /url\n\n[Foo bar]', 4), new IncrementalMarkdownParser())
  })

  it('非追加编辑回退完整解析，未变化块经块缓存复用对象', () => {
    const parser = new IncrementalMarkdownParser()
    const first = parser.parse('# 标题\n\n第一段\n\n第二段')
    const edited = parser.parse('# 标题\n\n第一段（修改）\n\n第二段')
    expect(parser.lastStats.mode).toBe('full')
    expect(parser.lastStats.fallback).toBe('prefix')
    expect(edited).toEqual(parseMarkdownBlocks('# 标题\n\n第一段（修改）\n\n第二段'))
    expect(edited[0]).toBe(first[0])
    expect(edited[2]).toBe(first[2])
    expect(parser.lastStats.reusedBlocks).toBe(2)
  })

  it('相同内容返回缓存数组（mode=cached，零解析）', () => {
    const parser = new IncrementalMarkdownParser()
    const content = '# 标题\n\n段落'
    const first = parser.parse(content)
    const second = parser.parse(content)
    expect(second).toBe(first)
    expect(parser.lastStats.mode).toBe('cached')
    expect(parser.lastStats.parsedChars).toBe(0)
    expect(parser.lastStats.reusedBlocks).toBe(first.length)
    expect(parser.lastStats.renderedBlocks).toBe(0)
  })

  it('空内容、纯空白与 CRLF/孤立 CR 混合换行：与完整解析一致', () => {
    const empty = new IncrementalMarkdownParser()
    expect(empty.parse('')).toEqual([])
    expect(empty.lastStats.mode).toBe('full')
    expect(empty.parse('   \n\n  ')).toEqual([])
    const crlf = '# 标题\r\n\r\n段落一\r\n\r\n段落二\r\n\r\n段落三'
    runSequence(chunkSteps(crlf, 6))
    const mixed = '---\r| C | D |\n| :- | -: |\n| 1 | 2 |\n\n\r\n段落\r与\n换行'
    runSequence(chunkSteps(mixed, 5))
  })

  it('未闭合围栏尾部换行属于代码内容：逐换行追加与完整解析一致', () => {
    runSequence(['```js\nx', '```js\nx\n', '```js\nx\n\n', '```js\nx\n\n\n'])
    runSequence([
      '段落\n\n```js\nconst a = 1',
      '段落\n\n```js\nconst a = 1\n',
      '段落\n\n```js\nconst a = 1\n\n',
    ])
  })

  it('列表内嵌套围栏尾部空行不被错误缓存复用：与完整解析一致', () => {
    const base = '- 列表项\n\n  -\t制表符列表字][ref]`   ```js\n   const indented = 1\n   ```'
    runSequence([base, `${base}\n`, `${base}\n\n`, `${base}\n\n\n`])
  })

  it('未使用引用定义或容器内引用定义引入时回退完整解析，结果与完整解析一致', () => {
    const parser = new IncrementalMarkdownParser()
    parser.parse('第一段\n\n[unused] 文本')
    const withUnused = '第一段\n\n[unused] 文本\n\n[unused]: https://example.com'
    const blocks = parser.parse(withUnused)
    expect(parser.lastStats.mode).toBe('full')
    expect(parser.lastStats.fallback).toBe('references')
    expect(blocks).toEqual(parseMarkdownBlocks(withUnused))

    const container = new IncrementalMarkdownParser()
    container.parse('前言段落\n\n> [qref]: https://example.com')
    const withUsage = '前言段落\n\n> [qref]: https://example.com\n\n[qref]'
    const containerBlocks = container.parse(withUsage)
    expect(container.lastStats.mode).toBe('full')
    expect(container.lastStats.fallback).toBe('references')
    expect(containerBlocks).toEqual(parseMarkdownBlocks(withUsage))
  })

  it('混合长文档分片流式：每步等价，累计解析字符数明显少于全文重解析', () => {
    const paragraphs = Array.from(
      { length: 24 },
      (_, i) => `第 ${i + 1} 段：混合文档流式等价验证，包含确定性内容与数字 ${(i * 37) % 100}。`,
    )
    const codeLines = Array.from({ length: 40 }, (_, i) => `const line${i + 1} = ${i + 1}`)
    const tableRows = Array.from({ length: 24 }, (_, i) => `| 行 ${i + 1} | ${(i * 13) % 100} |`)
    const full = [
      '# 混合文档',
      '',
      ...paragraphs.flatMap((p) => [p, '']),
      '```text',
      ...codeLines,
      '```',
      '',
      '| 列 A | 列 B |',
      '| --- | --- |',
      ...tableRows,
      '',
      '结束标记：流式输出完成。',
    ].join('\n')
    const steps = chunkSteps(full, 64)
    const parser = new IncrementalMarkdownParser()
    let fullParseChars = 0
    let incrementalChars = 0
    let incrementalSteps = 0
    for (const content of steps) {
      const blocks = parser.parse(content)
      expect(blocks).toEqual(parseMarkdownBlocks(content))
      fullParseChars += content.length
      incrementalChars += parser.lastStats.parsedChars
      if (parser.lastStats.mode === 'incremental') incrementalSteps += 1
    }
    expect(incrementalSteps).toBeGreaterThan(20)
    expect(incrementalChars).toBeLessThan(fullParseChars * 0.6)
  })

  it('块缓存容量受限时仍保持等价（淘汰不影响正确性）', () => {
    const cache = new LruBlockCache({ maxEntries: 1, maxChars: 64 })
    const parser = new IncrementalMarkdownParser({ cache })
    const steps = [
      '# 标题\n\n第一段\n\n第二段',
      '# 标题\n\n第一段（改）\n\n第二段',
      '# 标题\n\n第一段（改）\n\n第二段（改）',
      '# 标题\n\n第一段（改）\n\n第二段（改）\n\n第三段',
    ]
    runSequence(steps, parser)
    expect(cache.size).toBeLessThanOrEqual(1)
  })

  it('clear 重置状态与块缓存', () => {
    const parser = new IncrementalMarkdownParser()
    parser.parse('# 标题\n\n段落')
    parser.clear()
    expect(parser.lastStats.mode).toBe('full')
    const blocks = parser.parse('# 标题\n\n段落')
    expect(parser.lastStats.mode).toBe('full')
    expect(blocks).toEqual(parseMarkdownBlocks('# 标题\n\n段落'))
  })

  it('token 缺少 map 时标记不安全并回退完整解析（不缓存）', () => {
    const original = markdownEngine.parse.bind(markdownEngine)
    const spy = vi.spyOn(markdownEngine, 'parse').mockImplementationOnce((src, env) => {
      const tokens = original(src, env)
      const head = tokens[0]
      if (head) head.map = null
      return tokens
    })
    const parser = new IncrementalMarkdownParser()
    const first = parser.parse('# 标题\n\n段落')
    expect(parser.lastStats.mode).toBe('full')
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
    expect(first).toEqual(parseMarkdownBlocks('# 标题\n\n段落'))
    const second = parser.parse('# 标题\n\n段落\n\n第二段')
    expect(parser.lastStats.mode).toBe('full')
    expect(parser.lastStats.fallback).toBe('unsafe')
    expect(second).toEqual(parseMarkdownBlocks('# 标题\n\n段落\n\n第二段'))
  })
})
