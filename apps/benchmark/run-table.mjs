// C09 Table 性能基准运行器（计划 13.7）：
//   node apps/benchmark/run-table.mjs
// 场景：render（1000 行 × 10 列挂载）/ sort（1000 行点击表头排序）。
// 预热 3 次 + 正式 10 次，输出中位数 / P95（JSON 打印到 stdout，不落仓库）。
// 依赖经 createRequire 从 v2 根 / internal/testing 解析（本包不新增依赖、不改锁文件）。
// 端口：FIT_PLAYGROUND_PORT（默认 5114），运行前请确认端口未被占用。
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const rootRequire = createRequire(path.join(v2Root, 'package.json'))
const testingRequire = createRequire(path.join(v2Root, 'internal/testing/package.json'))

async function importResolved(resolved) {
  return import(pathToFileURL(resolved).href)
}
const viteMod = await importResolved(rootRequire.resolve('vite'))
const { createServer } = typeof viteMod.createServer === 'function' ? viteMod : viteMod.default
const vuePluginMod = await importResolved(rootRequire.resolve('@vitejs/plugin-vue'))
const vue = vuePluginMod.default?.default ?? vuePluginMod.default ?? vuePluginMod
const pwMod = await importResolved(testingRequire.resolve('@playwright/test'))
const chromium = pwMod.chromium ?? pwMod.default?.chromium

const port = Number(process.env.FIT_PLAYGROUND_PORT ?? 5114)
const server = await createServer({
  configFile: false,
  root: here,
  plugins: [vue()],
  logLevel: 'warn',
  server: { port, strictPort: true },
})
await server.listen()

const WARMUP = 3
const RUNS = 10
const round = (n) => Math.round(n * 100) / 100

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  async function measure(scenario) {
    await page.goto(`http://localhost:${port}/table.html?scenario=${scenario}`)
    await page.waitForFunction('window.__FIT_BENCH_READY__ === true')
    const samples = []
    for (let i = 0; i < WARMUP + RUNS; i++) {
      const ms = await page.evaluate('window.__FIT_BENCH_RUN__()')
      if (i >= WARMUP) samples.push(ms)
    }
    const sorted = [...samples].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]
    return {
      scenario,
      warmup: WARMUP,
      runs: RUNS,
      medianMs: round(median),
      p95Ms: round(p95),
      samplesMs: samples.map(round),
    }
  }
  const results = []
  results.push(await measure('render'))
  results.push(await measure('sort'))
  console.log(
    JSON.stringify({ date: new Date().toISOString(), browser: 'chromium', port, results }, null, 2),
  )
} finally {
  await browser.close()
  await server.close()
}
