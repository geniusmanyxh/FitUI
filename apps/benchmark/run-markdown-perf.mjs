// A07 Markdown 解析/渲染成本基准运行器（优化前后同一口径）：
//   node apps/benchmark/run-markdown-perf.mjs --label before
// 数据集：纯文本 / 长代码块 / 表格 / 混合 Markdown；
// 场景：parse-*（纯解析平均耗时）、mount-*（首次挂载渲染）、update-*（尾部追加更新）、stream-*（64 字符分片流式）。
// 预热 3 次 + 正式 10 次，统一经 methodology.mjs 计算上中位数 / nearest-rank P95；
// 结果落盘 apps/benchmark/results/markdown-perf-<label>.json 与 markdown-perf-latest.json。
// 不修改既有基准脚本行为；端口 FIT_MARKDOWN_PERF_PORT（默认 5161，A07 分配端口）。
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { METHODOLOGY, summarizeSamples } from './methodology.mjs'
import { buildEnvironment, loadBenchTooling, startBenchServer } from './runner-lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const port = Number(process.env.FIT_MARKDOWN_PERF_PORT ?? 5161)
const labelArg = process.argv.indexOf('--label')
const label = labelArg >= 0 ? (process.argv[labelArg + 1] ?? 'run') : 'run'
const WARMUP = 3
const RUNS = 10

const SCENARIOS = []
for (const id of ['plain', 'code', 'table', 'mixed']) {
  SCENARIOS.push(`parse-${id}`, `mount-${id}`, `update-${id}`)
}
SCENARIOS.push('stream-plain', 'stream-mixed')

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
  await page.goto(`http://localhost:${port}/markdown-perf.html`)
  await page.waitForFunction('window.__FIT_MARKDOWN_PERF_READY__ === true')
  const datasets = await page.evaluate(() => window.__FIT_MARKDOWN_PERF_DATASETS__ ?? [])
  const results = []
  for (const scenario of SCENARIOS) {
    const samples = []
    for (let i = 0; i < WARMUP + RUNS; i++) {
      const ms = await page.evaluate((name) => window.__FIT_MARKDOWN_PERF_RUN__(name), scenario)
      if (i >= WARMUP) samples.push(ms)
    }
    const summary = summarizeSamples(samples)
    results.push({ scenario, warmup: WARMUP, runs: RUNS, ...summary })
    console.log(
      `[markdown-perf] ${scenario}: median=${summary.medianMs}ms min=${summary.minMs}ms p95=${summary.p95Ms}ms`,
    )
  }
  const output = {
    kind: 'v2-markdown-perf',
    label,
    date: new Date().toISOString(),
    port,
    environment: buildEnvironment(browser, rootRequire),
    methodology: {
      warmup: WARMUP,
      runs: RUNS,
      median: METHODOLOGY.median,
      p95: METHODOLOGY.p95,
      min: METHODOLOGY.min,
      parseIterations: 10,
      streamChunkSize: 64,
      animationsDisabled: true,
      fontsAwaited: true,
      deterministicData: true,
    },
    datasets,
    results,
  }
  const resultsDir = path.join(here, 'results')
  mkdirSync(resultsDir, { recursive: true })
  writeFileSync(
    path.join(resultsDir, `markdown-perf-${label}.json`),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf-8',
  )
  writeFileSync(
    path.join(resultsDir, 'markdown-perf-latest.json'),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf-8',
  )
  console.log(`结果已写入 ${resultsDir}（markdown-perf-${label}.json）`)
} finally {
  await browser.close()
  await server.close()
}
