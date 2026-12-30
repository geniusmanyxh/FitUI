// 增量 Markdown 解析（纯逻辑，无 Vue 依赖）：
// - 稳定前缀块复用：流式追加时未变化块不重解析/不重建；
// - 尾部块重新解析：仅处理仍在生成的尾部内容；
// - 无法保证解析一致性时回退完整解析（引用定义、非追加编辑、边界不安全、token 缺 map）；
// - 块级 LRU 缓存：按块原文键复用已渲染块（全量编辑场景下未变化块亦不重渲染）。
import type { Token } from 'markdown-it'
import { LruBlockCache } from './cache'
import { groupTopLevelTokens, markdownEngine, renderTopLevelBlock } from './parse'
import type { FitAiMarkdownBlock } from './parse'

export type MarkdownParseMode = 'full' | 'incremental' | 'cached'

/** 回退原因：none=正常；prefix=无可复用稳定前缀或前缀不匹配；references=引用定义；unsafe=边界/token 不安全。 */
export type MarkdownParseFallback = 'none' | 'prefix' | 'references' | 'unsafe'

export interface MarkdownParseStats {
  mode: MarkdownParseMode
  fallback: MarkdownParseFallback
  /** 本次交给 markdown-it 的字符数（完整解析=全文，增量=尾部，缓存命中=0）。 */
  parsedChars: number
  totalChars: number
  reusedBlocks: number
  renderedBlocks: number
}

interface BlockMeta {
  tokenType: string
  startLine: number
  endLine: number
  startOffset: number
  endOffset: number
}

interface DocumentParseResult {
  blocks: FitAiMarkdownBlock[]
  metas: BlockMeta[]
  hasReferences: boolean
  safe: boolean
  reused: number
  rendered: number
}

/** 可与后续块跨空行合并的顶层块类型（需并入重解析尾部以保证等价）。 */
const MERGEABLE_TOKEN_TYPES = new Set(['bullet_list_open', 'ordered_list_open', 'code_block'])

/** 行首字符偏移：与 markdown-it 换行归一化一致（`\r\n`、孤立 `\r`、`\n` 均计为一次换行）。 */
function lineOffsets(content: string): number[] {
  const offsets = [0]
  for (let i = 0; i < content.length; i++) {
    const code = content.charCodeAt(i)
    if (code === 13) {
      if (content.charCodeAt(i + 1) === 10) i += 1
      offsets.push(i + 1)
    } else if (code === 10) {
      offsets.push(i + 1)
    }
  }
  return offsets
}

function countNewlines(text: string): number {
  let count = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code === 13) {
      if (text.charCodeAt(i + 1) === 10) i += 1
      count += 1
    } else if (code === 10) {
      count += 1
    }
  }
  return count
}

function cacheKeyOf(source: string): string {
  return source.replace(/(?:\r\n|\r|\n)+$/, '')
}

function hasReferences(env: Record<string, unknown>): boolean {
  const references = env.references as Record<string, unknown> | undefined
  return references !== undefined && Object.keys(references).length > 0
}

function buildBlock(
  slice: Token[],
  source: string,
  references: boolean,
  cache: LruBlockCache,
): { block: FitAiMarkdownBlock; reused: boolean } {
  const head = slice[0] as Token
  if (references) return { block: renderTopLevelBlock(slice), reused: false }
  const isCode = slice.length === 1 && (head.type === 'fence' || head.type === 'code_block')
  if (isCode) {
    // 代码块以最终语言与代码为键：未闭合围栏的尾部换行属于代码内容，不能按原文去尾换行归一。
    const block = renderTopLevelBlock(slice) as Extract<FitAiMarkdownBlock, { type: 'code' }>
    const key = `code\u0000${block.lang}\u0000${block.code}`
    const cached = cache.get(key)
    if (cached !== undefined) return { block: cached, reused: true }
    cache.set(key, block)
    return { block, reused: false }
  }
  // 仅叶子块（段落/标题/表格/分割线）渲染结果与块末尾换行无关，可按去尾换行原文缓存；
  // 列表/引用等容器块尾部空行可能进入嵌套块内容（如列表内围栏代码块），必须用原始原文键。
  const normalizeTrailing =
    head.type === 'paragraph_open' ||
    head.type === 'heading_open' ||
    head.type === 'table_open' ||
    head.type === 'hr'
  const key = `html\u0000${head.type}\u0000${normalizeTrailing ? cacheKeyOf(source) : source}`
  const cached = cache.get(key)
  if (cached !== undefined) return { block: cached, reused: true }
  const block = renderTopLevelBlock(slice)
  cache.set(key, block)
  return { block, reused: false }
}

