// E03 专项性能场景运行器（计划 E03）：
//   node apps/benchmark/run-scenarios.mjs
// 六类专项场景：Table 大数据（1000/5000/10000 行渲染+排序）、Table 批量操作、
// Select 大列表（1000/10000 项筛选+键盘导航）、Form 100 字段、AI Markdown 流式、AI BubbleList 规模。
// 预热 3 次 + 正式 10 次，统一经 methodology.mjs 计算上中位数 / nearest-rank P95。
// 结果落盘 apps/benchmark/results/scenarios-<时间戳>.json 与 scenarios-latest.json；
// 不写入 tests/perf/scenarios-baseline.json（基线由人工依据真实运行数据入库，禁止自动覆盖）。
// 端口：FIT_PLAYGROUND_PORT（默认 5125），运行前请确认端口未被占用。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { METHODOLOGY } from './methodology.mjs'
import {
  buildEnvironment,
  loadBenchTooling,
  measureScenario,
  startBenchServer,
  writeResults,
} from './runner-lib.mjs'
import { SPECIAL_SCENARIOS } from './scenarios-list.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const port = Number(process.env.FIT_PLAYGROUND_PORT ?? 5125)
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
  const results = []
  for (const scenario of SPECIAL_SCENARIOS) {
    const result = await measureScenario(page, scenario, { port, control: true })
    results.push(result)
    console.log(
      `[scenarios] ${result.scenario}: median=${result.medianMs}ms min=${result.minMs}ms normalizedMin=${result.normalizedMin} controlMedian=${result.controlMedianMs}ms`,
    )
  }
  const output = {
    kind: 'v2-vapor-scenarios',
    date: new Date().toISOString(),
    port,
    environment: buildEnvironment(browser, rootRequire),
    methodology: { ...METHODOLOGY },
    results,
  }
  const resultsDir = path.join(here, 'results')
  const { stamp } = writeResults(output, {
    resultsDir,
    latestName: 'scenarios-latest.json',
    stampPrefix: 'scenarios-',
    cwd: v2Root,
  })
  console.log(`结果已写入 ${resultsDir}（scenarios-${stamp}.json / scenarios-latest.json）`)
} finally {
  await browser.close()
  await server.close()
}
