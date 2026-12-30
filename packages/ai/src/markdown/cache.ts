// 块级 LRU 缓存（纯逻辑，无 Vue 依赖）：按块原文键复用已解析/已渲染块。
// 限制条目数与键总字符数，避免流式过程中历史块缓存无限增长；组件卸载/清理时清空。
import type { FitAiMarkdownBlock } from './parse'

export interface LruBlockCacheOptions {
  /** 最大缓存条目数（默认 128）。 */
  maxEntries?: number
  /** 键总字符上限（默认 128 KiB）。 */
  maxChars?: number
}

const DEFAULT_MAX_ENTRIES = 128
const DEFAULT_MAX_CHARS = 128 * 1024

export class LruBlockCache {
  private readonly maxEntries: number
  private readonly maxChars: number
  private readonly entries = new Map<string, FitAiMarkdownBlock>()
  private totalChars = 0

  constructor(options: LruBlockCacheOptions = {}) {
    this.maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES
    this.maxChars = options.maxChars ?? DEFAULT_MAX_CHARS
  }

  get size(): number {
    return this.entries.size
  }

  get chars(): number {
    return this.totalChars
  }

  get(key: string): FitAiMarkdownBlock | undefined {
    const value = this.entries.get(key)
    if (value === undefined) return undefined
    // LRU：命中后移到队尾
    this.entries.delete(key)
    this.entries.set(key, value)
    return value
  }

  set(key: string, block: FitAiMarkdownBlock): void {
    if (this.entries.has(key)) {
      this.entries.delete(key)
      this.totalChars -= key.length
    }
    this.entries.set(key, block)
    this.totalChars += key.length
    while (this.entries.size > this.maxEntries || this.totalChars > this.maxChars) {
      const oldest = this.entries.keys().next().value as string
      this.entries.delete(oldest)
      this.totalChars -= oldest.length
    }
  }

  clear(): void {
    this.entries.clear()
    this.totalChars = 0
  }
}
