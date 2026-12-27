// E03 基准运行器共享库：工具解析、Vite 基准服务、Playwright 测量循环、环境快照与结果落盘。
// 现有 8 场景（run.mjs）、专项场景（run-scenarios.mjs）与 C09 Table 运行器（run-table.mjs）复用，
// 统一经 methodology.mjs 计算上中位数与 nearest-rank P95。
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { RUNS, WARMUP, roundMs, summarizeRatios, summarizeSamples } from './methodology.mjs'

/** 从工作区根与 internal/testing 解析 vite / @vitejs/plugin-vue / @playwright/test（不新增依赖）。 */
export async function loadBenchTooling(v2Root) {
  const rootRequire = createRequire(path.join(v2Root, 'package.json'))
  const testingRequire = createRequire(path.join(v2Root, 'internal/testing/package.json'))
  const importResolved = async (resolved) => import(pathToFileURL(resolved).href)
  const viteMod = await importResolved(rootRequire.resolve('vite'))
  const { createServer } = typeof viteMod.createServer === 'function' ? viteMod : viteMod.default
  const vuePluginMod = await importResolved(rootRequire.resolve('@vitejs/plugin-vue'))
  const vue = vuePluginMod.default?.default ?? vuePluginMod.default ?? vuePluginMod
  const pwMod = await importResolved(testingRequire.resolve('@playwright/test'))
  const chromium = pwMod.chromium ?? pwMod.default?.chromium
  return { rootRequire, createServer, vue, chromium }
}

