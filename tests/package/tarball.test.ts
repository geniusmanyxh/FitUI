import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ensureConsumer, readPackedManifest, runInConsumer, type ConsumerContext } from './consumer'
import { countOccurrences, readUtf8 } from './helpers'

let ctx: ConsumerContext
let manifest: Record<string, unknown>

function collectByExt(dir: string, ext: string): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) text += collectByExt(full, ext)
    else if (entry.name.endsWith(ext)) text += readUtf8(full)
  }
  return text
}

beforeAll(() => {
  ctx = ensureConsumer()
  manifest = readPackedManifest(ctx.tgz)
})

describe('tarball 消费：pnpm pack + 独立安装 + 构建 + 类型检查', () => {
  it('pnpm pack 应用 publishConfig.exports：清单指向 dist、无 src 泄漏', () => {
    const exports = manifest.exports as Record<string, unknown>
    expect(exports['.']).toEqual({ types: './dist/index.d.ts', import: './dist/index.js' })
    expect(exports['./probe-a']).toEqual({
      types: './dist/probe-a/index.d.ts',
      import: './dist/probe-a/index.js',
    })
    expect(JSON.stringify(exports)).not.toContain('./src/')
    expect(manifest.files).toEqual(['dist'])
  })

  it('全部 exports 子路径在消费侧可解析；JS 入口可被 Node 直接导入；Resolver 返回子路径', () => {
    const subpaths = Object.keys(manifest.exports as Record<string, unknown>)
    const probe = resolve(ctx.dir, 'probe-exports.mjs')
    writeFileSync(
      probe,
      [
        "const pkg = '@fit-fixtures/build-probe'",
        'const subpaths = JSON.parse(process.argv[2])',
        'const importable = new Set(process.argv.slice(3))',
        'const resolved = {}',
        'for (const sub of subpaths) {',
        "  const spec = sub === '.' ? pkg : `${pkg}/${sub.slice(2)}`",
        '  const url = import.meta.resolve(spec)',
        '  resolved[sub] = url',
        '  if (importable.has(sub)) await import(url)',
        '}',
        'const { FitUIResolver } = await import(import.meta.resolve(`${pkg}/resolver`))',
        'const resolveFit = FitUIResolver()',
        "console.log(JSON.stringify({ resolved, probeA: resolveFit('FitProbeA'), ai: resolveFit('FitAiChat') ?? null }))",
        '',
      ].join('\n'),
      'utf-8',
    )
    const result = runInConsumer(ctx.dir, [
      probe,
      JSON.stringify(subpaths),
      // '.'/ './full' 的 chunk 依赖 vue 的 vapor 导出，Node ESM（CJS 互操作）不提供，
      // 仅做解析断言；运行时导入验证限于无 vue 运行时依赖的入口。
      './resolver',
      './vite',
      './icons/check',
      './icons/close',
    ])
    expect(result.status, result.output).toBe(0)
    const data = JSON.parse(result.output.trim().split('\n').at(-1) ?? '{}') as {
      resolved: Record<string, string>
      probeA: { name: string; from: string }
      ai: null
    }
    for (const sub of subpaths) {
      const url = data.resolved[sub]
      expect(url, `子路径 ${sub} 未解析`).toBeTruthy()
      if (sub === './package.json') continue
      expect(url, `子路径 ${sub} 未指向 dist: ${url}`).toContain('/dist/')
    }
    expect(data.probeA).toEqual({ name: 'FitProbeA', from: '@fit-fixtures/build-probe/probe-a' })
    expect(data.ai).toBeNull()
  })

  it('消费侧 vite build 成功：JS/CSS 产物含组件与主题，主题标记仅 1 次', () => {
    const result = runInConsumer(ctx.dir, ['node_modules/vite/bin/vite.js', 'build'])
    expect(result.status, result.output).toBe(0)
    const dist = resolve(ctx.dir, 'dist')
    expect(existsSync(resolve(dist, 'index.html'))).toBe(true)
    const js = collectByExt(dist, '.js')
    const css = collectByExt(dist, '.css')
    expect(js).toContain('fit-probe-a')
    expect(js).toContain('tarball-ok')
    expect(css).toContain('.fit-probe-a')
    expect(countOccurrences(css, '--fit-probe-theme-marker')).toBe(1)
  })

  it('消费侧 vue-tsc 通过：d.ts 沿 exports types 条件解析', () => {
    const result = runInConsumer(ctx.dir, [
      'node_modules/vue-tsc/bin/vue-tsc.js',
      '--noEmit',
      '-p',
      'tsconfig.json',
    ])
    expect(result.status, result.output).toBe(0)
  })
})
