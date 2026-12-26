import { existsSync, readdirSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import { beforeAll, describe, expect, it } from 'vitest'
import { validateExports } from '../../internal/build/src/index'
import { countOccurrences, fixtureRoot, readUtf8, runCli, v2Root } from './helpers'

const dist = (p: string) => resolve(fixtureRoot, 'dist', p)
const src = (p: string) => resolve(fixtureRoot, 'src', p)

beforeAll(() => {
  const result = runCli('internal/build/bin/build.mjs', ['ui', '--root', fixtureRoot])
  if (result.status !== 0) {
    throw new Error(
      `build CLI 失败（status=${result.status}）:\n${result.stdout}\n${result.stderr}`,
    )
  }
})

describe('库构建：多入口 + CSS 分割 + d.ts + exports', () => {
  it('多入口 JS 产物齐全（index/full/resolver/vite/style/theme/每组件/每图标）', () => {
    const files = [
      'index.js',
      'full.js',
      'resolver.js',
      'vite.js',
      'style.js',
      'theme.js',
      'probe-a/index.js',
      'probe-b/index.js',
      'probe-c/index.js',
      'icons/check.js',
      'icons/close.js',
    ]
    for (const file of files) {
      expect(existsSync(dist(file)), `缺少 dist/${file}`).toBe(true)
    }
  })

  it('组件 JS 副作用关联公共主题与自身 CSS（头部双 import）', () => {
    for (const dir of ['probe-a', 'probe-b', 'probe-c']) {
      const js = readUtf8(dist(`${dir}/index.js`))
      expect(
        js.startsWith("import '../theme.css'\nimport './style.css'"),
        `${dir}/index.js 头部缺少主题/CSS 关联`,
      ).toBe(true)
    }
  })

  it('每组件独立 style.css：含自身样式、不内联主题（主题经 JS 共享模块去重）', () => {
    const classes: Record<string, string> = {
      'probe-a': '.fit-probe-a',
      'probe-b': '.fit-probe-b',
      'probe-c': '.fit-probe-c',
    }
    for (const [dir, cls] of Object.entries(classes)) {
      const css = readUtf8(dist(`${dir}/style.css`))
      expect(css).toContain(cls)
      expect(css).not.toContain("@import '../theme.css'")
      expect(css).not.toContain('--fit-probe-theme-marker')
    }
  })

  it('公共主题单模块：theme.css 标记仅 1 次；style.css 汇总全量且标记仅 1 次', () => {
    const theme = readUtf8(dist('theme.css'))
    expect(countOccurrences(theme, '--fit-probe-theme-marker')).toBe(1)
    const style = readUtf8(dist('style.css'))
    expect(countOccurrences(style, '--fit-probe-theme-marker')).toBe(1)
    for (const cls of ['.fit-probe-a', '.fit-probe-b', '.fit-probe-c', '.fit-probe-c__row']) {
      expect(style).toContain(cls)
    }
    expect(readUtf8(dist('theme.js'))).toContain("import './theme.css'")
    expect(readUtf8(dist('style.js'))).toContain("import './style.css'")
    expect(readUtf8(dist('full.js')).startsWith("import './style.css'")).toBe(true)
  })

  it('vue-tsc 产出 d.ts（入口/组件/SFC/图标/resolver/vite）', () => {
    const files = [
      'index.d.ts',
      'full.d.ts',
      'probe-a/index.d.ts',
      'probe-a/fit-probe-a.vue.d.ts',
      'probe-c/fit-probe-c-row.vue.d.ts',
      'icons/check.d.ts',
      'resolver/index.d.ts',
      'vite/index.d.ts',
    ]
    for (const file of files) {
      expect(existsSync(dist(file)), `缺少 dist/${file}`).toBe(true)
    }
  })

  it('full 入口全量注册；vite 入口保持 vue/compiler-sfc 外部化', () => {
    const full = readUtf8(dist('full.js'))
    for (const name of ['FitProbeA', 'FitProbeB', 'FitProbeC', 'FitProbeCRow']) {
      expect(full).toContain(name)
    }
    expect(full).toContain('app.component')
    expect(readUtf8(dist('vite.js'))).toContain('vue/compiler-sfc')
  })

  it('exports 同步生成：dev 指向 src，publishConfig 指向 dist', () => {
    const pkg = JSON.parse(readUtf8(resolve(fixtureRoot, 'package.json')))
    expect(pkg.exports['.']).toBe('./src/index.ts')
    expect(pkg.exports['./full']).toBe('./src/full.ts')
    expect(pkg.exports['./resolver']).toBe('./src/resolver/index.ts')
    expect(pkg.exports['./vite']).toBe('./src/vite/index.ts')
    expect(pkg.exports['./style']).toBe('./src/style.ts')
    expect(pkg.exports['./theme']).toBe('./src/theme.ts')
    expect(pkg.exports['./probe-a']).toBe('./src/probe-a/index.ts')
    expect(pkg.exports['./probe-a/style.css']).toBe('./src/probe-a/style/index.css')
    expect(pkg.exports['./icons/check']).toBe('./src/icons/check.ts')

    const pub = pkg.publishConfig.exports
    expect(pub['.']).toEqual({ types: './dist/index.d.ts', import: './dist/index.js' })
    expect(pub['./probe-a']).toEqual({
      types: './dist/probe-a/index.d.ts',
      import: './dist/probe-a/index.js',
    })
    expect(pub['./vite']).toEqual({ types: './dist/vite/index.d.ts', import: './dist/vite.js' })
    expect(pub['./resolver']).toEqual({
      types: './dist/resolver/index.d.ts',
      import: './dist/resolver.js',
    })
    expect(pub['./style']).toBe('./dist/style.css')
    expect(pub['./theme']).toBe('./dist/theme.css')
    expect(pub['./probe-a/style.css']).toBe('./dist/probe-a/style.css')
    expect(pub['./icons/check']).toEqual({
      types: './dist/icons/check.d.ts',
      import: './dist/icons/check.js',
    })
    expect(pkg.sideEffects).toEqual([
      '**/*.css',
      './src/*/index.ts',
      './src/full.ts',
      './src/style.ts',
      './src/theme.ts',
      './dist/*/index.js',
      './dist/full.js',
      './dist/style.js',
      './dist/theme.js',
    ])
  })

  it('exports 校验通过：目标存在、无内部包泄漏、无绝对路径、无源码别名', async () => {
    expect(await validateExports(fixtureRoot)).toEqual([])
    expect(existsSync(src('generated/manifest.json'))).toBe(true)
  })

  it('产物不含构建机绝对路径/工作区路径（__file 泄漏回归）', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = resolve(dir, e.name)
        if (e.isDirectory()) return walk(full)
        return full.endsWith('.js') ? [full] : []
      })
    const files = walk(resolve(fixtureRoot, 'dist'))
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const js = readUtf8(file)
      expect(js, `${file} 含盘符绝对路径`).not.toMatch(/\b[A-Za-z]:[\\/]/)
      expect(js, `${file} 含工作区路径`).not.toContain('MyCodeSpace')
      expect(js, `${file} 含 __file 调试属性`).not.toContain('__file')
    }
  })

  it('源码消费 full：sideEffects 白名单保留全量样式（dev exports 回归）', async () => {
    // dev exports './full' → src/full.ts：消费侧仅用命名导出时，
    // full.ts 若不在 sideEffects 白名单，其 import './style' 会被摇掉导致全量样式丢失。
    const tmp = resolve(v2Root, 'node_modules/.cache/p01-src-full')
    await mkdir(tmp, { recursive: true })
    const entry = resolve(tmp, 'main.ts')
    const rel = relative(tmp, src('full.ts')).replaceAll('\\', '/')
    await writeFile(entry, `import { install } from '${rel}'\nconsole.log(install)\n`, 'utf-8')
    const output = await build({
      root: tmp,
      configFile: false,
      plugins: [vue()],
      logLevel: 'silent',
      build: {
        write: false,
        minify: false,
        lib: { entry, formats: ['es'] },
        rolldownOptions: { external: ['vue', /^vue\//] },
      },
    })
    const chunks = Array.isArray(output) ? output.flatMap((o) => o.output) : output.output
    const css = chunks
      .map((c) => (c.type === 'asset' && c.fileName.endsWith('.css') ? String(c.source) : ''))
      .join('\n')
    for (const cls of ['.fit-probe-a', '.fit-probe-b', '.fit-probe-c', '.fit-probe-c__row']) {
      expect(css).toContain(cls)
    }
    expect(countOccurrences(css, '--fit-probe-theme-marker')).toBe(1)
  })
})
