import { describe, expect, it } from 'vitest'
import type { ThemedToken } from 'shiki'
import {
  isHighlightableLang,
  isSafeLink,
  normalizeLang,
  parseMarkdownBlocks,
  toPlainLines,
  tokenTypeFromScopes,
} from '../parse'

describe('isSafeLink 协议白名单', () => {
  it('放行 http/https/mailto/tel 与无协议相对地址', () => {
    expect(isSafeLink('https://example.com')).toBe(true)
    expect(isSafeLink('http://example.com')).toBe(true)
    expect(isSafeLink('mailto:a@b.com')).toBe(true)
    expect(isSafeLink('tel:12345')).toBe(true)
    expect(isSafeLink('/relative/path')).toBe(true)
    expect(isSafeLink('#anchor')).toBe(true)
  })

  it('拒绝 javascript:/data:/vbscript:/file: 等其余协议', () => {
    expect(isSafeLink('javascript:alert(1)')).toBe(false)
    expect(isSafeLink('data:text/html,evil')).toBe(false)
    expect(isSafeLink('vbscript:msgbox(1)')).toBe(false)
    expect(isSafeLink('file:///etc/passwd')).toBe(false)
  })

  it('剔除空白/控制字符后判定，防 java\\tscript: 绕过', () => {
    expect(isSafeLink('java\tscript:alert(1)')).toBe(false)
    expect(isSafeLink('java\nscript:alert(1)')).toBe(false)
    expect(isSafeLink('\u0000javascript:alert(1)')).toBe(false)
    expect(isSafeLink('\u007fjavascript:alert(1)')).toBe(false)
    expect(isSafeLink(' https://example.com ')).toBe(true)
  })
})

describe('normalizeLang / isHighlightableLang', () => {
  it('别名归一化：js/ts/py/sh/shell/zsh/c++/cs/rs/rb/md/yml/docker', () => {
    expect(normalizeLang('js')).toBe('javascript')
    expect(normalizeLang('ts')).toBe('typescript')
    expect(normalizeLang('py')).toBe('python')
    expect(normalizeLang('sh')).toBe('bash')
    expect(normalizeLang('shell')).toBe('bash')
    expect(normalizeLang('zsh')).toBe('bash')
    expect(normalizeLang('c++')).toBe('cpp')
    expect(normalizeLang('cs')).toBe('csharp')
    expect(normalizeLang('rs')).toBe('rust')
    expect(normalizeLang('rb')).toBe('ruby')
    expect(normalizeLang('md')).toBe('markdown')
    expect(normalizeLang('yml')).toBe('yaml')
    expect(normalizeLang('docker')).toBe('dockerfile')
  })

  it('大小写与 info 元信息：取首个词并小写；空 info 归空串', () => {
    expect(normalizeLang('JS title="x"')).toBe('javascript')
    expect(normalizeLang('  Python  ')).toBe('python')
    expect(normalizeLang('')).toBe('')
    expect(normalizeLang('not-a-language')).toBe('not-a-language')
  })

  it('可高亮判定：白名单内 true；plaintext/text/空串/未知 false', () => {
    expect(isHighlightableLang('javascript')).toBe(true)
    expect(isHighlightableLang('go')).toBe(true)
    expect(isHighlightableLang('plaintext')).toBe(false)
    expect(isHighlightableLang('text')).toBe(false)
    expect(isHighlightableLang('')).toBe(false)
    expect(isHighlightableLang('not-a-language')).toBe(false)
  })
})

