// A08 BubbleList 长会话性能基准运行器（优化前后同一口径）：
//   node apps/benchmark/run-bubble-list-perf.mjs --label before --suite base
//   node apps/benchmark/run-bubble-list-perf.mjs --label after --suite full
// 可变高度消息（1–9 段）；场景：同步挂载、分批挂载、流式更新、追加、历史前插锚定、
// 程序化滚动步进与逐帧滚动表现。预热 3 次 + 正式 10 次，统一经 methodology.mjs 计算
// 上中位数 / nearest-rank P95；结果落盘 apps/benchmark/results/bubble-list-perf-<label>.json。
// 不修改既有基准脚本与 tests/perf 基线；端口 FIT_BUBBLE_PERF_PORT（默认 5162，A08 分配端口）。
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { METHODOLOGY, summarizeSamples } from './methodology.mjs'
import { buildEnvironment, loadBenchTooling, startBenchServer } from './runner-lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const port = Number(process.env.FIT_BUBBLE_PERF_PORT ?? 5162)
const labelArg = process.argv.indexOf('--label')
const label = labelArg >= 0 ? (process.argv[labelArg + 1] ?? 'run') : 'run'
const suiteArg = process.argv.indexOf('--suite')
const suite = suiteArg >= 0 ? (process.argv[suiteArg + 1] ?? 'full') : 'full'
const WARMUP = 3
const RUNS = 10

const BASE_SCENARIOS = [
  'mount-sync-100',
  'mount-sync-500',
  'mount-sync-1000',
  'mount-sync-3000',
  'mount-sync-5000',
  'stream-update-1000',
  'append-1000',
  'prepend-anchor-1000',
  'scroll-step-1000',
  'scroll-step-3000',
  'scroll-frames-1000',
  'scroll-frames-3000',
  'scroll-stream-1000',
  'scroll-stream-3000',
]
const FULL_SCENARIOS = [
  ...BASE_SCENARIOS,
  'mount-batch-first-1000',
  'mount-batch-first-3000',
  'mount-batch-total-1000',
  'mount-batch-total-3000',
]
const onlyArg = process.argv.indexOf('--only')
const only = onlyArg >= 0 ? process.argv[onlyArg + 1] : null
const scenarios = (suite === 'base' ? BASE_SCENARIOS : FULL_SCENARIOS).filter(
  (scenario) => only === null || scenario === only,
)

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
  await page.goto(`http://localhost:${port}/bubble-list-perf.html`)
  await page.waitForFunction('window.__FIT_BUBBLE_PERF_READY__ === true')
  const results = []
  for (const scenario of scenarios) {
    const samples = []
    let detail = null
    for (let i = 0; i < WARMUP + RUNS; i++) {
      const ms = await page.evaluate((name) => window.__FIT_BUBBLE_PERF_RUN__(name), scenario)
      detail = await page.evaluate(() => window.__FIT_BUBBLE_PERF_LAST_DETAIL__ ?? null)
      if (i >= WARMUP) samples.push(ms)
    }
    const summary = summarizeSamples(samples)
    results.push({
      scenario,
      warmup: WARMUP,
      runs: RUNS,
      ...summary,
      detail,
    })
    console.log(
      `[bubble-list-perf] ${scenario}: median=${summary.medianMs}ms min=${summary.minMs}ms p95=${summary.p95Ms}ms detail=${JSON.stringify(detail)}`,
    )
  }
  const output = {
    kind: 'v2-bubble-list-perf',
    label,
    suite,
    date: new Date().toISOString(),
    port,
    environment: buildEnvironment(browser, rootRequire),
    methodology: {
      warmup: WARMUP,
      runs: RUNS,
      median: METHODOLOGY.median,
      p95: METHODOLOGY.p95,
      min: METHODOLOGY.min,
      streamUpdates: 100,
      scrollSteps: 120,
      scrollFrames: 60,
      batchSize: 50,
      animationsDisabled: true,
      fontsAwaited: true,
      deterministicData: true,
    },
    results,
  }
  const resultsDir = path.join(here, 'results')
  mkdirSync(resultsDir, { recursive: true })
  writeFileSync(
    path.join(resultsDir, `bubble-list-perf-${label}.json`),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf-8',
  )
  writeFileSync(
    path.join(resultsDir, 'bubble-list-perf-latest.json'),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf-8',
  )
  console.log(`结果已写入 ${resultsDir}（bubble-list-perf-${label}.json）`)
} finally {
  await browser.close()
  await server.close()
}
