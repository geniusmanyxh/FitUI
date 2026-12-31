import { describe, expect, it } from 'vitest'
import { LruBlockCache } from '../cache'
import type { FitAiMarkdownBlock } from '../parse'

function html(text: string): FitAiMarkdownBlock {
  return { type: 'html', html: `<p>${text}</p>` }
}

describe('LruBlockCache', () => {
  it('get 未命中返回 undefined；set 后可命中', () => {
    const cache = new LruBlockCache()
    expect(cache.get('a')).toBeUndefined()
    const block = html('a')
    cache.set('a', block)
    expect(cache.get('a')).toBe(block)
    expect(cache.size).toBe(1)
    expect(cache.chars).toBe(1)
  })

  it('超出条目上限按 LRU 淘汰最久未使用项，命中会刷新顺序', () => {
    const cache = new LruBlockCache({ maxEntries: 2 })
    const a = html('a')
    const b = html('b')
    const c = html('c')
    cache.set('a', a)
    cache.set('b', b)
    expect(cache.get('a')).toBe(a)
    cache.set('c', c)
    expect(cache.size).toBe(2)
    expect(cache.get('b')).toBeUndefined()
    expect(cache.get('a')).toBe(a)
    expect(cache.get('c')).toBe(c)
  })

  it('超出键总字符上限按 LRU 淘汰；单个超限键不保留', () => {
    const cache = new LruBlockCache({ maxEntries: 10, maxChars: 5 })
    cache.set('abc', html('a'))
    cache.set('def', html('b'))
    expect(cache.size).toBe(1)
    expect(cache.get('abc')).toBeUndefined()
    expect(cache.get('def')).toBeDefined()
    expect(cache.chars).toBe(3)
    cache.set('0123456789', html('c'))
    expect(cache.size).toBe(0)
    expect(cache.chars).toBe(0)
  })

  it('相同键覆盖写入不重复累计字符数', () => {
    const cache = new LruBlockCache()
    const first = html('1')
    const second = html('2')
    cache.set('key', first)
    cache.set('key', second)
    expect(cache.size).toBe(1)
    expect(cache.chars).toBe(3)
    expect(cache.get('key')).toBe(second)
  })

  it('clear 清空条目与字符计数', () => {
    const cache = new LruBlockCache()
    cache.set('a', html('a'))
    cache.clear()
    expect(cache.size).toBe(0)
    expect(cache.chars).toBe(0)
    expect(cache.get('a')).toBeUndefined()
  })
})
