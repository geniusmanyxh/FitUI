import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { defineComponentMeta, generatePackage } from '../../internal/generators/src/index'
import { fixtureRoot, packageName, readUtf8, runCli, v2Root } from './helpers'

interface ResolverResult {
  name: string
  from: string
}
type Resolver = (name: string) => ResolverResult | undefined

async function importFresh(file: string): Promise<Record<string, unknown>> {
  return (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as Record<string, unknown>
}

const aiVariantRoot = resolve(v2Root, 'internal/generators/.tmp/ai-variant.local')

/** 复制夹具 src 到 generators 包内临时变体（meta 自引用可解析；*.local 已 gitignore）。 */
async function makeVariant(name: string): Promise<string> {
  const root = resolve(v2Root, `internal/generators/.tmp/${name}.local`)
  await mkdir(root, { recursive: true })
  await cp(resolve(fixtureRoot, 'src'), resolve(root, 'src'), { recursive: true })
  return root
}

afterAll(async () => {
  await rm(resolve(v2Root, 'internal/generators/.tmp'), { recursive: true, force: true })
})

describe('生成器：component.meta.ts 扫描与产物', () => {
  it('defineComponentMeta 原样返回元数据（类型契约）', () => {
    const meta = defineComponentMeta({
      name: 'FitProbeA',
      dir: 'probe-a',
      category: 'basic',
      description: 'x',
      exports: ['FitProbeA'],
      docs: '/components/probe-a',
      examples: ['basic'],
    })
    expect(meta.name).toBe('FitProbeA')
  })

  it('扫描夹具 src/*/component.meta.ts，按目录排序产出 manifest 与文档导航', async () => {
    const result = await generatePackage({ root: fixtureRoot, kind: 'ui' })
    expect(result.components.map((c) => c.dir)).toEqual(['probe-a', 'probe-b', 'probe-c'])

    const manifest = JSON.parse(readUtf8(resolve(fixtureRoot, 'src/generated/manifest.json')))
    expect(manifest.package).toBe(packageName)
    expect(manifest.kind).toBe('ui')
    expect(manifest.components).toHaveLength(3)
    const c = manifest.components.find((x: { name: string }) => x.name === 'FitProbeC')
    expect(c.exports).toEqual(['FitProbeC', 'FitProbeCRow'])
    expect(c.category).toBe('data')

    const nav = JSON.parse(readUtf8(resolve(fixtureRoot, 'src/generated/docs-nav.json')))
    expect(nav.kind).toBe('ui')
    expect(nav.categories.basic.map((x: { name: string }) => x.name)).toEqual(['FitProbeA'])
    expect(nav.categories.form.map((x: { name: string }) => x.name)).toEqual(['FitProbeB'])
    expect(nav.categories.data.map((x: { name: string }) => x.name)).toEqual(['FitProbeC'])
  })

  it('根入口静态命名再导出全部 exports 与类型', () => {
    const index = readUtf8(resolve(fixtureRoot, 'src/index.ts'))
    expect(index).toContain("export { FitProbeA } from './probe-a/index'")
    expect(index).toContain("export { FitProbeB } from './probe-b/index'")
    expect(index).toContain("export { FitProbeC, FitProbeCRow } from './probe-c/index'")
    expect(index).toContain("export type * from './probe-a/types'")
    expect(index).toContain('由 @fit-internal/generators 生成')
  })

  it('full 入口独立全量注册（install + default）', () => {
    const full = readUtf8(resolve(fixtureRoot, 'src/full.ts'))
    expect(full).toContain("import type { App } from 'vue'")
    for (const name of ['FitProbeA', 'FitProbeB', 'FitProbeC', 'FitProbeCRow']) {
      expect(full).toContain(`app.component('${name}', ${name})`)
    }
    expect(full).toContain('export function install(app: App)')
    expect(full).toContain('export default { install }')
  })

  it('白名单覆盖全部导出名（含子组件）并映射到组件目录', () => {
    const whitelist = readUtf8(resolve(fixtureRoot, 'src/generated/whitelist.ts'))
    expect(whitelist).toContain("FitProbeA: 'probe-a'")
    expect(whitelist).toContain("FitProbeB: 'probe-b'")
    expect(whitelist).toContain("FitProbeC: 'probe-c'")
    expect(whitelist).toContain("FitProbeCRow: 'probe-c'")
  })

  it('FitUIResolver 命中白名单返回组件入口，拒绝 FitAi* 与未知组件', async () => {
    const mod = await importFresh(resolve(fixtureRoot, 'src/resolver/index.ts'))
    const resolver = (mod.FitUIResolver as () => Resolver)()
    expect(resolver('FitProbeA')).toEqual({ name: 'FitProbeA', from: `${packageName}/probe-a` })
    expect(resolver('FitProbeCRow')).toEqual({
      name: 'FitProbeCRow',
      from: `${packageName}/probe-c`,
    })
    expect(resolver('FitAiChat')).toBeUndefined()
    expect(resolver('ElButton')).toBeUndefined()
  })

  it('FitAiResolver 与 FitUIResolver 白名单互相隔离', async () => {
    // 将夹具复制为 AI 变体（改名 FitProbe* → FitAiProbe*），放在 generators 包内
    // 以便 meta 的 '@fit-internal/generators' 自引用解析；*.local 已被 gitignore。
    await mkdir(aiVariantRoot, { recursive: true })
    await cp(resolve(fixtureRoot, 'src'), resolve(aiVariantRoot, 'src'), { recursive: true })
    for (const dir of ['probe-a', 'probe-b', 'probe-c']) {
      const metaFile = resolve(aiVariantRoot, `src/${dir}/component.meta.ts`)
      const text = await readFile(metaFile, 'utf-8')
      await writeFile(metaFile, text.replaceAll('FitProbe', 'FitAiProbe'), 'utf-8')
    }
    await generatePackage({
      root: aiVariantRoot,
      kind: 'ai',
      packageName: '@fit-fixtures/ai-probe',
    })

    const aiMod = await importFresh(resolve(aiVariantRoot, 'src/resolver/index.ts'))
    const aiResolver = (aiMod.FitAiResolver as () => Resolver)()
    expect(aiResolver('FitAiProbeA')).toEqual({
      name: 'FitAiProbeA',
      from: '@fit-fixtures/ai-probe/probe-a',
    })
    expect(aiResolver('FitProbeA')).toBeUndefined()

    const uiMod = await importFresh(resolve(fixtureRoot, 'src/resolver/index.ts'))
    const uiResolver = (uiMod.FitUIResolver as () => Resolver)()
    expect(uiResolver('FitAiProbeA')).toBeUndefined()
  })

  it('/vite 入口基于白名单构造组件映射并导出插件工厂', () => {
    const viteEntry = readUtf8(resolve(fixtureRoot, 'src/vite/index.ts'))
    expect(viteEntry).toContain("import { createVaporAutoImport } from './plugin'")
    expect(viteEntry).toContain("import { whitelist } from '../generated/whitelist'")
    expect(viteEntry).toContain(packageName)
    expect(viteEntry).toContain('export default function')
    const plugin = readUtf8(resolve(fixtureRoot, 'src/vite/plugin.ts'))
    expect(plugin).toContain('createVaporAutoImport')
    expect(plugin).toContain("enforce: 'pre'")
  })

  it('ui 包拒绝非 Fit 前缀组件名（fail-fast 而非静默跳过）', async () => {
    const root = await makeVariant('bad-prefix')
    const metaFile = resolve(root, 'src/probe-a/component.meta.ts')
    const text = await readFile(metaFile, 'utf-8')
    await writeFile(metaFile, text.replaceAll('FitProbeA', 'ProbeA'), 'utf-8')
    await expect(
      generatePackage({ root, kind: 'ui', packageName: '@fit-fixtures/bad' }),
    ).rejects.toThrow(/Fit 前缀/)
  })

  it('ui 包拒绝 FitAi* 组件名（白名单隔离 fail-fast）', async () => {
    const root = await makeVariant('ai-in-ui')
    const metaFile = resolve(root, 'src/probe-a/component.meta.ts')
    const text = await readFile(metaFile, 'utf-8')
    await writeFile(metaFile, text.replaceAll('FitProbeA', 'FitAiProbeA'), 'utf-8')
    await expect(
      generatePackage({ root, kind: 'ui', packageName: '@fit-fixtures/bad' }),
    ).rejects.toThrow(/Fit 前缀/)
  })

  it('ai 包拒绝非 FitAi* 组件名', async () => {
    const root = await makeVariant('ui-in-ai')
    await expect(
      generatePackage({ root, kind: 'ai', packageName: '@fit-fixtures/bad' }),
    ).rejects.toThrow(/FitAi 前缀/)
  })

  it('跨组件导出名冲突 fail-fast', async () => {
    const root = await makeVariant('export-conflict')
    const metaFile = resolve(root, 'src/probe-b/component.meta.ts')
    const text = await readFile(metaFile, 'utf-8')
    await writeFile(
      metaFile,
      text.replace("exports: ['FitProbeB']", "exports: ['FitProbeB', 'FitProbeA']"),
      'utf-8',
    )
    await expect(
      generatePackage({ root, kind: 'ui', packageName: '@fit-fixtures/bad' }),
    ).rejects.toThrow(/导出名冲突/)
  })

  it('CLI：node internal/generators/bin/generate.mjs ui --root <夹具> 幂等', () => {
    const first = runCli('internal/generators/bin/generate.mjs', ['ui', '--root', fixtureRoot])
    expect(first.stderr).toBe('')
    expect(first.status).toBe(0)
    const before = readUtf8(resolve(fixtureRoot, 'src/index.ts'))
    const second = runCli('internal/generators/bin/generate.mjs', ['ui', '--root', fixtureRoot])
    expect(second.status).toBe(0)
    expect(readUtf8(resolve(fixtureRoot, 'src/index.ts'))).toBe(before)
  })
})
