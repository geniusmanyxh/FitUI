// A07 增量解析确定性模糊等价测试：固定种子生成 Markdown 片段组合与随机编辑/逐字追加序列，
// 每一步断言 IncrementalMarkdownParser 与一次性完整解析 parseMarkdownBlocks 深度相等。
import { describe, expect, it } from 'vitest'
import { LruBlockCache } from '../cache'
import { IncrementalMarkdownParser } from '../incremental'
import { parseMarkdownBlocks } from '../parse'

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FRAGMENTS = [
  '# 标题',
  '## 二级标题',
  '段落文字，含 **加粗** 与 `code`。',
  '第二段落，含[链接](https://example.com)与 ![图](https://example.com/a.png)。',
  '- 项目一',
  '- 项目二',
  '  - 子项',
  '1. 有序一',
  '2. 有序二',
  '> 引用行',
  '> 第二引用行',
  '```js\nconst a = 1\n```',
  '```text\nplain line\n\nblank line\n```',
  '~~~ts\nconst x = 1\n~~~',
  '```js\nconst unclosed = 1',
  '| A | B |\n| - | - |\n| 1 | 2 |',
  '| C | D |\n| :-- | --: |\n| 3 | 4 |\n| 5 | 6 |',
  '---',
  '***',
  '    indented code',
  '<div>raw</div>',
  '<!-- comment -->',
  '[ref]: https://example.com',
  '[ref] 与 [文字][ref]',
  '标题\n===',
  '标题二\n---',
  '第一行  \n第二行',
  '原始 <img src=x onerror=alert(1)> 文本',
  '[危险](javascript:alert(1))',
  '- 列表项\n  续行',
  '- 列表项\n\n  第二段',
  '> 引用\n> [qref]: https://example.com',
  '> 引用\n> [qref]',
  '\t缩进制表符代码',
  '-\t制表符列表',
  '````md\n```js\nconst a = 1\n```\n````',
  '   ```js\n   const indented = 1\n   ```',
  '~~~\n未闭合波浪围栏',
  '`行内\n代码跨行`',
  '[ref][] 与 [ref]',
  '   \n\n',
  '[unused]: https://example.com',
  '- [itemref]: https://example.com\n\n[itemref]',
]

const SEPARATORS = ['', '\n', '\n\n', '\n\n\n', '   \n\n']

function checkStep(parser: IncrementalMarkdownParser, content: string): void {
  const blocks = parser.parse(content)
  expect(blocks, `等价失败于内容：${JSON.stringify(content)}`).toEqual(parseMarkdownBlocks(content))
}

describe('IncrementalMarkdownParser 确定性模糊等价', () => {
  it('随机片段组合与随机编辑序列逐步等价（多随机种子）', () => {
    for (const seed of [20261230, 20261231, 20261232]) {
      const random = mulberry32(seed)
      const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T
      for (let doc = 0; doc < 160; doc++) {
        const count = 1 + Math.floor(random() * 7)
        let content = ''
        for (let i = 0; i < count; i++) {
          if (i > 0) content += pick(SEPARATORS)
          content += pick(FRAGMENTS)
        }
        const parser = new IncrementalMarkdownParser()
        checkStep(parser, content)
        const steps = 2 + Math.floor(random() * 6)
        for (let step = 0; step < steps; step++) {
          const action = random()
          if (action < 0.35) {
            content += `${pick(SEPARATORS)}${pick(FRAGMENTS)}`
          } else if (action < 0.5) {
            content += pick(['\n', '\n\n', '  ', '`', '**', '| x | y |\n', '```', '[ref]'])
          } else if (action < 0.75 && content.length > 1) {
            const start = Math.floor(random() * content.length)
            const end = start + Math.floor(random() * (content.length - start))
            content = content.slice(0, start) + pick(FRAGMENTS) + content.slice(end)
          } else if (content.length > 1) {
            const start = Math.floor(random() * content.length)
            const end = start + 1 + Math.floor(random() * (content.length - start))
            content = content.slice(0, start) + content.slice(end)
          }
          checkStep(parser, content)
        }
      }
    }
  })

  it('小容量块缓存（频繁淘汰）下随机编辑仍逐步等价', () => {
    const random = mulberry32(20261233)
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T
    for (let doc = 0; doc < 80; doc++) {
      let content = ''
      const count = 1 + Math.floor(random() * 5)
      for (let i = 0; i < count; i++) {
        if (i > 0) content += pick(SEPARATORS)
        content += pick(FRAGMENTS)
      }
      const parser = new IncrementalMarkdownParser({
        cache: new LruBlockCache({ maxEntries: 2, maxChars: 24 }),
      })
      checkStep(parser, content)
      for (let step = 0; step < 5; step++) {
        const action = random()
        if (action < 0.4) {
          content += `${pick(SEPARATORS)}${pick(FRAGMENTS)}`
        } else if (content.length > 1) {
          const start = Math.floor(random() * content.length)
          const end = start + Math.floor(random() * (content.length - start))
          content = content.slice(0, start) + pick(FRAGMENTS) + content.slice(end)
        }
        checkStep(parser, content)
      }
    }
  })

  it('复杂文档逐字符追加逐步等价', () => {
    const docs = [
      '前言\n\n- 项目一\n\n- 项目二\n\n后续段落',
      '标题\n===\n\n正文\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n结尾',
      '段落\n\n```js\nconst a = 1\n\nconst b = 2\n```\n\n尾部',
      '前文\n\n[x][ref]\n\n[ref]: https://example.com\n\n后文',
      '    indented\n\n    more\n\npara\n\n- a\n\n- b\n\n> quote\nlazy',
      '<div>raw</div>\n\ntext\n\n<!-- comment\nspan -->\n\nend',
      'A\r\n\r\nB\r\n\r\n```js\r\nconst c = 1\r\n```\r\n\r\nC',
      'foo\n# h\nbar\n\n---\n\n1. one\n2. two\n\n    code\n\nafter',
    ]
    for (const doc of docs) {
      const parser = new IncrementalMarkdownParser()
      for (let end = 1; end <= doc.length; end++) {
        checkStep(parser, doc.slice(0, end))
      }
    }
  })
})
