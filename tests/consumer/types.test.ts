// U05 真实发布包公开声明与正负类型验收：
// 复用 U01 三场景独立消费夹具（Core 单独 / AI 单独 / 两包共同），补充隔离性、
// 私有模块不可解析、发布声明无内部说明符、全部公开入口与正负类型断言。
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readPackedManifest, runInConsumer } from '../package/consumer'
import {
  ensureDeclarationConsumer,
  runConsumerVueTsc,
  writeDeclarationSources,
  type DeclarationScenario,
} from '../package/declaration-consumer'
import { isInside } from '../package/consumer-fixture'
import { v2Root } from '../package/helpers'

function walk(dir: string, ext: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full, ext))
    else if (entry.endsWith(ext)) files.push(full)
  }
  return files
}

function assertIsolatedConsumer(dir: string): void {
  expect(isInside(v2Root, dir), `消费项目必须脱离仓库目录：${dir}`).toBe(false)
  const tsconfig = JSON.parse(readFileSync(resolve(dir, 'tsconfig.json'), 'utf-8')) as {
    extends?: string
    compilerOptions?: Record<string, unknown>
  }
  expect(tsconfig.extends).toBeUndefined()
  expect(tsconfig.compilerOptions?.strict).toBe(true)
  expect(tsconfig.compilerOptions?.skipLibCheck).toBe(false)
  expect(tsconfig.compilerOptions?.noUncheckedIndexedAccess).toBe(true)
  expect(tsconfig.compilerOptions?.paths).toBeUndefined()

  const pkg = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf-8')) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const versions = [
    ...Object.values(pkg.dependencies ?? {}),
    ...Object.values(pkg.devDependencies ?? {}),
  ]
  for (const version of versions) {
    expect(version, `禁止工作区/链接协议：${version}`).not.toMatch(/^(workspace|link|portal):/)
    expect(version, `禁止浮动版本：${version}`).not.toMatch(/^[\^~]|latest/)
  }
  expect(existsSync(resolve(dir, 'node_modules/@fit-internal'))).toBe(false)
  for (const pkgName of ['fit-ui', 'fit-ai']) {
    const installed = resolve(dir, 'node_modules/@geniusmanyxh', pkgName)
    if (!existsSync(installed)) continue
    const real = realpathSync(installed)
    const rel = relative(dir, real)
    expect(
      rel.startsWith('..') || isAbsolute(rel),
      `${pkgName} 必须来自消费项目自身 node_modules：${real}`,
    ).toBe(false)
  }
}

