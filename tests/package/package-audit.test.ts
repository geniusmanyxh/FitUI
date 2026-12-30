// R03 公开包声明与 exports 机器审计：对 @geniusmanyxh/fit-ui / @geniusmanyxh/fit-ai
// 的源码声明、exports 子路径、manifest 组件清单、pnpm pack tarball 内容做全量校验。
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ensurePacked } from '../treeshake/real-consumer'
import { readUtf8, v2Root } from './helpers'
import {
  EXPECTED_COMPONENT_COUNTS,
  PACKAGE_NAMES,
  PUBLIC_DEV_EXPORTS,
  PUBLIC_ENTRIES,
  PUBLIC_PUBLISH_EXPORTS,
  auditPackedPackage,
  auditSourcePackage,
  expectedSubpathCount,
  parseTarball,
  pickPublicEntries,
  stripComments,
  type ManifestJson,
  type PackageJson,
  type PackedAuditInput,
  type PackedAuditResult,
  type SourceAuditInput,
  type TarballEntry,
} from './package-audit'

const KINDS = ['ui', 'ai'] as const
type Kind = (typeof KINDS)[number]

interface SourceSnapshot {
  kind: Kind
  root: string
  pkg: PackageJson
  manifest: ManifestJson
}

interface Fixture extends SourceSnapshot {
  entries: TarballEntry[]
  files: Set<string>
  packedManifest: PackageJson
  tgzBytes: number
  sourceErrors: string[]
  packedErrors: string[]
  stats: PackedAuditResult['stats']
}

