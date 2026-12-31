// A07 增量解析缓存统计（证据页）：对同一批数据集按 64 字符分片流式驱动
// IncrementalMarkdownParser，记录每步模式、解析字符数、复用/渲染块数，并逐步与
// parseMarkdownBlocks 完整解析结果做深度等价校验。
import { IncrementalMarkdownParser } from '../../../packages/ai/src/markdown/incremental'
import { parseMarkdownBlocks } from '../../../packages/ai/src/markdown/parse'
import { MARKDOWN_PERF_DATASETS } from './markdown-perf-data'

declare global {
  interface Window {
    __FIT_MARKDOWN_CACHE_READY__?: boolean
    __FIT_MARKDOWN_CACHE_RUN__?: () => CacheStatsOutput
  }
}

interface DatasetCacheStats {
  id: string
  chars: number
  steps: number
  incrementalSteps: number
  fullSteps: number
  cachedSteps: number
  fullParseChars: number
  parsedChars: number
  parsedCharRatio: number
  reusedBlocks: number
  renderedBlocks: number
  equivalent: boolean
}

interface CacheStatsOutput {
  chunkSize: number
  datasets: DatasetCacheStats[]
}

const CHUNK_SIZE = 64

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function runDataset(id: string, content: string): DatasetCacheStats {
  const chunks = Array.from({ length: Math.ceil(content.length / CHUNK_SIZE) }, (_, i) =>
    content.slice(0, (i + 1) * CHUNK_SIZE),
  )
  const parser = new IncrementalMarkdownParser()
  let incrementalSteps = 0
  let fullSteps = 0
  let cachedSteps = 0
  let fullParseChars = 0
  let parsedChars = 0
  let reusedBlocks = 0
  let renderedBlocks = 0
  let equivalent = true
  for (const partial of chunks) {
    const blocks = parser.parse(partial)
    if (!deepEqual(blocks, parseMarkdownBlocks(partial))) equivalent = false
    const stats = parser.lastStats
    if (stats.mode === 'incremental') incrementalSteps += 1
    else if (stats.mode === 'full') fullSteps += 1
    else cachedSteps += 1
    fullParseChars += partial.length
    parsedChars += stats.parsedChars
    reusedBlocks += stats.reusedBlocks
    renderedBlocks += stats.renderedBlocks
  }
  return {
    id,
    chars: content.length,
    steps: chunks.length,
    incrementalSteps,
    fullSteps,
    cachedSteps,
    fullParseChars,
    parsedChars,
    parsedCharRatio: Number((parsedChars / fullParseChars).toFixed(4)),
    reusedBlocks,
    renderedBlocks,
    equivalent,
  }
}

function main(): void {
  window.__FIT_MARKDOWN_CACHE_RUN__ = () => ({
    chunkSize: CHUNK_SIZE,
    datasets: MARKDOWN_PERF_DATASETS.map((dataset) => runDataset(dataset.id, dataset.content)),
  })
  window.__FIT_MARKDOWN_CACHE_READY__ = true
}

main()
