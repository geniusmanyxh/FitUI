// Q03 性能基准运行器（计划 13.7）：
//   node apps/benchmark/run.mjs           # 2.0 八场景
//   node apps/benchmark/run.mjs --legacy  # 1.x 对照（六个可复现场景，只读主工作区预构建 dist）
// 预热 3 次 + 正式 10 次，输出中位数 / P95 / 内存趋势（performance.memory 仅 Chromium，如实记录口径）。
// 结果落盘 apps/benchmark/results/<时间戳>.json 与 latest.json（legacy 写 legacy-latest.json）。
// 依赖经 createRequire 从 v2 根 / internal/testing 解析（本包不新增依赖、不改锁文件）。
// 端口：FIT_PLAYGROUND_PORT（默认 5125），运行前请确认端口未被占用。
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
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
const server = await createServer({
  configFile: false,
  root: here,
  plugins: [vue()],
  logLevel: 'warn',
  resolve: {
    alias: [
      ...(legacyRoot
        ? [
            {
              find: '@legacy-src',
              replacement: path.join(legacyRoot, 'packages/fit-ui/dist/es/packages/fit-ui/src'),
            },
            {
              find: '@legacy-style',
              replacement: path.join(legacyRoot, 'packages/fit-ui/dist/es/fitui.css'),
            },
          ]
        : []),
      // legacy 模式：1.x dist 位于主工作区（无顶层 vue 可解析），显式别名到 v2 同一份
      // vue 3.6 esm-bundler，避免双实例 / 版本漂移（口径：两侧同 vue 运行时，仅组件实现不同）
      ...(legacy
        ? [
            {
              find: /^vue$/,
              replacement: path.join(
                path.dirname(rootRequire.resolve('vue/package.json')),
                'dist/vue.runtime.esm-bundler.js',
              ),
            },
          ]
        : []),
    ],
  },
  // legacy 场景引用仓库根之外的 1.x dist，需要显式放行（只读消费）
  server: { port, strictPort: true, fs: { allow: [legacyRoot ?? v2Root] } },
})
await server.listen()

const WARMUP = 3
const RUNS = 10
const round = (n) => Math.round(n * 100) / 100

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
  const readHeap = () =>
    page.evaluate(() =>
      typeof performance.memory === 'object' && performance.memory
        ? performance.memory.usedJSHeapSize
        : null,
    )

  async function measure({ id, url }) {
    await page.goto(`http://localhost:${port}${url}`)
    await page.waitForFunction('window.__FIT_BENCH_READY__ === true')
    const samples = []
    const heapSamples = []
    for (let i = 0; i < WARMUP + RUNS; i++) {
      const ms = await page.evaluate('window.__FIT_BENCH_RUN__()')
      const heap = await readHeap()
      if (i >= WARMUP) {
        samples.push(ms)
        heapSamples.push(heap)
      }
    }
    const sorted = [...samples].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]
    const heapKnown = heapSamples.filter((h) => h !== null)
    return {
      scenario: id,
      warmup: WARMUP,
      runs: RUNS,
      medianMs: round(median),
      p95Ms: round(p95),
      samplesMs: samples.map(round),
      memory: {
        supported: heapKnown.length > 0,
        source:
          'performance.memory.usedJSHeapSize（仅 Chromium；含浏览器自身分配，非组件独占内存）',
        heapAfterRunBytes: heapSamples,
        trendBytes: heapKnown.length > 1 ? heapKnown[heapKnown.length - 1] - heapKnown[0] : null,
      },
    }
  }

  const results = []
  for (const scenario of legacy ? LEGACY_SCENARIOS : V2_SCENARIOS) {
    const result = await measure(scenario)
    results.push(result)
    console.log(
      `[${legacy ? 'legacy' : 'v2'}] ${result.scenario}: median=${result.medianMs}ms p95=${result.p95Ms}ms`,
    )
  }
  const output = {
    kind: legacy ? 'legacy-1x' : 'v2-vapor',
    date: new Date().toISOString(),
    port,
    environment: {
      node: process.version,
      platform: `${os.platform()} ${os.release()}`,
      cpu: os.cpus()[0]?.model ?? 'unknown',
      cores: os.cpus().length,
      totalMemGB: round(os.totalmem() / 2 ** 30),
      browser: `chromium ${browser.version()}`,
      vue: rootRequire('vue/package.json').version,
    },
    methodology: {
      warmup: WARMUP,
      runs: RUNS,
      animationsDisabled: true,
      fontsAwaited: true,
      deterministicData: true,
    },
    results,
  }
  const resultsDir = path.join(here, 'results')
  mkdirSync(resultsDir, { recursive: true })
  const stamp = output.date.replace(/[:.]/g, '-')
  const stampFile = path.join(resultsDir, `${stamp}.json`)
  const latestFile = path.join(resultsDir, legacy ? 'legacy-latest.json' : 'latest.json')
  writeFileSync(stampFile, `${JSON.stringify(output, null, 2)}\n`, 'utf-8')
  writeFileSync(latestFile, `${JSON.stringify(output, null, 2)}\n`, 'utf-8')
  // 结果 JSON 统一走 oxfmt（format:check 门禁覆盖 results/；gitignore 归 Lead 合并后处理）
  const fmt = spawnSync('pnpm', ['exec', 'oxfmt', stampFile, latestFile], {
    cwd: v2Root,
    stdio: 'ignore',
    shell: true,
  })
  if (fmt.status !== 0) console.warn('oxfmt 格式化结果 JSON 失败（不影响基准数据）')
  console.log(
    `结果已写入 ${resultsDir}（${stamp}.json / ${legacy ? 'legacy-latest' : 'latest'}.json）`,
  )
} finally {
  await browser.close()
  await server.close()
}
