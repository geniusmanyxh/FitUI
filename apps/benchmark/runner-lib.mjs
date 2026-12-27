// E03 基准运行器共享库：工具解析、Vite 基准服务、Playwright 测量循环、环境快照与结果落盘。
// 现有 8 场景（run.mjs）、专项场景（run-scenarios.mjs）与 C09 Table 运行器（run-table.mjs）复用，
// 统一经 methodology.mjs 计算上中位数与 nearest-rank P95。
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { RUNS, WARMUP, roundMs, summarizeSamples } from './methodology.mjs'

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

/** 预热 warmup 次 + 正式 runs 次，按统一口径汇总中位数/P95/样本与内存趋势。 */
export async function measureScenario(
  page,
  { id, url },
  { port, warmup = WARMUP, runs = RUNS } = {},
) {
  await page.goto(`http://localhost:${port}${url}`)
  await page.waitForFunction('window.__FIT_BENCH_READY__ === true')
  const samples = []
  const heapSamples = []
  for (let i = 0; i < warmup + runs; i++) {
    const ms = await page.evaluate('window.__FIT_BENCH_RUN__()')
    const heap = await page.evaluate(() =>
      typeof performance.memory === 'object' && performance.memory
        ? performance.memory.usedJSHeapSize
        : null,
    )
    if (i >= warmup) {
      samples.push(ms)
      heapSamples.push(heap)
    }
  }
  const summary = summarizeSamples(samples)
  const heapKnown = heapSamples.filter((h) => h !== null)
  return {
    scenario: id,
    warmup,
    runs,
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
