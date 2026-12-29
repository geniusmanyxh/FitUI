// Q03 性能基准运行器（计划 13.7）：
//   node apps/benchmark/run.mjs           # 2.0 八场景
//   node apps/benchmark/run.mjs --legacy  # 1.x 对照（六个可复现场景，只读主工作区预构建 dist）
// 预热 3 次 + 正式 10 次，统一经 methodology.mjs 计算上中位数 / nearest-rank P95 与内存趋势
// （performance.memory 仅 Chromium，如实记录口径）。
// 结果落盘 apps/benchmark/results/<时间戳>.json 与 latest.json（legacy 写 legacy-latest.json）；
// 不写入 tests/perf/baseline.json（基线由人工依据真实运行数据入库，禁止自动覆盖）。
// 依赖经 createRequire 从 v2 根 / internal/testing 解析（本包不新增依赖、不改锁文件）。
// 端口：FIT_PLAYGROUND_PORT（默认 5125），运行前请确认端口未被占用。
import { existsSync } from 'node:fs'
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

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')

// 1.x 对照根：从本目录逐级上溯找预构建 dist（worktree 与集成布局均可用，只读不写入）
function findLegacyRoot(start) {
  let dir = start
  for (;;) {
    if (existsSync(path.join(dir, 'packages/fit-ui/dist/es'))) return dir
    const parent = path.dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

const legacy = process.argv.includes('--legacy')
const legacyRoot = findLegacyRoot(here)
if (legacy && !legacyRoot) {
  console.error('未找到 1.x 预构建产物 packages/fit-ui/dist/es（--legacy 需要主工作区已构建 dist）')
  process.exit(1)
}

const port = Number(process.env.FIT_PLAYGROUND_PORT ?? 5125)
const { rootRequire, createServer, vue, chromium } = await loadBenchTooling(v2Root)
const server = await startBenchServer({
  root: here,
  port,
  createServer,
  vue,
  legacyRoot,
  legacy,
  v2Root,
  rootRequire,
})

const V2_SCENARIOS = [
  { id: 'button-mount', url: '/button.html?scenario=mount' },
  { id: 'button-update', url: '/button.html?scenario=update' },
  { id: 'input-update', url: '/input.html' },
  { id: 'table-render', url: '/table.html?scenario=render' },
  { id: 'table-sort', url: '/table.html?scenario=sort' },
  { id: 'bubble-list', url: '/bubble-list.html' },
  { id: 'streaming', url: '/streaming.html' },
  { id: 'dialog-cycle', url: '/dialog.html' },
]
// 1.x 无 AI 组件：BubbleList / Streaming 不可复现（报告如实记录，禁编造）
const LEGACY_SCENARIOS = V2_SCENARIOS.filter(
  (s) => s.id !== 'bubble-list' && s.id !== 'streaming',
).map((s) => ({ id: s.id, url: `/legacy.html?scenario=${s.id}` }))

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const results = []
  for (const scenario of legacy ? LEGACY_SCENARIOS : V2_SCENARIOS) {
    const result = await measureScenario(page, scenario, { port })
    results.push(result)
    console.log(
      `[${legacy ? 'legacy' : 'v2'}] ${result.scenario}: median=${result.medianMs}ms p95=${result.p95Ms}ms`,
    )
  }
  const output = {
    kind: legacy ? 'legacy-1x' : 'v2-vapor',
    date: new Date().toISOString(),
    port,
    environment: buildEnvironment(browser, rootRequire),
    methodology: { ...METHODOLOGY },
    results,
  }
  const resultsDir = path.join(here, 'results')
  const { stamp } = writeResults(output, {
    resultsDir,
    latestName: legacy ? 'legacy-latest.json' : 'latest.json',
    cwd: v2Root,
  })
  console.log(
    `结果已写入 ${resultsDir}（${stamp}.json / ${legacy ? 'legacy-latest' : 'latest'}.json）`,
  )
} finally {
  await browser.close()
  await server.close()
}