function parseDocument(content: string, cache: LruBlockCache): DocumentParseResult {
  const env: Record<string, unknown> = {}
  const tokens = markdownEngine.parse(content, env)
  const references = hasReferences(env)
  const groups = groupTopLevelTokens(tokens)
  const offsets = lineOffsets(content)
  const blocks: FitAiMarkdownBlock[] = []
  const metas: BlockMeta[] = []
  let safe = true
  let reused = 0
  let rendered = 0
  for (const slice of groups) {
    const head = slice[0] as Token
    const map = head.map as [number, number] | null
    if (!map) {
      safe = false
      blocks.push(renderTopLevelBlock(slice))
      rendered += 1
      metas.push({
        tokenType: head.type,
        startLine: -1,
        endLine: -1,
        startOffset: 0,
        endOffset: 0,
      })
      continue
    }
    const startLine = map[0]
    const endLine = map[1]
    const startOffset = offsets[startLine] as number
    const endOffset = offsets[endLine] ?? content.length
    const source = content.slice(startOffset, endOffset)
    const built = buildBlock(slice, source, references, cache)
    if (built.reused) reused += 1
    else rendered += 1
    blocks.push(built.block)
    metas.push({ tokenType: head.type, startLine, endLine, startOffset, endOffset })
  }
  return { blocks, metas, hasReferences: references, safe, reused, rendered }
}

/**
 * 计算安全尾部起点：最后一个块始终视为活动尾部（可能继续增长），
 * 向前合并所有「无空行相邻」或「列表/缩进代码块（可跨空行合并）」的前置块，
 * 保证前缀与尾部独立解析结果与完整解析一致。
 */
function computeTailIndex(metas: BlockMeta[]): number {
  if (metas.length === 0) return 0
  let tail = metas.length - 1
  while (tail > 0) {
    const prev = metas[tail - 1] as BlockMeta
    const cur = metas[tail] as BlockMeta
    const adjacent = cur.startLine <= prev.endLine
    const mergeable = MERGEABLE_TOKEN_TYPES.has(prev.tokenType)
    if (!adjacent && !mergeable) break
    tail -= 1
  }
  return tail
}

export interface IncrementalMarkdownParserOptions {
  cache?: LruBlockCache
}

export class IncrementalMarkdownParser {
  private readonly cache: LruBlockCache
  private content = ''
  private blocks: FitAiMarkdownBlock[] = []
  private metas: BlockMeta[] = []
  private prefixCount = 0
  private prefixText = ''
  private reusable = false
  private hasParsed = false
  private unsafeReason: 'none' | 'references' | 'unsafe' = 'none'

  /** 最近一次 parse 的模式与工作量统计（测试/基准证据）。 */
  lastStats: MarkdownParseStats = {
    mode: 'full',
    fallback: 'none',
    parsedChars: 0,
    totalChars: 0,
    reusedBlocks: 0,
    renderedBlocks: 0,
  }

  constructor(options: IncrementalMarkdownParserOptions = {}) {
    this.cache = options.cache ?? new LruBlockCache()
  }