describe('parseMarkdownBlocks 顶层分块', () => {
  it('fence 提取语言与代码（去尾换行）；缩进代码块语言为空', () => {
    const blocks = parseMarkdownBlocks('```js meta\nconst a = 1\n```\n\n    const b = 2\n')
    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toEqual({ type: 'code', lang: 'javascript', code: 'const a = 1' })
    expect(blocks[1]).toEqual({ type: 'code', lang: '', code: 'const b = 2' })
  })

  it('列表内嵌套 fence 属于列表块 HTML，不单独成代码块', () => {
    const blocks = parseMarkdownBlocks('- 项目\n\n  ```js\n  const a = 1\n  ```\n')
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.type).toBe('html')
  })

  it('hr 与原始 HTML 块：HTML 转义', () => {
    const blocks = parseMarkdownBlocks('---\n\n<div>raw</div>\n')
    expect(blocks).toHaveLength(2)
    const html = blocks.map((b) => (b.type === 'html' ? b.html : '')).join('')
    expect(html).toContain('<hr>')
    expect(html).toContain('&lt;div&gt;raw&lt;/div&gt;')
  })

  it('相对链接渲染 anchor 无 target；mailto 图片降级 alt', () => {
    const blocks = parseMarkdownBlocks('[相对](/path)\n\n![图](mailto:a@b.com)')
    const html = blocks.map((b) => (b.type === 'html' ? b.html : '')).join('')
    expect(html).toContain('href="/path"')
    expect(html).not.toContain('target=')
    expect(html).not.toContain('<img')
    expect(html).toContain('图')
  })

  it('相对地址图片放行并带 alt', () => {
    const blocks = parseMarkdownBlocks('![本地图](/img/a.png)')
    const html = blocks.map((b) => (b.type === 'html' ? b.html : '')).join('')
    expect(html).toContain('<img src="/img/a.png" alt="本地图">')
  })
})

describe('toPlainLines / tokenTypeFromScopes', () => {
  it('toPlainLines：空行保留空数组占位', () => {
    expect(toPlainLines('a\n\nb')).toEqual([
      [{ text: 'a', type: 'plain' }],
      [],
      [{ text: 'b', type: 'plain' }],
    ])
  })

  function tokenWithScope(scopeName: string): ThemedToken {
    return {
      content: 'x',
      explanation: [{ content: 'x', scopes: [{ scopeName, themeMatches: [] }] }],
    } as unknown as ThemedToken
  }

  it('按最深层 scopeName 前缀映射全部语义类型', () => {
    expect(tokenTypeFromScopes(tokenWithScope('comment.line.double-slash.js'))).toBe('comment')
    expect(tokenTypeFromScopes(tokenWithScope('string.quoted.single.js'))).toBe('string')
    expect(tokenTypeFromScopes(tokenWithScope('constant.numeric.decimal.js'))).toBe('number')
    expect(tokenTypeFromScopes(tokenWithScope('keyword.operator.assignment.js'))).toBe('keyword')
    expect(tokenTypeFromScopes(tokenWithScope('storage.type.js'))).toBe('keyword')
    expect(tokenTypeFromScopes(tokenWithScope('entity.name.function.js'))).toBe('function')
    expect(tokenTypeFromScopes(tokenWithScope('support.function.console.js'))).toBe('function')
    expect(tokenTypeFromScopes(tokenWithScope('entity.name.tag.html'))).toBe('tag')
    expect(tokenTypeFromScopes(tokenWithScope('entity.other.attribute-name.html'))).toBe('attr')
    expect(tokenTypeFromScopes(tokenWithScope('variable.other.property.js'))).toBe('property')
    expect(tokenTypeFromScopes(tokenWithScope('support.type.property-name.css'))).toBe('property')
    expect(tokenTypeFromScopes(tokenWithScope('meta.object-literal.key.js'))).toBe('property')
    expect(tokenTypeFromScopes(tokenWithScope('punctuation.definition.string.js'))).toBe(
      'punctuation',
    )
    expect(tokenTypeFromScopes(tokenWithScope('variable.other.readwrite.js'))).toBe('plain')
  })

  it('无 explanation / 空 scopes 归 plain', () => {
    expect(tokenTypeFromScopes({ content: 'x' } as unknown as ThemedToken)).toBe('plain')
    expect(
      tokenTypeFromScopes({
        content: 'x',
        explanation: [{ content: 'x', scopes: [] }],
      } as unknown as ThemedToken),
    ).toBe('plain')
  })
})
