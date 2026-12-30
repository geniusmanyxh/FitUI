// A07 增量解析缓存统计运行器：
//   node apps/benchmark/run-markdown-cache.mjs
// 记录 64 字符分片流式下每数据集增量/完整模式步数、累计解析字符数、复用/渲染块数与逐步等价校验；
// 结果落盘 apps/benchmark/results/markdown-cache.json。端口 FIT_MARKDOWN_CACHE_PORT（默认 5161）。
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadBenchTooling, startBenchServer } from './runner-lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const port = Number(process.env.FIT_MARKDOWN_CACHE_PORT ?? 5161)

const { rootRequire, createServer, vue, chromium } = await loadBenchTooling(v2Root)
const server = await startBenchServer({
  root: here,
  port,
  createServer,
  vue,
  v2Root,
  rootRequire,
})

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(`http://localhost:${port}/markdown-cache.html`)
  await page.waitForFunction('window.__FIT_MARKDOWN_CACHE_READY__ === true')
  const output = await page.evaluate(() => window.__FIT_MARKDOWN_CACHE_RUN__())
  const resultsDir = path.join(here, 'results')
  mkdirSync(resultsDir, { recursive: true })
  writeFileSync(
    path.join(resultsDir, 'markdown-cache.json'),
    `${JSON.stringify({ date: new Date().toISOString(), ...output }, null, 2)}\n`,
    'utf-8',
  )
  for (const dataset of output.datasets) {
    console.log(
      `[markdown-cache] ${dataset.id}: steps=${dataset.steps} incremental=${dataset.incrementalSteps} full=${dataset.fullSteps} parsedChars=${dataset.parsedChars}/${dataset.fullParseChars} (${(dataset.parsedCharRatio * 100).toFixed(1)}%) reusedBlocks=${dataset.reusedBlocks} renderedBlocks=${dataset.renderedBlocks} equivalent=${dataset.equivalent}`,
    )
  }
} finally {
  await browser.close()
  await server.close()
}