function readSource(kind: Kind): SourceSnapshot {
  const root = resolve(v2Root, 'packages', kind)
  return {
    kind,
    root,
    pkg: JSON.parse(readUtf8(resolve(root, 'package.json'))) as PackageJson,
    manifest: JSON.parse(readUtf8(resolve(root, 'src/generated/manifest.json'))) as ManifestJson,
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

let cachedFixtures: Record<Kind, Fixture> | undefined

function getFixtures(): Record<Kind, Fixture> {
  if (cachedFixtures) return cachedFixtures
  const { uiTgz, aiTgz } = ensurePacked()
  const tgzByKind: Record<Kind, string> = { ui: uiTgz, ai: aiTgz }
  const sources = { ui: readSource('ui'), ai: readSource('ai') } as const
  const uiVersion = sources.ui.pkg.version ?? ''
  const built = {} as Record<Kind, Fixture>
  for (const kind of KINDS) {
    const source = sources[kind]
    const tgz = tgzByKind[kind]
    const parsed = parseTarball(tgz)
    if (!parsed.manifest) throw new Error(`${kind} tarball 缺少 package/package.json`)
    const tgzBytes = statSync(tgz).size
    const sourceErrors = auditSourcePackage({
      kind,
      pkg: source.pkg,
      manifest: source.manifest,
      exists: (relativePath) => {
        try {
          return statSync(resolve(source.root, relativePath)).isFile()
        } catch {
          return false
        }
      },
    })
    const packedInput: PackedAuditInput = {
      kind,
      sourcePkg: source.pkg,
      manifest: source.manifest,
      packedManifest: parsed.manifest,
      entries: parsed.entries,
      tgzBytes,
      uiVersion,
    }
    const packed = auditPackedPackage(packedInput)
    built[kind] = {
      ...source,
      entries: parsed.entries,
      files: parsed.files,
      packedManifest: parsed.manifest,
      tgzBytes,
      sourceErrors,
      packedErrors: packed.errors,
      stats: packed.stats,
    }
  }
  cachedFixtures = built
  return cachedFixtures
}

function packedInputFor(kind: Kind): PackedAuditInput {
  const fixtures = getFixtures()
  const fixture = fixtures[kind]
  return {
    kind,
    sourcePkg: clone(fixture.pkg),
    manifest: clone(fixture.manifest),
    packedManifest: clone(fixture.packedManifest),
    entries: fixture.entries.map((entry) => ({ ...entry, content: Buffer.from(entry.content) })),
    tgzBytes: fixture.tgzBytes,
    uiVersion: fixtures.ui.pkg.version ?? '',
  }
}

function replaceEntry(input: PackedAuditInput, name: string, content: string | null): void {
  input.entries = input.entries.flatMap((entry) => {
    if (entry.name !== name) return [entry]
    if (content === null) return []
    const buffer = Buffer.from(content, 'utf-8')
    return [{ name, size: buffer.length, content: buffer }]
  })
}

function addEntry(input: PackedAuditInput, name: string, content: string): void {
  const buffer = Buffer.from(content, 'utf-8')
  input.entries.push({ name, size: buffer.length, content: buffer })
}

function sourceInput(kind: Kind = 'ui'): SourceAuditInput {
  const source = readSource(kind)
  return {
    kind,
    pkg: clone(source.pkg),
    manifest: clone(source.manifest),
    exists: (relativePath) => {
      try {
        return statSync(resolve(source.root, relativePath)).isFile()
      } catch {
        return false
      }
    },
  }
}

describe('公开包声明与 exports 机器审计（R03）', () => {
  it('package.json 声明字段完整，dependencies 仅公开包，运行时无 workspace:/@fit-internal 残留', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { pkg, manifest, sourceErrors } = fixtures[kind]
      expect(sourceErrors, `${kind} 源码声明审计`).toEqual([])
      expect(pkg.name, `${kind} name`).toBe(PACKAGE_NAMES[kind])
      expect(pkg.version, `${kind} version`).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
      expect(pkg.type, `${kind} type`).toBe('module')
      expect(pkg.license, `${kind} license`).toBe('MIT')
      expect(pkg.repository?.type, `${kind} repository.type`).toBe('git')
      expect(pkg.repository?.url, `${kind} repository.url`).toContain(
        'github.com/geniusmanyxh/FitUI',
      )
      expect(pkg.files, `${kind} files`).toEqual(['dist'])
      expect(pkg.sideEffects, `${kind} sideEffects`).toContain('**/*.css')
      expect(pkg.sideEffects, `${kind} sideEffects`).toContain('./dist/*/index.js')
      expect(pkg.sideEffects, `${kind} sideEffects`).toContain('./dist/full.js')
      expect(pkg.sideEffects, `${kind} sideEffects`).toContain('./dist/style.js')
      expect(pkg.sideEffects, `${kind} sideEffects`).toContain('./dist/theme.js')
      expect(pkg.publishConfig?.access, `${kind} publishConfig.access`).toBe('public')
      expect(pkg.peerDependencies?.vue, `${kind} peer vue`).toBeTruthy()
      expect(
        Object.keys(pkg.devDependencies ?? {}).length,
        `${kind} devDependencies`,
      ).toBeGreaterThan(0)
      expect(manifest.package, `${kind} manifest.package`).toBe(PACKAGE_NAMES[kind])
      expect(manifest.components, `${kind} manifest.components`).toHaveLength(
        EXPECTED_COMPONENT_COUNTS[kind],
      )
      for (const [name, range] of Object.entries(pkg.dependencies ?? {})) {
        expect(name.startsWith('@fit-internal/'), `${kind} dependency ${name}`).toBe(false)
        expect(range.startsWith('workspace:'), `${kind} dependency ${name}`).toBe(false)
      }
      for (const [name, range] of Object.entries(pkg.peerDependencies ?? {})) {
        expect(name.startsWith('@fit-internal/'), `${kind} peer ${name}`).toBe(false)
        if (range.startsWith('workspace:')) {
          expect(kind, `${kind} peer ${name} workspace 例外`).toBe('ai')
          expect(name, `${kind} peer workspace 例外`).toBe('@geniusmanyxh/fit-ui')
          expect(range, `${kind} peer workspace 例外`).toBe('workspace:^')
        }
      }
    }
  })

  it('./package.json 元数据导出正确且 tarball 内 package.json 可解析', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { pkg, files, packedManifest, sourceErrors, packedErrors } = fixtures[kind]
      expect(sourceErrors, `${kind} 源码审计`).toEqual([])
      expect(packedErrors, `${kind} tarball 审计`).toEqual([])
      expect(pkg.exports?.['./package.json'], `${kind} exports ./package.json`).toBe(
        './package.json',
      )
      expect(
        pkg.publishConfig?.exports?.['./package.json'],
        `${kind} publishConfig.exports ./package.json`,
      ).toBe('./package.json')
      expect(packedManifest.exports?.['./package.json'], `${kind} packed ./package.json`).toBe(
        './package.json',
      )
      expect(files.has('package/package.json'), `${kind} tarball package.json`).toBe(true)
      expect(packedManifest.name, `${kind} packed name`).toBe(PACKAGE_NAMES[kind])
    }
  })

  it('源码 exports 每个子路径目标真实存在，且组件子路径与 manifest 一一对应', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { pkg, manifest, root, sourceErrors } = fixtures[kind]
      const dev = pkg.exports ?? {}
      const pub = pkg.publishConfig?.exports ?? {}
      const expectedCount = expectedSubpathCount(kind)
      expect(Object.keys(dev), `${kind} exports 子路径数`).toHaveLength(expectedCount)
      expect(Object.keys(pub), `${kind} publishConfig.exports 子路径数`).toHaveLength(expectedCount)
      expect(Object.keys(dev).sort(), `${kind} dev/publish 子路径集合`).toEqual(
        Object.keys(pub).sort(),
      )
      for (const [subpath, target] of Object.entries(dev)) {
        expect(typeof target, `${kind} ${subpath} dev target 类型`).toBe('string')
        const relativePath = String(target).replace(/^\.\//, '')
        expect(existsSync(resolve(root, relativePath)), `${kind} ${subpath} -> ${target}`).toBe(
          true,
        )
      }
      for (const [subpath, target] of Object.entries(pub)) {
        expect(subpath in dev, `${kind} ${subpath} publish 对应 dev`).toBe(true)
        if (subpath === './package.json') {
          expect(target, `${kind} publish ./package.json`).toBe('./package.json')
        } else if (typeof target === 'string') {
          expect(target, `${kind} ${subpath} css 目标`).toMatch(/^\.\/dist\/.*\.css$/)
        } else {
          expect(target, `${kind} ${subpath} 条件导出`).toEqual({
            types: expect.stringMatching(/^\.\/dist\/.*\.d\.ts$/),
            import: expect.stringMatching(/^\.\/dist\/.*\.js$/),
          })
        }
      }
      expect(manifest.components, `${kind} 组件数`).toHaveLength(EXPECTED_COMPONENT_COUNTS[kind])
      for (const component of manifest.components) {
        expect(dev[`./${component.dir}`], `${kind} ./${component.dir}`).toBe(
          `./src/${component.dir}/index.ts`,
        )
        expect(dev[`./${component.dir}/style.css`], `${kind} ./${component.dir}/style.css`).toBe(
          `./src/${component.dir}/style/index.css`,
        )
        expect(pub[`./${component.dir}`], `${kind} publish ./${component.dir}`).toEqual({
          types: `./dist/${component.dir}/index.d.ts`,
          import: `./dist/${component.dir}/index.js`,
        })
        expect(
          pub[`./${component.dir}/style.css`],
          `${kind} publish ./${component.dir}/style.css`,
        ).toBe(`./dist/${component.dir}/style.css`)
      }
      expect(sourceErrors, `${kind} 源码审计`).toEqual([])
    }
  })

  it('publishConfig.exports 每个子路径（types/import/css）在 pnpm pack tarball 中真实存在', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { pkg, files, packedErrors, stats } = fixtures[kind]
      const pub = pkg.publishConfig?.exports ?? {}
      let targetCount = 0
      for (const [subpath, target] of Object.entries(pub)) {
        const targets = typeof target === 'string' ? [target] : [target.types, target.import]
        for (const value of targets) {
          expect(typeof value, `${kind} ${subpath} target 类型`).toBe('string')
          const entry = `package/${String(value).replace(/^\.\//, '')}`
          expect(files.has(entry), `${kind} ${subpath} -> ${entry}`).toBe(true)
          targetCount++
        }
      }
      const publicTargetCount =
        Object.values(PUBLIC_PUBLISH_EXPORTS).reduce<number>(
          (sum, value) => sum + (typeof value === 'string' ? 1 : 2),
          0,
        ) + 1
      expect(targetCount, `${kind} 导出目标总数`).toBe(
        EXPECTED_COMPONENT_COUNTS[kind] * 3 + publicTargetCount,
      )
      expect(stats.targetCount, `${kind} 统计目标数`).toBe(targetCount)
      expect(packedErrors, `${kind} tarball 审计`).toEqual([])
    }
  })

  it('tarball 洁净：仅 package.json/LICENSE + dist，无源码/测试/示例/node_modules/绝对路径 sourcemap', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { files, entries, manifest, packedErrors, stats } = fixtures[kind]
      expect(packedErrors, `${kind} tarball 审计`).toEqual([])
      const names = [...files]
      for (const name of names) {
        expect(
          name === 'package/package.json' ||
            name === 'package/LICENSE' ||
            name.startsWith('package/dist/'),
          `${kind} 非法 tarball 文件 ${name}`,
        ).toBe(true)
        expect(name.startsWith('package/src/'), `${kind} 源码泄漏 ${name}`).toBe(false)
        expect(name.endsWith('.vue'), `${kind} vue 泄漏 ${name}`).toBe(false)
        expect(
          /(^|\/)(?:__tests__|tests?|examples?)(\/|$)/.test(name),
          `${kind} 测试/示例泄漏 ${name}`,
        ).toBe(false)
        expect(name.includes('node_modules'), `${kind} node_modules 泄漏 ${name}`).toBe(false)
        expect(name.endsWith('.ts') && !name.endsWith('.d.ts'), `${kind} TS 源码泄漏 ${name}`).toBe(
          false,
        )
      }
      expect(files.has('package/dist/style.css'), `${kind} dist/style.css`).toBe(true)
      expect(files.has('package/dist/theme.css'), `${kind} dist/theme.css`).toBe(true)
      for (const component of manifest.components) {
        const style = `package/dist/${component.dir}/style.css`
        const entry = entries.find((item) => item.name === style)
        expect(entry, `${kind} ${style}`).toBeDefined()
        expect(entry?.size ?? 0, `${kind} ${style} 非空`).toBeGreaterThan(0)
      }
      expect(stats.componentStyleCount, `${kind} 组件样式数`).toBe(EXPECTED_COMPONENT_COUNTS[kind])
      expect(stats.entryCount, `${kind} 文件数`).toBe(names.length)
      expect(stats.distFileCount, `${kind} dist 文件数`).toBe(
        names.filter((name) => name.startsWith('package/dist/')).length,
      )
      expect(stats.tgzBytes, `${kind} tarball 大小`).toBeGreaterThan(0)
    }
  })

  it('dist 无实际 @fit-internal/ 引用与 workspace: 字符串；style.css 与 theme.css 齐全非空', () => {
    const fixtures = getFixtures()
    for (const kind of KINDS) {
      const { entries, packedErrors } = fixtures[kind]
      expect(packedErrors, `${kind} tarball 审计`).toEqual([])
      for (const entry of entries) {
        if (!entry.name.startsWith('package/dist/')) continue
        if (!/\.(?:js|css|d\.ts|json)$/.test(entry.name)) continue
        const text = entry.content.toString('utf-8')
        expect(text.includes('workspace:'), `${entry.name} workspace: 字符串`).toBe(false)
        const code = stripComments(text)
        expect(code.includes('@fit-internal/'), `${entry.name} 实际 @fit-internal/ 引用`).toBe(
          false,
        )
      }
      for (const name of ['package/dist/style.css', 'package/dist/theme.css']) {
        const entry = entries.find((item) => item.name === name)
        expect(entry, `${kind} ${name}`).toBeDefined()
        expect(
          entry?.content.toString('utf-8').length ?? 0,
          `${kind} ${name} 非空`,
        ).toBeGreaterThan(0)
      }
    }
  })

  it('tarball 清单应用 publishConfig.exports，依赖与 peer 解析为具体版本且无 workspace:/catalog: 残留', () => {
    const fixtures = getFixtures()
    const uiVersion = fixtures.ui.pkg.version
    for (const kind of KINDS) {
      const { pkg, packedManifest, stats } = fixtures[kind]
      expect(packedManifest.name, `${kind} packed name`).toBe(pkg.name)
      expect(packedManifest.version, `${kind} packed version`).toBe(pkg.version)
      expect(packedManifest.type, `${kind} packed type`).toBe('module')
      expect(packedManifest.license, `${kind} packed license`).toBe('MIT')
      expect(packedManifest.files, `${kind} packed files`).toEqual(['dist'])
      expect(packedManifest.publishConfig?.access, `${kind} packed publishConfig.access`).toBe(
        'public',
      )
      expect(packedManifest.exports, `${kind} packed exports`).toEqual(pkg.publishConfig?.exports)
      expect(JSON.stringify(packedManifest), `${kind} packed manifest workspace:`).not.toContain(
        'workspace:',
      )
      expect(JSON.stringify(packedManifest), `${kind} packed manifest catalog:`).not.toContain(
        'catalog:',
      )
      expect(stats.subpathCount, `${kind} 统计子路径数`).toBe(expectedSubpathCount(kind))
      for (const [name, range] of Object.entries(packedManifest.dependencies ?? {})) {
        expect(name.startsWith('@fit-internal/'), `${kind} packed dependency ${name}`).toBe(false)
        expect(range, `${kind} packed dependency ${name} 版本`).toMatch(/^\d+\.\d+\.\d+/)
      }
      expect(packedManifest.peerDependencies?.vue, `${kind} packed peer vue`).toMatch(/^\^3\.6\.0/)
      for (const [name, range] of Object.entries(packedManifest.peerDependencies ?? {})) {
        expect(name.startsWith('@fit-internal/'), `${kind} packed peer ${name}`).toBe(false)
        expect(range.startsWith('workspace:'), `${kind} packed peer ${name}`).toBe(false)
        expect(range.startsWith('catalog:'), `${kind} packed peer ${name}`).toBe(false)
      }
      for (const [name, range] of Object.entries(packedManifest.devDependencies ?? {})) {
        expect(
          range.startsWith('workspace:') || range.startsWith('catalog:'),
          `${kind} packed devDependency ${name}`,
        ).toBe(false)
      }
      if (kind === 'ai') {
        expect(packedManifest.dependencies?.['markdown-it'], 'ai packed markdown-it').toBeTruthy()
        expect(packedManifest.dependencies?.shiki, 'ai packed shiki').toBeTruthy()
        expect(
          packedManifest.peerDependencies?.['@geniusmanyxh/fit-ui'],
          'ai packed fit-ui peer',
        ).toBe(`^${uiVersion}`)
        expect(
          packedManifest.peerDependenciesMeta?.['@geniusmanyxh/fit-ui']?.optional,
          'ai packed fit-ui optional peer',
        ).toBe(true)
      } else {
        expect(
          packedManifest.peerDependencies?.['@geniusmanyxh/fit-ui'],
          'ui packed 无 fit-ui peer',
        ).toBeUndefined()
      }
    }
  })

  it('两个包公共入口（.、full、resolver、vite、style、theme）形状一致', () => {
    const fixtures = getFixtures()
    const uiDev = pickPublicEntries(fixtures.ui.pkg.exports)
    const aiDev = pickPublicEntries(fixtures.ai.pkg.exports)
    const uiPub = pickPublicEntries(fixtures.ui.pkg.publishConfig?.exports)
    const aiPub = pickPublicEntries(fixtures.ai.pkg.publishConfig?.exports)
    const uiPacked = pickPublicEntries(fixtures.ui.packedManifest.exports)
    const aiPacked = pickPublicEntries(fixtures.ai.packedManifest.exports)
    expect(uiDev, 'ui dev 公共入口').toEqual(PUBLIC_DEV_EXPORTS)
    expect(aiDev, 'ai dev 公共入口').toEqual(PUBLIC_DEV_EXPORTS)
    expect(uiPub, 'ui publish 公共入口').toEqual(PUBLIC_PUBLISH_EXPORTS)
    expect(aiPub, 'ai publish 公共入口').toEqual(PUBLIC_PUBLISH_EXPORTS)
    expect(uiPacked, 'ui packed 公共入口').toEqual(PUBLIC_PUBLISH_EXPORTS)
    expect(aiPacked, 'ai packed 公共入口').toEqual(PUBLIC_PUBLISH_EXPORTS)
    expect(uiDev, '两包 dev 公共入口一致').toEqual(aiDev)
    expect(uiPub, '两包 publish 公共入口一致').toEqual(aiPub)
    expect(uiPacked, '两包 packed 公共入口一致').toEqual(aiPacked)
    for (const entry of PUBLIC_ENTRIES) {
      expect(uiDev[entry], `ui dev ${entry}`).toBeDefined()
      expect(aiDev[entry], `ai dev ${entry}`).toBeDefined()
      expect(uiPub[entry], `ui publish ${entry}`).toBeDefined()
      expect(aiPub[entry], `ai publish ${entry}`).toBeDefined()
    }
  })

  it('审计统计：ui 41 组件 / 89 子路径 / 134 目标；ai 14 组件 / 35 子路径 / 53 目标', () => {
    const fixtures = getFixtures()
    expect(fixtures.ui.stats.subpathCount, 'ui 子路径').toBe(89)
    expect(fixtures.ui.stats.targetCount, 'ui 目标').toBe(134)
    expect(fixtures.ui.stats.componentStyleCount, 'ui 组件样式').toBe(41)
    expect(fixtures.ai.stats.subpathCount, 'ai 子路径').toBe(35)
    expect(fixtures.ai.stats.targetCount, 'ai 目标').toBe(53)
    expect(fixtures.ai.stats.componentStyleCount, 'ai 组件样式').toBe(14)
    expect(expectedSubpathCount('ui')).toBe(89)
    expect(expectedSubpathCount('ai')).toBe(35)
  })
})

