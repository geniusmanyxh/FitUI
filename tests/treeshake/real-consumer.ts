// 真实包消费夹具（ui/ai tarball 独立消费项目）：构建 + pack + 安装 + 逐场景真实 vite build。
// 由 ai-isolation.test.ts 抽取共享（Q03），供 real-matrix / size-audit 复用；
// 产物与安装落在 node_modules/.cache（gitignore），按 tgz + package.json 哈希缓存安装结果。
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { runInConsumer } from '../package/consumer'
import { readUtf8, runCli, v2Root } from '../package/helpers'

const cacheRoot = resolve(v2Root, 'node_modules/.cache/q02-ai-consumer')
export const appDir = resolve(cacheRoot, 'app')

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
  mkdirSync(cacheRoot, { recursive: true })
  for (const file of readdirSync(cacheRoot)) {
    if (file.endsWith('.tgz')) rmSync(resolve(cacheRoot, file))
  }
  for (const pkg of ['ui', 'ai']) {
    run('pnpm', ['pack', '--pack-destination', cacheRoot], resolve(v2Root, 'packages', pkg))
  }
  const find = (prefix: string): string => {
    const name = readdirSync(cacheRoot).find((f) => f.startsWith(prefix) && f.endsWith('.tgz'))
    if (!name) throw new Error(`pnpm pack 未产出 ${prefix}*.tgz（${cacheRoot}）`)
    return resolve(cacheRoot, name)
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

let installed = false

export function ensureInstalled(): void {
  const { uiTgz, aiTgz } = ensurePacked()
  if (installed) return
  // 3) 独立消费项目（--ignore-workspace 脱离 v2 工作区；版本与 v2 catalog 对齐）
  mkdirSync(resolve(appDir, 'src'), { recursive: true })
  const pkgJson = `${JSON.stringify(
    {
      name: 'consumer-q02-ai',
      version: '0.0.0',
      private: true,
      type: 'module',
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
    },
    null,
    2,
  )}\n`
  writeFileSync(resolve(appDir, 'package.json'), pkgJson, 'utf-8')
  // 场景全部显式子路径导入，不接自动导入插件；minify off 保证类名/标记可检索
  writeFileSync(
    resolve(appDir, 'vite.config.ts'),
    [
      "import vue from '@vitejs/plugin-vue'",
      "import { defineConfig } from 'vite'",
      '',
      'export default defineConfig({',
      '  plugins: [vue()],',
      "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
      '})',
      '',
    ].join('\n'),
    'utf-8',
  )
  // 自动导入场景：包级 Vapor 插件（真实包 /vite 出口）注入组件 import
  writeFileSync(
    resolve(appDir, 'vite.auto.config.ts'),
    [
      "import vue from '@vitejs/plugin-vue'",
      "import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'",
      "import { defineConfig } from 'vite'",
      '',
      'export default defineConfig({',
      '  plugins: [vue(), fitVaporPlugin()],',
      "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
      '})',
      '',
    ].join('\n'),
    'utf-8',
  )
  // 自动导入场景（AI）：包级 Vapor 插件（真实包 /vite 出口）注入组件 import
  writeFileSync(
    resolve(appDir, 'vite.auto-ai.config.ts'),
    [
      "import vue from '@vitejs/plugin-vue'",
      "import fitAiVaporPlugin from '@geniusmanyxh/fit-ai/vite'",
      "import { defineConfig } from 'vite'",
      '',
      'export default defineConfig({',
      '  plugins: [vue(), fitAiVaporPlugin()],',
      "  build: { outDir: 'dist', emptyOutDir: true, minify: false, cssMinify: false },",
      '})',
      '',
    ].join('\n'),
    'utf-8',
  )
  // 体积审计场景：minify/cssMinify 走默认开启（发布口径）
  writeFileSync(
    resolve(appDir, 'vite.size.config.ts'),
    [
      "import vue from '@vitejs/plugin-vue'",
      "import { defineConfig } from 'vite'",
      '',
      'export default defineConfig({',
      '  plugins: [vue()],',
      "  build: { outDir: 'dist', emptyOutDir: true },",
      '})',
      '',
    ].join('\n'),
    'utf-8',
  )
  // 消费侧类型检查（vue-tsc --noEmit）：独立 tsconfig，不 extends 工作区配置
  writeFileSync(
    resolve(appDir, 'tsconfig.json'),
    `${JSON.stringify(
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
    )}\n`,
    'utf-8',
  )
  writeFileSync(
    resolve(appDir, 'index.html'),
    [
      '<!doctype html>',
      '<html lang="zh-CN">',
      '  <head><meta charset="UTF-8" /><title>consumer-q02-ai</title></head>',
      '  <body>',
      '    <div id="app"></div>',
      '    <script type="module" src="/src/main.ts"></script>',
      '  </body>',
      '</html>',
      '',
    ].join('\n'),
    'utf-8',
  )
  writeFileSync(resolve(appDir, 'src/main.ts'), DEFAULT_MAIN, 'utf-8')
  cpSync(uiTgz, resolve(appDir, 'fit-ui.tgz'))
  cpSync(aiTgz, resolve(appDir, 'fit-ai.tgz'))
  // 双 tgz + package.json 哈希缓存安装结果（devDeps 变化须触发重装）；
  // tgz 变化须删锁强制重解析（pnpm 信任既有锁文件 integrity）
  const hash = createHash('sha256')
    .update(readFileSync(uiTgz))
    .update(readFileSync(aiTgz))
    .update(pkgJson)
    .digest('hex')
  const marker = resolve(appDir, '.install-marker')
  if (!existsSync(marker) || readFileSync(marker, 'utf-8') !== hash) {
    rmSync(resolve(appDir, 'pnpm-lock.yaml'), { force: true })
    // 消费侧独立安装显式走 npmjs（镜像可能缺 catalog pinned 版本），仅影响缓存目录。
    // shiki 语法文件量大，Windows 硬链接落盘慢，安装预算放宽到 400s。
    run(
      'pnpm',
      [
        'install',
        '--ignore-workspace',
        '--prefer-offline',
        '--registry=https://registry.npmjs.org',
      ],
      appDir,
      400_000,
    )
    writeFileSync(marker, hash, 'utf-8')
  }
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
    const full = join(dir, entry.name)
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
