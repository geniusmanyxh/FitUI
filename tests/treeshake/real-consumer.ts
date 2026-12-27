// 真实包消费夹具（ui/ai tarball 独立消费项目）：构建 + pack + 安装 + 逐场景真实 vite build。
// 由 ai-isolation.test.ts 抽取共享（Q03），供 real-matrix / size-audit / style-* / U05 消费验收复用；
// 安装目录位于仓库外临时缓存（脱离 monorepo 模块解析），按 tarball + 消费清单 + 工具版本哈希缓存。
import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInConsumer } from '../package/consumer'
import { consumerCacheRoot, ensureConsumerFixture } from '../package/consumer-fixture'
import { readUtf8, runCli, v2Root } from '../package/helpers'

const packCacheRoot = resolve(v2Root, 'node_modules/.cache/fitui-pack')
export const appDir = resolve(consumerCacheRoot, 'runtime-app')

function run(command: string, args: string[], cwd: string, timeout = 200_000): string {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf-8',
    shell: true,
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    timeout,
  })
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} 失败（cwd=${cwd}）:\n${result.stdout}\n${result.stderr}`,
    )
  }
  return result.stdout ?? ''
}

let packed: { uiTgz: string; aiTgz: string } | undefined

// 构建 + pack 放入首个用例内惰性执行（memoized），避免 beforeAll hookTimeout 超限
export function ensurePacked(): { uiTgz: string; aiTgz: string } {
  if (packed) return packed
  // 1) 真实包产物保持最新（generate + build；管线允许产物，tracked 文件应零变化）
  for (const kind of ['ui', 'ai']) {
    const build = runCli('internal/build/bin/build.mjs', [kind])
    if (build.status !== 0) {
      throw new Error(`${kind} 包构建失败:\n${build.stdout}\n${build.stderr}`)
    }
  }
  // 2) pnpm pack（pnpm 将 publishConfig.exports 与 catalog: 版本应用到 tarball 清单）
  mkdirSync(packCacheRoot, { recursive: true })
  for (const file of readdirSync(packCacheRoot)) {
    if (file.endsWith('.tgz')) rmSync(resolve(packCacheRoot, file))
  }
  for (const pkg of ['ui', 'ai']) {
    run('pnpm', ['pack', '--pack-destination', packCacheRoot], resolve(v2Root, 'packages', pkg))
  }
  const find = (prefix: string): string => {
    const name = readdirSync(packCacheRoot).find((f) => f.startsWith(prefix) && f.endsWith('.tgz'))
    if (!name) throw new Error(`pnpm pack 未产出 ${prefix}*.tgz（${packCacheRoot}）`)
    return resolve(packCacheRoot, name)
  }
  packed = { uiTgz: find('geniusmanyxh-fit-ui-'), aiTgz: find('geniusmanyxh-fit-ai-') }
  return packed
}

// 默认入口：vapor 应用挂载（场景可经 buildScenario opts.main 覆盖）
const DEFAULT_MAIN = [
  "import { createVaporApp } from 'vue'",
  "import App from './app.vue'",
  '',
  "createVaporApp(App).mount('#app')",
  '',
].join('\n')

const TSCONFIG = `${JSON.stringify(
  {
    compilerOptions: {
      target: 'ES2022',
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      module: 'ESNext',
      moduleResolution: 'bundler',
      strict: true,
      skipLibCheck: false,
      noEmit: true,
      types: ['vite/client'],
    },
    include: ['src'],
  },
  null,
  2,
)}\n`

const VITE_CONFIG = [
  "import vue from '@vitejs/plugin-vue'",
  "import { defineConfig } from 'vite'",
  '',
  'export default defineConfig({',
  '  plugins: [vue()],',
  "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
  '})',
  '',
].join('\n')

const VITE_AUTO_CONFIG = [
  "import vue from '@vitejs/plugin-vue'",
  "import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'",
  "import { defineConfig } from 'vite'",
  '',
  'export default defineConfig({',
  '  plugins: [vue(), fitVaporPlugin()],',
  "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
  '})',
  '',
].join('\n')

const VITE_AUTO_AI_CONFIG = [
  "import vue from '@vitejs/plugin-vue'",
  "import fitAiVaporPlugin from '@geniusmanyxh/fit-ai/vite'",
  "import { defineConfig } from 'vite'",
  '',
  'export default defineConfig({',
  '  plugins: [vue(), fitAiVaporPlugin()],',
  "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
  '})',
  '',
].join('\n')

const VITE_SIZE_CONFIG = [
  "import vue from '@vitejs/plugin-vue'",
  "import { defineConfig } from 'vite'",
  '',
  'export default defineConfig({',
  '  plugins: [vue()],',
  "  build: { outDir: 'dist', emptyOutDir: true },",
  '})',
  '',
].join('\n')

const INDEX_HTML = [
  '<!doctype html>',
  '<html lang="zh-CN">',
  '  <head><meta charset="UTF-8" /><title>consumer-runtime</title></head>',
  '  <body>',
  '    <div id="app"></div>',
  '    <script type="module" src="/src/main.ts"></script>',
  '  </body>',
  '</html>',
  '',
].join('\n')

let installed = false

export function ensureInstalled(): void {
  const { uiTgz, aiTgz } = ensurePacked()
  if (installed) return
  // 独立消费项目（仓库外临时缓存 + --ignore-workspace；版本与 v2 catalog 对齐）
  ensureConsumerFixture({
    cacheKey: 'runtime-app',
    name: 'consumer-u05-runtime',
    dependencies: {
      '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz',
      '@geniusmanyxh/fit-ai': 'file:./fit-ai.tgz',
      vue: '3.6.0-rc.20',
    },
    devDependencies: {
      '@vitejs/plugin-vue': '6.1.2',
      typescript: '5.9.3',
      vite: '8.4.5',
      'vue-tsc': '3.4.4',
    },
    files: {
      'vite.config.ts': VITE_CONFIG,
      'vite.auto.config.ts': VITE_AUTO_CONFIG,
      'vite.auto-ai.config.ts': VITE_AUTO_AI_CONFIG,
      'vite.size.config.ts': VITE_SIZE_CONFIG,
      'tsconfig.json': TSCONFIG,
      'index.html': INDEX_HTML,
      'src/main.ts': DEFAULT_MAIN,
    },
    tarballs: { 'fit-ui.tgz': uiTgz, 'fit-ai.tgz': aiTgz },
    installTimeout: 400_000,
  })
  installed = true
}

export interface BuildOutput {
  js: string
  css: string
  entryJs: string
  entryCss: string
  asyncJs: string
  asyncCss: string
}

function collect(dir: string, ext: string, filter?: (file: string) => boolean): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) text += collect(full, ext, filter)
    else if (entry.name.endsWith(ext) && (!filter || filter(full))) text += readUtf8(full)
  }
  return text
}

export function buildScenario(app: string, opts?: { main?: string; config?: string }): BuildOutput {
  writeFileSync(resolve(appDir, 'src/main.ts'), opts?.main ?? DEFAULT_MAIN, 'utf-8')
  writeFileSync(resolve(appDir, 'src/app.vue'), app, 'utf-8')
  const args = ['node_modules/vite/bin/vite.js', 'build']
  if (opts?.config) args.push('--config', opts.config)
  const result = runInConsumer(appDir, args)
  if (result.status !== 0) throw new Error(`场景构建失败:\n${result.output}`)
  const dist = resolve(appDir, 'dist')
  const html = readUtf8(resolve(dist, 'index.html'))
  const refs = [...html.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((m) => resolve(dist, m[1] ?? ''))
  const entrySet = new Set(refs)
  return {
    js: collect(dist, '.js'),
    css: collect(dist, '.css'),
    entryJs: collect(dist, '.js', (f) => entrySet.has(f)),
    entryCss: collect(dist, '.css', (f) => entrySet.has(f)),
    asyncJs: collect(dist, '.js', (f) => !entrySet.has(f)),
    asyncCss: collect(dist, '.css', (f) => !entrySet.has(f)),
  }
}

/** 消费侧 vue-tsc --noEmit 类型检查（须先 buildScenario 写入待检场景源码）。 */
export function typecheckConsumer(): { status: number | null; output: string } {
  return runInConsumer(appDir, ['node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit'])
}