describe('审计规则负向验证（变异用例）', () => {
  it('stripComments 仅移除注释并保留字符串字面量', () => {
    const source = [
      "const a = '@fit-internal/theme'",
      "const b = '// keep me'",
      '// @fit-internal/line-comment',
      '/* @fit-internal/block-comment */',
      "const c = 'workspace:*'",
      '',
    ].join('\n')
    const masked = stripComments(source)
    expect(masked).toContain("'@fit-internal/theme'")
    expect(masked).toContain("'// keep me'")
    expect(masked).toContain("'workspace:*'")
    expect(masked).not.toContain('@fit-internal/line-comment')
    expect(masked).not.toContain('@fit-internal/block-comment')
  })

  it('缺少组件子路径 / 多余子路径 / 组件清单不一致均被检出', () => {
    const missing = sourceInput('ui')
    if (missing.pkg.exports) delete missing.pkg.exports['./button']
    if (missing.pkg.publishConfig?.exports) delete missing.pkg.publishConfig.exports['./button']
    const missingErrors = auditSourcePackage(missing)
    expect(
      missingErrors.some((error) => error.includes('缺少子路径') && error.includes('./button')),
      missingErrors.join('\n'),
    ).toBe(true)
    expect(
      missingErrors.some(
        (error) => error.includes('publishConfig.exports') && error.includes('./button'),
      ),
      missingErrors.join('\n'),
    ).toBe(true)

    const extra = sourceInput('ai')
    if (extra.pkg.exports) extra.pkg.exports['./ghost'] = './src/ghost/index.ts'
    if (extra.pkg.publishConfig?.exports) {
      extra.pkg.publishConfig.exports['./ghost'] = {
        types: './dist/ghost/index.d.ts',
        import: './dist/ghost/index.js',
      }
    }
    const extraErrors = auditSourcePackage(extra)
    expect(
      extraErrors.some((error) => error.includes('多余子路径') && error.includes('./ghost')),
      extraErrors.join('\n'),
    ).toBe(true)

    const manifestMismatch = sourceInput('ui')
    manifestMismatch.manifest.components.push({
      name: 'FitGhost',
      dir: 'ghost',
      exports: ['FitGhost'],
    })
    const manifestErrors = auditSourcePackage(manifestMismatch)
    expect(
      manifestErrors.some((error) => error.includes('缺少子路径') && error.includes('./ghost')),
      manifestErrors.join('\n'),
    ).toBe(true)
    expect(
      manifestErrors.some((error) => error.includes('组件数')),
      manifestErrors.join('\n'),
    ).toBe(true)
  })

  it('sideEffects、依赖协议、./package.json 元数据与公共入口形状错误均被检出', () => {
    const side = sourceInput('ui')
    if (side.pkg.sideEffects) {
      side.pkg.sideEffects = side.pkg.sideEffects.filter((item) => item !== './dist/*/index.js')
    }
    expect(auditSourcePackage(side).some((error) => error.includes('sideEffects'))).toBe(true)

    const dep = sourceInput('ai')
    dep.pkg.dependencies = { '@fit-internal/theme': 'workspace:*' }
    const depErrors = auditSourcePackage(dep)
    expect(
      depErrors.some(
        (error) => error.includes('dependencies') && error.includes('@fit-internal/theme'),
      ),
      depErrors.join('\n'),
    ).toBe(true)
    expect(
      depErrors.some((error) => error.includes('workspace:')),
      depErrors.join('\n'),
    ).toBe(true)

    const peer = sourceInput('ui')
    if (peer.pkg.peerDependencies) {
      peer.pkg.peerDependencies['@fit-internal/theme'] = '^1.0.0'
    }
    expect(
      auditSourcePackage(peer).some(
        (error) => error.includes('peerDependencies') && error.includes('@fit-internal/theme'),
      ),
    ).toBe(true)

    const meta = sourceInput('ui')
    if (meta.pkg.exports) meta.pkg.exports['./package.json'] = './src/package.json'
    if (meta.pkg.publishConfig?.exports) {
      meta.pkg.publishConfig.exports['./package.json'] = './src/package.json'
    }
    const metaErrors = auditSourcePackage(meta)
    expect(
      metaErrors.some((error) => error.includes('./package.json')),
      metaErrors.join('\n'),
    ).toBe(true)

    const shape = sourceInput('ui')
    if (shape.pkg.publishConfig?.exports) {
      shape.pkg.publishConfig.exports['./style'] = {
        types: './dist/style.d.ts',
        import: './dist/style.js',
      }
    }
    const shapeErrors = auditSourcePackage(shape)
    expect(
      shapeErrors.some((error) => error.includes('./style')),
      shapeErrors.join('\n'),
    ).toBe(true)

    const srcLeak = sourceInput('ai')
    const bubble = srcLeak.pkg.publishConfig?.exports?.['./bubble']
    if (bubble && typeof bubble === 'object') {
      ;(bubble as { import?: string }).import = './src/bubble/index.ts'
    }
    const srcLeakErrors = auditSourcePackage(srcLeak)
    expect(
      srcLeakErrors.some(
        (error) => error.includes('publishConfig.exports') && error.includes('./src/'),
      ),
      srcLeakErrors.join('\n'),
    ).toBe(true)
  })

  it('tarball 缺失导出目标 / 源码泄漏 / 绝对路径 sourcemap / node_modules / theme.css 缺失均被检出', () => {
    const missingTarget = packedInputFor('ui')
    replaceEntry(missingTarget, 'package/dist/button/index.d.ts', null)
    const missingErrors = auditPackedPackage(missingTarget).errors
    expect(
      missingErrors.some(
        (error) => error.includes('不在 tarball') && error.includes('./dist/button/index.d.ts'),
      ),
      missingErrors.join('\n'),
    ).toBe(true)

    const sourceLeak = packedInputFor('ai')
    addEntry(sourceLeak, 'package/src/bubble/index.ts', 'export const x = 1\n')
    const sourceErrors = auditPackedPackage(sourceLeak).errors
    expect(
      sourceErrors.some((error) => error.includes('非 dist') || error.includes('源码')),
      sourceErrors.join('\n'),
    ).toBe(true)

    const map = packedInputFor('ui')
    addEntry(
      map,
      'package/dist/button/index.js.map',
      JSON.stringify({
        version: 3,
        sources: ['F:/CodeSpace/FitUI/packages/ui/src/button/index.ts'],
        mappings: '',
      }),
    )
    const mapErrors = auditPackedPackage(map).errors
    expect(
      mapErrors.some((error) => error.includes('sourcemap') || error.includes('绝对路径')),
      mapErrors.join('\n'),
    ).toBe(true)

    const nodeModules = packedInputFor('ai')
    addEntry(nodeModules, 'package/node_modules/x/index.js', 'export default 1\n')
    expect(
      auditPackedPackage(nodeModules).errors.some((error) => error.includes('node_modules')),
    ).toBe(true)

    const missingTheme = packedInputFor('ui')
    replaceEntry(missingTheme, 'package/dist/theme.css', null)
    expect(
      auditPackedPackage(missingTheme).errors.some((error) => error.includes('theme.css')),
    ).toBe(true)
  })

  it('dist 实际 @fit-internal/ 引用、workspace: 字符串与 tarball 清单残留均被检出', () => {
    const fixtures = getFixtures()
    const baseIndexJs =
      fixtures.ai.entries
        .find((entry) => entry.name === 'package/dist/index.js')
        ?.content.toString('utf-8') ?? ''
    const baseStyleCss =
      fixtures.ui.entries
        .find((entry) => entry.name === 'package/dist/style.css')
        ?.content.toString('utf-8') ?? ''

    const privateRef = packedInputFor('ai')
    replaceEntry(
      privateRef,
      'package/dist/index.js',
      `import '@fit-internal/theme'\n${baseIndexJs}`,
    )
    expect(
      auditPackedPackage(privateRef).errors.some((error) =>
        error.includes('实际 @fit-internal/ 引用'),
      ),
    ).toBe(true)

    const commentOnly = packedInputFor('ai')
    replaceEntry(
      commentOnly,
      'package/dist/index.js',
      `// @fit-internal/theme 仅注释\n${baseIndexJs}`,
    )
    const commentResult = auditPackedPackage(commentOnly)
    expect(
      commentResult.errors.some((error) => error.includes('@fit-internal/')),
      commentResult.errors.join('\n'),
    ).toBe(false)
    expect(commentResult.stats.rawInternalMentions).toBeGreaterThan(0)

    const workspace = packedInputFor('ui')
    replaceEntry(workspace, 'package/dist/style.css', `/* workspace:* */\n${baseStyleCss}`)
    expect(auditPackedPackage(workspace).errors.some((error) => error.includes('workspace:'))).toBe(
      true,
    )

    const manifestResidue = packedInputFor('ai')
    if (manifestResidue.packedManifest.peerDependencies) {
      manifestResidue.packedManifest.peerDependencies['@geniusmanyxh/fit-ui'] = 'workspace:^'
    }
    const residueErrors = auditPackedPackage(manifestResidue).errors
    expect(
      residueErrors.some((error) => error.includes('workspace:')),
      residueErrors.join('\n'),
    ).toBe(true)
    expect(
      residueErrors.some((error) => error.includes('peerDependencies')),
      residueErrors.join('\n'),
    ).toBe(true)

    const packedSrc = packedInputFor('ui')
    const packedButton = packedSrc.packedManifest.exports?.['./button']
    if (packedButton && typeof packedButton === 'object') {
      ;(packedButton as { import?: string }).import = './src/button/index.ts'
    }
    const packedSrcErrors = auditPackedPackage(packedSrc).errors
    expect(
      packedSrcErrors.some(
        (error) => error.includes('./src/') || error.includes('publishConfig.exports'),
      ),
      packedSrcErrors.join('\n'),
    ).toBe(true)

    const wrongFiles = packedInputFor('ui')
    wrongFiles.packedManifest.files = ['dist', 'src']
    expect(auditPackedPackage(wrongFiles).errors.some((error) => error.includes('files'))).toBe(
      true,
    )

    const devResidue = packedInputFor('ui')
    if (devResidue.packedManifest.devDependencies) {
      devResidue.packedManifest.devDependencies.vue = 'workspace:*'
    }
    expect(
      auditPackedPackage(devResidue).errors.some((error) => error.includes('workspace:')),
    ).toBe(true)
  })
})
