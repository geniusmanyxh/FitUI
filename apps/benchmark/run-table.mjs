// C09 Table 性能基准运行器（计划 13.7）：
//   node apps/benchmark/run-table.mjs
// 场景：render（1000 行 × 10 列挂载）/ sort（1000 行点击表头排序）。
// 预热 3 次 + 正式 10 次，统一经 methodology.mjs 计算上中位数 / nearest-rank P95
// （JSON 打印到 stdout，不落仓库）。
// 依赖经 createRequire 从 v2 根 / internal/testing 解析（本包不新增依赖、不改锁文件）。
// 端口：FIT_PLAYGROUND_PORT（默认 5114），运行前请确认端口未被占用。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { METHODOLOGY } from './methodology.mjs'
import { loadBenchTooling, measureScenario, startBenchServer } from './runner-lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const port = Number(process.env.FIT_PLAYGROUND_PORT ?? 5114)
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
  results.push(
    await measureScenario(page, { id: 'render', url: '/table.html?scenario=render' }, { port }),
  )
  results.push(
    await measureScenario(page, { id: 'sort', url: '/table.html?scenario=sort' }, { port }),
  )
  console.log(
    JSON.stringify(
      {
        date: new Date().toISOString(),
        browser: 'chromium',
        port,
        methodology: { ...METHODOLOGY },
        results,
      },
      null,
      2,
    ),
  )
} finally {
  await browser.close()
  await server.close()
}
