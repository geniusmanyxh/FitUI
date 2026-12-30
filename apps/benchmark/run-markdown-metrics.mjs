// A07 Markdown 三类资源指标测量（生产构建 + 真实 Chromium 网络请求）：
//   node apps/benchmark/run-markdown-metrics.mjs
// 指标分开统计：
//   1) 首屏 JS：index.html 直接引用的入口 JS 文件（raw/gzip，gzip = 逐文件 gzipSync 求和）；
//   2) 首次代码高亮新增异步请求：纯文本初始页稳定后切换为含 js 代码块内容，页面新增的网络请求（raw/gzip）；
//   3) 全部异步资源：构建产物中未被 index.html 直接引用的全部 js/css 文件（raw/gzip）。
// 同时验证纯文本页零 shiki 请求。端口 FIT_MARKDOWN_METRICS_PORT（默认 5161，A07 分配端口）。
import { createServer as createHttpServer } from 'node:http'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { loadBenchTooling } from './runner-lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const v2Root = path.resolve(here, '../..')
const metricsRoot = path.join(here, 'markdown-metrics')
const distDir = path.join(here, 'results', 'markdown-metrics-dist')
const port = Number(process.env.FIT_MARKDOWN_METRICS_PORT ?? 5161)

const { rootRequire, vue, chromium } = await loadBenchTooling(v2Root)
const viteMod = await import(pathToFileURL(rootRequire.resolve('vite')).href)
const build = viteMod.build ?? viteMod.default?.build
if (typeof build !== 'function') throw new Error('无法解析 vite build')

await build({
  configFile: false,
  root: metricsRoot,
  base: '/',
  plugins: [vue()],
  logLevel: 'warn',
  build: {
    outDir: distDir,
    emptyOutDir: true,
    minify: true,
    cssMinify: true,
    reportCompressedSize: false,
  },
})

function walk(dir, ext) {
  const found = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) found.push(...walk(full, ext))
    else if (entry.name.endsWith(ext)) found.push(full)
  }
  return found
}

function sizeOfFiles(files) {
  let raw = 0
  let gzip = 0
  const list = []
  for (const file of files) {
    const buf = readFileSync(file)
    const gz = gzipSync(buf).byteLength
    raw += buf.byteLength
    gzip += gz
    list.push({
      file: path.relative(distDir, file).replaceAll('\\', '/'),
      raw: buf.byteLength,
      gzip: gz,
    })
  }
  return { raw, gzip, files: list }
}

const html = readFileSync(path.join(distDir, 'index.html'), 'utf-8')
const refs = [...html.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((m) => path.join(distDir, m[1]))
const entrySet = new Set(refs)
const allJs = walk(distDir, '.js')
const allCss = walk(distDir, '.css')
const entryJsFiles = allJs.filter((f) => entrySet.has(f))
const entryCssFiles = allCss.filter((f) => entrySet.has(f))
const asyncJsFiles = allJs.filter((f) => !entrySet.has(f))
const asyncCssFiles = allCss.filter((f) => !entrySet.has(f))
const entryJs = sizeOfFiles(entryJsFiles)
const entryCss = sizeOfFiles(entryCssFiles)
const allAsyncJs = sizeOfFiles(asyncJsFiles)
const allAsyncCss = sizeOfFiles(asyncCssFiles)
const allAsync = {
  raw: allAsyncJs.raw + allAsyncCss.raw,
  gzip: allAsyncJs.gzip + allAsyncCss.gzip,
  js: allAsyncJs,
  css: allAsyncCss,
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
}

function collectFiles(dir) {
  const set = new Set()
  const walkAll = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.resolve(current, entry.name)
      if (entry.isDirectory()) walkAll(full)
      else set.add(full)
    }
  }
  walkAll(dir)
  return set
}

const allowedFiles = collectFiles(distDir)

const server = createHttpServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
  const file = path.resolve(distDir, rel)
  if (!file.startsWith(path.resolve(distDir)) || !allowedFiles.has(file)) {
    res.statusCode = 404
    res.end('not found')
    return
  }
  try {
    const data = readFileSync(file)
    res.statusCode = 200
    res.setHeader('content-type', MIME[path.extname(file)] ?? 'application/octet-stream')
    res.end(data)
  } catch {
    res.statusCode = 404
    res.end('not found')
  }
})

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(port, '127.0.0.1', resolve)
})