function verifyScenario(scenario: DeclarationScenario): void {
  const consumer = ensureDeclarationConsumer(scenario)
  writeDeclarationSources(consumer)
  assertIsolatedConsumer(consumer.dir)

  const hasUi = scenario === 'core' || scenario === 'both'
  const hasAi = scenario === 'ai' || scenario === 'both'
  if (scenario === 'ai') {
    expect(existsSync(resolve(consumer.dir, 'node_modules/@geniusmanyxh/fit-ui'))).toBe(false)
  }

  // 私有内部包与未公开源码子路径在消费侧不可解析（真实 Node 子进程，避免 vitest 模块解析器介入）
  const probeFile = resolve(consumer.dir, 'probe-private.mjs')
  writeFileSync(
    probeFile,
    [
      "import { createRequire } from 'node:module'",
      'const require = createRequire(import.meta.url)',
      "for (const specifier of ['@fit-internal/theme', '@fit-internal/composables']) {",
      '  let resolved = null',
      '  try {',
      '    resolved = require.resolve(specifier)',
      '  } catch {}',
      '  if (resolved) {',
      '    console.error(`私有模块不应可解析: ${specifier} -> ${resolved}`)',
      '    process.exit(1)',
      '  }',
      '}',
      'try {',
      "  await import('@fit-internal/theme')",
      "  console.error('私有模块不应可动态导入: @fit-internal/theme')",
      '  process.exit(1)',
      '} catch {}',
      "console.log('private-modules-unresolvable')",
      '',
    ].join('\n'),
    'utf-8',
  )
  const probeResult = runInConsumer(consumer.dir, ['probe-private.mjs'])
  expect(probeResult.status, probeResult.output).toBe(0)
  expect(probeResult.output).toContain('private-modules-unresolvable')
  if (hasUi) {
    const coreSource = readFileSync(resolve(consumer.dir, 'src/regression-core.ts'), 'utf-8')
    expect(coreSource).toContain("import('@fit-internal/theme')")
    expect(coreSource).toContain("import('@fit-internal/composables')")
    expect(coreSource).toContain("import('@geniusmanyxh/fit-ui/src/theme')")
  }

  // 安装包版本与 tarball 清单一致；全部公开入口类型导入齐全
  for (const [pkgName, tgz, prefix] of [
    ['fit-ui', consumer.uiTgz, 'ui'],
    ['fit-ai', consumer.aiTgz, 'ai'],
  ] as const) {
    if (!tgz) continue
    const manifest = readPackedManifest(tgz)
    const installed = JSON.parse(
      readFileSync(
        resolve(consumer.dir, 'node_modules/@geniusmanyxh', pkgName, 'package.json'),
        'utf-8',
      ),
    ) as { version: string }
    expect(installed.version).toBe(manifest.version)
    const exports = manifest.exports as Record<string, unknown>
    const typedEntries = Object.entries(exports).filter(
      ([, value]) => typeof value === 'object' && value !== null && 'types' in value,
    )
    const entriesText = readFileSync(resolve(consumer.dir, 'src/entries.ts'), 'utf-8')
    const importedEntries = entriesText
      .split('\n')
      .filter((line) => line.startsWith(`import type * as _entry_${prefix}_`))
    expect(importedEntries.length, `${pkgName} 全部公开入口类型导入`).toBe(typedEntries.length)
  }

  // 发布声明无私有模块说明符；Core 包内自包含公共类型模块存在
  const dtsFiles = walk(resolve(consumer.dir, 'node_modules/@geniusmanyxh'), '.d.ts')
  expect(dtsFiles.length).toBeGreaterThan(0)
  for (const file of dtsFiles) {
    const text = readFileSync(file, 'utf-8')
    expect(text, file).not.toMatch(/(?:from\s+|import\()\s*['"]@fit-internal\//)
  }
  if (hasUi) {
    const typesDts = resolve(consumer.dir, 'node_modules/@geniusmanyxh/fit-ui/dist/types.d.ts')
    expect(existsSync(typesDts)).toBe(true)
    const typesText = readFileSync(typesDts, 'utf-8')
    for (const name of [
      'FitSize',
      'FitColor',
      'FitVariant',
      'FitThemeMode',
      'FitResolvedTheme',
      'FitTeleportProps',
    ]) {
      expect(typesText, `公共类型 ${name}`).toContain(name)
    }
  }
  if (hasAi) {
    expect(
      existsSync(resolve(consumer.dir, 'node_modules/@geniusmanyxh/fit-ai/dist/index.d.ts')),
    ).toBe(true)
  }

  const result = runConsumerVueTsc(consumer.dir)
  expect(result.output).not.toContain('TS2307')
  expect(result.status, result.output).toBe(0)
}

describe('真实发布包公开声明与正负类型（strict + skipLibCheck:false）', () => {
  it('Core 单独安装：隔离消费、私有模块不可解析、全部入口与正负类型通过', () => {
    verifyScenario('core')
  }, 480_000)

  it('AI 单独安装：不依赖 Core、隔离消费、全部入口与正负类型通过', () => {
    verifyScenario('ai')
  }, 480_000)

  it('两包共同安装：隔离消费、全部入口与正负类型通过', () => {
    verifyScenario('both')
  }, 480_000)
})