/** 启动基准 Vite 服务（strictPort）；legacy 模式放行 1.x 预构建 dist 并别名 vue 到同一份运行时。 */
export async function startBenchServer({
  root,
  port,
  createServer,
  vue,
  legacyRoot = null,
  legacy = false,
  v2Root,
  rootRequire,
}) {
  const server = await createServer({
    configFile: false,
    root,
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
  return server
}

/** 环境快照：设备、Node、浏览器与 Vue 版本（写入结果 JSON 与基线文件）。 */
export function buildEnvironment(browser, rootRequire) {
  return {
    node: process.version,
    platform: `${os.platform()} ${os.release()}`,
    cpu: os.cpus()[0]?.model ?? 'unknown',
    cores: os.cpus().length,
    totalMemGB: roundMs(os.totalmem() / 2 ** 30),
    browser: `chromium ${browser.version()}`,
    vue: rootRequire('vue/package.json').version,
  }
}

/** 局部负载对照：确定性 DOM 表格创建 + JS 循环，返回耗时毫秒（不依赖被测组件）。 */
export async function measureControl(page) {
  const result = await page.evaluate(() => {
    const t0 = performance.now()
    const host = document.createElement('div')
    host.style.cssText =
      'all: initial; position: absolute; left: -9999px; top: 0; width: 100px; height: 100px; overflow: hidden;'
    const table = document.createElement('table')
    const tbody = document.createElement('tbody')
    for (let i = 0; i < 100; i++) {
      const tr = document.createElement('tr')
      for (let j = 0; j < 5; j++) {
        const td = document.createElement('td')
        td.textContent = String((i * 31 + j * 17) % 1000)
        tr.appendChild(td)
      }
      tbody.appendChild(tr)
    }
    table.appendChild(tbody)
    host.appendChild(table)
    document.body.appendChild(host)
    const height = host.offsetHeight
    host.remove()
    let sum = 0
    for (let i = 0; i < 250_000; i++) sum += (i * 31) % 1000
    const t1 = performance.now()
    return { ms: t1 - t0, height, sum }
  })
  return result.ms
}

/** 预热 warmup 次 + 正式 runs 次，按统一口径汇总中位数/P95/样本与内存趋势。 */
export async function measureScenario(
  page,
  { id, url },
  { port, warmup = WARMUP, runs = RUNS, control = false } = {},
) {
  await page.goto(`http://localhost:${port}${url}`)
  await page.waitForFunction('window.__FIT_BENCH_READY__ === true')
  if (control) {
    for (let i = 0; i < 3; i++) await measureControl(page)
  }
  const samples = []
  const controlBeforeSamples = []
  const controlAfterSamples = []
  const controlSamples = []
  const normalizedSamples = []
  const heapSamples = []
  for (let i = 0; i < warmup + runs; i++) {
    const controlBefore = control ? await measureControl(page) : null
    const ms = await page.evaluate('window.__FIT_BENCH_RUN__()')
    const controlAfter = control ? await measureControl(page) : null
    const heap = await page.evaluate(() =>
      typeof performance.memory === 'object' && performance.memory
        ? performance.memory.usedJSHeapSize
        : null,
    )
    if (i >= warmup) {
      samples.push(ms)
      if (control && controlBefore !== null && controlAfter !== null) {
        // 取前后两次对照的较小值：忽略单侧瞬时尖峰（GC/调度抖动），
        // 整机持续变慢时前后对照同时变慢，仍能正确归一化。
        const controlMs = Math.min(controlBefore, controlAfter)
        controlBeforeSamples.push(controlBefore)
        controlAfterSamples.push(controlAfter)
        controlSamples.push(controlMs)
        normalizedSamples.push(ms / controlMs)
      }
      heapSamples.push(heap)
    }
  }
  const summary = summarizeSamples(samples)
  const heapKnown = heapSamples.filter((h) => h !== null)
  const result = {
    scenario: id,
    warmup,
    runs,
    minMs: summary.minMs,
    best3Ms: summary.best3Ms,
    medianMs: summary.medianMs,
    p95Ms: summary.p95Ms,
    samplesMs: summary.samplesMs,
    memory: {
      supported: heapKnown.length > 0,
      source: 'performance.memory.usedJSHeapSize（仅 Chromium；含浏览器自身分配，非组件独占内存）',
      heapAfterRunBytes: heapSamples,
      trendBytes: heapKnown.length > 1 ? heapKnown[heapKnown.length - 1] - heapKnown[0] : null,
    },
  }
  if (control) {
    const ratioSummary = summarizeRatios(normalizedSamples)
    const controlSummary = summarizeSamples(controlSamples)
    return {
      ...result,
      controlBeforeSamplesMs: controlBeforeSamples.map(roundMs),
      controlAfterSamplesMs: controlAfterSamples.map(roundMs),
      controlSamplesMs: controlSamples.map(roundMs),
      controlMinMs: controlSummary.minMs,
      controlMedianMs: controlSummary.medianMs,
      normalizedSamples: ratioSummary.samplesRatio,
      normalizedMin: ratioSummary.minRatio,
      normalizedBest3: ratioSummary.best3Ratio,
      normalizedMedian: ratioSummary.medianRatio,
      normalizedP95: ratioSummary.p95Ratio,
    }
  }
  return result
}

/** 落盘时间戳结果与 latest 文件，并统一经 oxfmt 格式化（format:check 门禁稳定）。 */
export function writeResults(output, { resultsDir, latestName, stampPrefix = '', cwd }) {
  mkdirSync(resultsDir, { recursive: true })
  const stamp = output.date.replace(/[:.]/g, '-')
  const stampFile = path.join(resultsDir, `${stampPrefix}${stamp}.json`)
  const latestFile = path.join(resultsDir, latestName)
  writeFileSync(stampFile, `${JSON.stringify(output, null, 2)}\n`, 'utf-8')
  writeFileSync(latestFile, `${JSON.stringify(output, null, 2)}\n`, 'utf-8')
  const fmt = spawnSync('pnpm', ['exec', 'oxfmt', stampFile, latestFile], {
    cwd,
    stdio: 'ignore',
    shell: true,
  })
  if (fmt.status !== 0) console.warn('oxfmt 格式化结果 JSON 失败（不影响基准数据）')
  return { stamp, stampFile, latestFile }
}