const browser = await chromium.launch()
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  let seq = 0
  const records = []
  const pending = []
  page.on('response', (response) => {
    const record = { seq: seq++, url: response.url(), status: response.status(), raw: 0, gzip: 0 }
    records.push(record)
    pending.push(
      (async () => {
        try {
          const body = await response.body()
          record.raw = body.byteLength
          record.gzip = gzipSync(body).byteLength
        } catch {
          // 无响应体（重定向/304 等）保持 0
        }
      })(),
    )
  })
  await page.goto(`http://127.0.0.1:${port}/?mode=plain`)
  await page.waitForFunction('window.__FIT_METRICS_READY__ === true')
  await page.locator('.fit-ai-markdown h1').waitFor({ state: 'visible' })
  await page.waitForLoadState('networkidle')
  await Promise.all(pending)
  const plainCount = records.length
  const plainRequests = records.slice(0, plainCount).map((r) => ({ url: r.url, status: r.status }))
  const plainShikiRequests = plainRequests.filter((r) => /shiki/i.test(r.url))

  const beforeHighlightSeq = seq
  await page.evaluate(() => window.__FIT_METRICS__?.showCode())
  await page
    .locator('.fit-ai-markdown__token--keyword')
    .first()
    .waitFor({ state: 'visible', timeout: 30_000 })
  await page.waitForLoadState('networkidle')
  await Promise.all(pending)
  const highlightRecords = records.filter((r) => r.seq >= beforeHighlightSeq)
  const highlightFiles = highlightRecords
    .filter((r) => r.raw > 0)
    .map((r) => ({
      url: r.url.replace(`http://127.0.0.1:${port}`, ''),
      status: r.status,
      raw: r.raw,
      gzip: r.gzip,
    }))
  const firstHighlightAsync = {
    raw: highlightFiles.reduce((sum, f) => sum + f.raw, 0),
    gzip: highlightFiles.reduce((sum, f) => sum + f.gzip, 0),
    files: highlightFiles,
  }
  const keywordVisible = (await page.locator('.fit-ai-markdown__token--keyword').count()) > 0

  const output = {
    kind: 'v2-markdown-metrics',
    date: new Date().toISOString(),
    port,
    criteria: {
      entryJs: 'index.html 直接引用的入口 JS 文件（raw/gzip，gzip=逐文件 gzipSync 求和）',
      firstHighlightAsync:
        '纯文本初始页稳定后切换为含 js 代码块内容，页面新增的网络请求（raw=响应体字节，gzip=响应体 gzipSync）',
      allAsync:
        '构建产物中未被 index.html 直接引用的全部 js/css 文件（raw/gzip=逐文件 gzipSync 求和）',
    },
    metrics: {
      entryJs: { raw: entryJs.raw, gzip: entryJs.gzip, files: entryJs.files },
      entryCss: { raw: entryCss.raw, gzip: entryCss.gzip, files: entryCss.files },
      firstHighlightAsync,
      allAsync,
    },
    checks: {
      plainShikiRequests: plainShikiRequests.length,
      plainRequests,
      highlightRequestCount: highlightFiles.length,
      keywordVisible,
    },
  }
  const resultsDir = path.join(here, 'results')
  mkdirSync(resultsDir, { recursive: true })
  writeFileSync(
    path.join(resultsDir, 'markdown-metrics.json'),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf-8',
  )
  console.log(
    `[markdown-metrics] 首屏 JS: raw=${entryJs.raw} gzip=${entryJs.gzip}（${entryJs.files.map((f) => f.file).join(', ')}）`,
  )
  console.log(
    `[markdown-metrics] 首次高亮新增异步请求: raw=${firstHighlightAsync.raw} gzip=${firstHighlightAsync.gzip} count=${highlightFiles.length}`,
  )
  for (const file of highlightFiles) {
    console.log(`  - ${file.url} raw=${file.raw} gzip=${file.gzip}`)
  }
  console.log(
    `[markdown-metrics] 全部异步资源: raw=${allAsync.raw} gzip=${allAsync.gzip}（js gzip=${allAsyncJs.gzip} css gzip=${allAsyncCss.gzip}，${allAsyncJs.files.length + allAsyncCss.files.length} 文件）`,
  )
  console.log(
    `[markdown-metrics] 纯文本页 shiki 请求数: ${plainShikiRequests.length}；高亮 token 出现: ${keywordVisible}`,
  )
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
