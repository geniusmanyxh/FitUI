import { describe, expect, it, vi } from 'vitest'
import { parseMarkdownBlocks } from '../parse'

// markdown-it 15 默认 normalizeLink 会对链接目标做空白裁剪/控制字符百分号编码，
// 常规输入到不了 link_open 规则「原始 href 含空白/控制字符」的分支。这里把依赖的
// normalizeLink 置为直通（原始 href 原样进入渲染规则），隔离验证规则自身的
// 归一化口径：target=_blank 判定必须与 isSafeLink 一样先剔除空白/控制字符
// （评审 minor-3）。validateLink 仍走真实 isSafeLink，白名单把关不受影响。
vi.mock('markdown-it', async (importOriginal) => {
  const mod = await importOriginal<typeof import('markdown-it')>()
  const MarkdownIt = mod.default
  return {
    ...mod,
    default: class extends MarkdownIt {
      constructor(...args: ConstructorParameters<typeof MarkdownIt>) {
        super(...args)
        this.normalizeLink = (url) => url
      }
    },
  }
})

function renderHtml(src: string): string {
  return parseMarkdownBlocks(src)
    .map((b) => (b.type === 'html' ? b.html : ''))
    .join('')
}

describe('link_open target 判定与 isSafeLink 归一化口径一致', () => {
  it('前导控制字符的 http/https 链接仍获得 target=_blank + rel=noopener noreferrer', () => {
    for (const prefix of ['\u0001', '\u0008', '\u001f', '\u007f']) {
      const html = renderHtml(`[x](<${prefix}https://example.com>)`)
      expect(html).toContain('target="_blank"')
      expect(html).toContain('rel="noopener noreferrer"')
    }
    const http = renderHtml('[x](<\u0001http://example.com>)')
    expect(http).toContain('target="_blank"')
    expect(http).toContain('rel="noopener noreferrer"')
  })

  it('前导/尾随空格的 http 链接获得 target=_blank + rel=noopener noreferrer', () => {
    const html = renderHtml('[x](< https://example.com >)')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('mailto/相对链接不加 target；危险协议仍被中和为纯文本', () => {
    expect(renderHtml('[x](mailto:a@b.com)')).not.toContain('target=')
    expect(renderHtml('[x](/path)')).not.toContain('target=')
    expect(renderHtml('[x](<java\tscript:alert(1)>)')).not.toContain('<a')
  })
})
