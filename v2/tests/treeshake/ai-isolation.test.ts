// AI 隔离 tree-shaking 场景（计划 13.8 行 6/7）：真实 ui/ai 包 tarball 消费项目验证。
// 场景 A：仅 Core 单组件 → 零 AI/Markdown/Shiki 残留；场景 B：仅 AI Bubble → 不引完整 AI 库，shiki 仅异步。
// 断言口径与 matrix.test.ts 一致：JS/CSS 全文按类名/依赖标记检索；首屏 = index.html 直接引用的 js/css。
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
import { describe, expect, it } from 'vitest'
import { readPackedManifest, runInConsumer } from '../package/consumer'
import { readUtf8, runCli, v2Root } from '../package/helpers'

const cacheRoot = resolve(v2Root, 'node_modules/.cache/q02-ai-consumer')
const appDir = resolve(cacheRoot, 'app')

// markdown-it / shiki 的运行时特征标记（消费侧产物全文检索用）
const MARKDOWN_IT_MARKERS = ['normalizeLink', 'parseLinkDestination']
const SHIKI_MARKERS = ['codeToHast', 'createHighlighter']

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
function ensurePacked(): { uiTgz: string; aiTgz: string } {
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

let installed = false

function ensureInstalled(): void {
  const { uiTgz, aiTgz } = ensurePacked()
  if (installed) return
  // 3) 独立消费项目（--ignore-workspace 脱离 v2 工作区；版本与 v2 catalog 对齐）
  mkdirSync(resolve(appDir, 'src'), { recursive: true })
  writeFileSync(
    resolve(appDir, 'package.json'),
    `${JSON.stringify(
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
        },
      },
      null,
      2,
    )}\n`,
    'utf-8',
  )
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
  writeFileSync(
    resolve(appDir, 'src/main.ts'),
    [
      "import { createVaporApp } from 'vue'",
      "import App from './app.vue'",
      '',
      "createVaporApp(App).mount('#app')",
      '',
    ].join('\n'),
    'utf-8',
  )
  cpSync(uiTgz, resolve(appDir, 'fit-ui.tgz'))
  cpSync(aiTgz, resolve(appDir, 'fit-ai.tgz'))
  // 双 tgz 哈希缓存安装结果；tgz 变化须删锁强制重解析（pnpm 信任既有锁文件 integrity）
  const hash = createHash('sha256')
    .update(readFileSync(uiTgz))
    .update(readFileSync(aiTgz))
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

interface BuildOutput {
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

function buildScenario(app: string): BuildOutput {
  writeFileSync(resolve(appDir, 'src/app.vue'), app, 'utf-8')
  const result = runInConsumer(appDir, ['node_modules/vite/bin/vite.js', 'build'])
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

describe('AI 隔离 tree-shaking（真实包 tarball 消费侧构建）', () => {
  it('tarball 清单：AI 依赖锁定具体版本，Core 零运行时依赖，exports 全部指向 dist', () => {
    const { uiTgz, aiTgz } = ensurePacked()
    const uiManifest = readPackedManifest(uiTgz)
    const aiManifest = readPackedManifest(aiTgz)

    // AI 包声明 markdown-it/shiki 为运行时依赖，catalog: 必须已被 pack 替换为具体版本
    const aiDeps = aiManifest.dependencies as Record<string, string>
    expect(aiDeps['markdown-it']).toBe('15.2.1')
    expect(aiDeps.shiki).toBe('4.8.2')

    // Core 包零运行时依赖（vue 仅 peer）
    expect(uiManifest.dependencies ?? {}).toEqual({})
    expect((uiManifest.peerDependencies as Record<string, string>).vue).toBeTruthy()

    // 发布出口全部指向 dist 产物，禁止泄漏 ./src/ 源码路径
    for (const manifest of [uiManifest, aiManifest]) {
      const exportsText = JSON.stringify(manifest.exports)
      expect(exportsText).not.toContain('./src/')
      expect(exportsText).toContain('./dist/')
    }
    const uiExports = uiManifest.exports as Record<string, { import: string }>
    const aiExports = aiManifest.exports as Record<string, { import: string }>
    expect(uiExports['./button'].import).toBe('./dist/button/index.js')
    expect(aiExports['./bubble'].import).toBe('./dist/bubble/index.js')
  }, 480_000)

  it('场景 A：仅 Core 单组件（FitButton）→ 零 AI/Markdown/Shiki 残留', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
        '</script>',
        '',
        '<template>',
        '  <FitButton>only-button</FitButton>',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-button')
    expect(out.js).not.toContain('fit-ai-')
    for (const marker of [...MARKDOWN_IT_MARKERS, ...SHIKI_MARKERS]) {
      expect(out.js).not.toContain(marker)
    }
    expect(out.css).toContain('.fit-button')
    expect(out.css).toContain('--fit-')
    expect(out.css).not.toContain('.fit-ai-')
  }, 480_000)

  it('场景 B：仅 AI Bubble → 含 Markdown 不含其余 AI 组件与 Core，shiki 仅异步 chunk', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'",
        '</script>',
        '',
        '<template>',
        '  <FitAiBubble',
        `    :message="{ id: 'm1', role: 'assistant', content: '你好', status: 'completed' }"`,
        '  />',
        '</template>',
        '',
      ].join('\n'),
    )
    // Bubble + 内部 Markdown（markdown-it 同步进包）
    expect(out.js).toContain('fit-ai-bubble')
    expect(out.js).toContain('fit-ai-markdown')
    expect(out.js).toContain('normalizeLink')
    // 不引完整 AI 库：其余 AI 组件与 Core 组件零残留
    for (const cls of [
      'fit-ai-sender',
      'fit-ai-prompts',
      'fit-ai-chat',
      'fit-ai-bubble-list',
      'fit-button',
    ]) {
      expect(out.js).not.toContain(cls)
    }
    expect(out.css).toContain('.fit-ai-bubble')
    expect(out.css).toContain('.fit-ai-markdown')
    for (const cls of [
      '.fit-ai-sender',
      '.fit-ai-prompts',
      '.fit-ai-chat',
      '.fit-ai-bubble-list',
      '.fit-button',
    ]) {
      expect(out.css).not.toContain(cls)
    }
    // shiki 仅 dynamic import：首屏 JS 不含，异步 chunk 含
    expect(out.entryJs).not.toContain('codeToHast')
    expect(out.asyncJs).toContain('codeToHast')
    expect(out.js).toContain('codeToHast')
  }, 480_000)
})