  clear(): void {
    this.cache.clear()
    this.content = ''
    this.blocks = []
    this.metas = []
    this.prefixCount = 0
    this.prefixText = ''
    this.reusable = false
    this.hasParsed = false
    this.unsafeReason = 'none'
    this.lastStats = {
      mode: 'full',
      fallback: 'none',
      parsedChars: 0,
      totalChars: 0,
      reusedBlocks: 0,
      renderedBlocks: 0,
    }
  }

  parse(content: string): FitAiMarkdownBlock[] {
    if (this.hasParsed && content === this.content) {
      this.lastStats = {
        mode: 'cached',
        fallback: 'none',
        parsedChars: 0,
        totalChars: content.length,
        reusedBlocks: this.blocks.length,
        renderedBlocks: 0,
      }
      return this.blocks
    }
    if (
      this.reusable &&
      this.prefixCount > 0 &&
      content.startsWith(this.prefixText) &&
      content.length > this.prefixText.length
    ) {
      const tail = content.slice(this.prefixText.length)
      const tailResult = parseDocument(tail, this.cache)
      if (!tailResult.hasReferences && tailResult.safe) {
        const prefixUsed = this.prefixCount
        const prefixBlocks = this.blocks.slice(0, prefixUsed)
        const blocks = [...prefixBlocks, ...tailResult.blocks]
        const lineShift = countNewlines(this.prefixText)
        const charShift = this.prefixText.length
        const tailMetas = tailResult.metas.map((meta) => ({
          ...meta,
          startLine: meta.startLine + lineShift,
          endLine: meta.endLine + lineShift,
          startOffset: meta.startOffset + charShift,
          endOffset: meta.endOffset + charShift,
        }))
        const metas = [...this.metas.slice(0, prefixUsed), ...tailMetas]
        this.updateReusableState(content, blocks, metas)
        this.lastStats = {
          mode: 'incremental',
          fallback: 'none',
          parsedChars: tail.length,
          totalChars: content.length,
          reusedBlocks: prefixUsed + tailResult.reused,
          renderedBlocks: tailResult.rendered,
        }
        return blocks
      }
      return this.fullParse(content, tailResult.hasReferences ? 'references' : 'unsafe')
    }
    const fallback: MarkdownParseFallback = !this.hasParsed
      ? 'none'
      : this.reusable
        ? 'prefix'
        : this.unsafeReason
    return this.fullParse(content, fallback)
  }

  private fullParse(content: string, fallback: MarkdownParseFallback): FitAiMarkdownBlock[] {
    const result = parseDocument(content, this.cache)
    const reusable = !result.hasReferences && result.safe
    this.content = content
    this.blocks = result.blocks
    this.metas = result.metas
    this.hasParsed = true
    this.reusable = reusable
    this.unsafeReason = result.hasReferences ? 'references' : result.safe ? 'none' : 'unsafe'
    if (reusable) {
      const tailIndex = computeTailIndex(result.metas)
      this.prefixCount = tailIndex
      this.prefixText =
        tailIndex > 0 ? content.slice(0, (result.metas[tailIndex] as BlockMeta).startOffset) : ''
    } else {
      this.prefixCount = 0
      this.prefixText = ''
    }
    this.lastStats = {
      mode: 'full',
      fallback,
      parsedChars: content.length,
      totalChars: content.length,
      reusedBlocks: result.reused,
      renderedBlocks: result.rendered,
    }
    return result.blocks
  }

  private updateReusableState(
    content: string,
    blocks: FitAiMarkdownBlock[],
    metas: BlockMeta[],
  ): void {
    this.content = content
    this.blocks = blocks
    this.metas = metas
    this.hasParsed = true
    this.reusable = true
    this.unsafeReason = 'none'
    const tailIndex = computeTailIndex(metas)
    this.prefixCount = tailIndex
    this.prefixText =
      tailIndex > 0 ? content.slice(0, (metas[tailIndex] as BlockMeta).startOffset) : ''
  }
}
