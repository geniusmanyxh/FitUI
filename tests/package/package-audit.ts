// R03 公开包声明与 exports 审计核心（纯函数 + tarball 解析），供 package-audit.test.ts 与变异用例复用。
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export type PackageKind = 'ui' | 'ai'

export interface PackageJson {
  name?: string
  version?: string
  type?: string
  license?: string
  repository?: Record<string, unknown>
  files?: string[]
  sideEffects?: string[]
  exports?: Record<string, unknown>
  publishConfig?: Record<string, unknown> & {
    access?: string
    exports?: Record<string, unknown>
  }
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, Record<string, unknown>>
  devDependencies?: Record<string, string>
  [key: string]: unknown
}

export interface ManifestComponent {
  name: string
  dir: string
  exports?: string[]
  [key: string]: unknown
}

export interface ManifestJson {
  package?: string
  kind?: string
  components: ManifestComponent[]
}

export interface TarballEntry {
  name: string
  size: number
  content: Buffer
}

export interface ParsedTarball {
  entries: TarballEntry[]
  files: Set<string>
  manifest: PackageJson | null
}

export interface SourceAuditInput {
  kind: PackageKind
  pkg: PackageJson
  manifest: ManifestJson
  exists: (relativePath: string) => boolean
}

export interface PackedAuditInput {
  kind: PackageKind
  sourcePkg: PackageJson
  manifest: ManifestJson
  packedManifest: PackageJson
  entries: TarballEntry[]
  tgzBytes: number
  uiVersion: string
}

export interface TarballStats {
  tgzBytes: number
  entryCount: number
  uncompressedBytes: number
  distFileCount: number
  distBytes: number
  subpathCount: number
  targetCount: number
  componentStyleCount: number
  rawInternalMentions: number
  internalMentionFiles: string[]
}

export interface PackedAuditResult {
  errors: string[]
  stats: TarballStats
}

export const PACKAGE_NAMES: Record<PackageKind, string> = {
  ui: '@geniusmanyxh/fit-ui',
  ai: '@geniusmanyxh/fit-ai',
}

export const EXPECTED_COMPONENT_COUNTS: Record<PackageKind, number> = {
  ui: 41,
  ai: 14,
}

export const PUBLIC_ENTRIES = ['.', './full', './resolver', './vite', './style', './theme'] as const

export const PUBLIC_DEV_EXPORTS: Record<string, string> = {
  '.': './src/index.ts',
  './full': './src/full.ts',
  './resolver': './src/resolver/index.ts',
  './vite': './src/vite/index.ts',
  './style': './src/style.ts',
  './theme': './src/theme.ts',
}

export const PUBLIC_PUBLISH_EXPORTS: Record<string, unknown> = {
  '.': { types: './dist/index.d.ts', import: './dist/index.js' },
  './full': { types: './dist/full.d.ts', import: './dist/full.js' },
  './resolver': { types: './dist/resolver/index.d.ts', import: './dist/resolver.js' },
  './vite': { types: './dist/vite/index.d.ts', import: './dist/vite.js' },
  './style': './dist/style.css',
  './theme': './dist/theme.css',
}

export const EXPECTED_SIDE_EFFECTS = [
  '**/*.css',
  './src/*/index.ts',
  './src/full.ts',
  './src/style.ts',
  './src/theme.ts',
  './dist/*/index.js',
  './dist/full.js',
  './dist/style.js',
  './dist/theme.js',
] as const

export function expectedSubpathCount(kind: PackageKind): number {
  return EXPECTED_COMPONENT_COUNTS[kind] * 2 + PUBLIC_ENTRIES.length + 1
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`
  if (isRecord(value)) {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'undefined'
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}

/** 移除 JS/TS/CSS 注释（保留字符串字面量与换行），用于区分注释提及与真实模块引用。 */
export function stripComments(source: string): string {
  const out: string[] = []
  let index = 0
  let quote: string | null = null
  while (index < source.length) {
    const ch = source[index]
    const next = source[index + 1]
    if (quote) {
      out.push(ch ?? '')
      if (ch === '\\' && index + 1 < source.length) {
        out.push(next ?? '')
        index += 2
        continue
      }
      if (ch === quote) quote = null
      index++
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      out.push(ch)
      index++
      continue
    }
    if (ch === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        out.push(' ')
        index++
      }
      continue
    }
    if (ch === '/' && next === '*') {
      out.push(' ', ' ')
      index += 2
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        out.push(source[index] === '\n' ? '\n' : ' ')
        index++
      }
      if (index < source.length) {
        out.push(' ', ' ')
        index += 2
      }
      continue
    }
    out.push(ch ?? '')
    index++
  }
  return out.join('')
}

function isAbsolutePath(value: string): boolean {
  return /^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(value)
}

export function parseTarball(tgzPath: string): ParsedTarball {
  const tar = gunzipSync(readFileSync(tgzPath))
  const entries: TarballEntry[] = []
  const files = new Set<string>()
  let manifest: PackageJson | null = null
  let offset = 0
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512)
    const rawName = header.subarray(0, 100).toString('utf-8').replace(/\0.*$/, '')
    if (!rawName) break
    const prefix = header.subarray(345, 500).toString('utf-8').replace(/\0.*$/, '')
    const name = prefix ? `${prefix}/${rawName}` : rawName
    const size = Number.parseInt(
      header.subarray(124, 136).toString('utf-8').replace(/\0.*$/, '').trim() || '0',
      8,
    )
    const typeFlag = header[156] === 0 ? '0' : String.fromCharCode(header[156] ?? 48)
    const content = tar.subarray(offset + 512, offset + 512 + size)
    offset += 512 + Math.ceil(size / 512) * 512
    if (typeFlag !== '0') continue
    entries.push({ name, size, content })
    files.add(name)
    if (name === 'package/package.json') {
      manifest = JSON.parse(content.toString('utf-8')) as PackageJson
    }
  }
  return { entries, files, manifest }
}

export function pickPublicEntries(
  map: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const entry of PUBLIC_ENTRIES) {
    result[entry] = map?.[entry]
  }
  return result
}

export function auditSourcePackage(input: SourceAuditInput): string[] {
  const { kind, pkg, manifest, exists } = input
  const errors: string[] = []
  const fail = (message: string): void => {
    errors.push(`[${kind}] ${message}`)
  }
  const expectedName = PACKAGE_NAMES[kind]

  if (pkg.name !== expectedName) {
    fail(`name 应为 ${expectedName}，实际 ${JSON.stringify(pkg.name)}`)
  }
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version)) {
    fail(`version 必须为合法 semver，实际 ${JSON.stringify(pkg.version)}`)
  }
  if (pkg.type !== 'module') fail(`type 必须为 module，实际 ${JSON.stringify(pkg.type)}`)
  if (pkg.license !== 'MIT') fail(`license 必须为 MIT，实际 ${JSON.stringify(pkg.license)}`)
  if (
    !isRecord(pkg.repository) ||
    pkg.repository.type !== 'git' ||
    typeof pkg.repository.url !== 'string' ||
    !pkg.repository.url.includes('github.com/geniusmanyxh/FitUI')
  ) {
    fail('repository 必须声明 git 仓库 github.com/geniusmanyxh/FitUI')
  }
  if (!Array.isArray(pkg.files) || pkg.files.length !== 1 || pkg.files[0] !== 'dist') {
    fail(`files 必须仅包含 dist，实际 ${JSON.stringify(pkg.files)}`)
  }
  if (!Array.isArray(pkg.sideEffects)) {
    fail('缺少 sideEffects 数组')
  } else {
    const actual = [...pkg.sideEffects].sort()
    const expected = [...EXPECTED_SIDE_EFFECTS].sort()
    if (stableStringify(actual) !== stableStringify(expected)) {
      fail(`sideEffects 与期望不一致: ${JSON.stringify(pkg.sideEffects)}`)
    }
  }
  if (!isRecord(pkg.publishConfig)) {
    fail('缺少 publishConfig 对象')
  } else if (pkg.publishConfig.access !== 'public') {
    fail(`publishConfig.access 必须为 public，实际 ${JSON.stringify(pkg.publishConfig.access)}`)
  }

  const dependencies = isRecord(pkg.dependencies) ? pkg.dependencies : {}
  for (const [name, range] of Object.entries(dependencies)) {
    if (typeof range !== 'string') {
      fail(`dependencies['${name}'] 版本必须为字符串`)
      continue
    }
    if (
      name.startsWith('@fit-internal/') ||
      name.startsWith('@fit-apps/') ||
      name.startsWith('@fit-fixtures/')
    ) {
      fail(`dependencies 含私有包: ${name}`)
    }
    if (range.startsWith('workspace:') || range.startsWith('link:') || range.startsWith('file:')) {
      fail(`dependencies['${name}'] 含工作区/本地协议: ${range}`)
    }
    if (!/^(?:catalog:|[\^~]?\d)/.test(range)) {
      fail(`dependencies['${name}'] 版本声明非法: ${range}`)
    }
  }

  const peers = isRecord(pkg.peerDependencies) ? pkg.peerDependencies : {}
  if (Object.keys(peers).length === 0) fail('peerDependencies 不能为空')
  if (!('vue' in peers)) fail('peerDependencies 缺少 vue')
  for (const [name, range] of Object.entries(peers)) {
    if (typeof range !== 'string') {
      fail(`peerDependencies['${name}'] 版本必须为字符串`)
      continue
    }
    if (name.startsWith('@fit-internal/')) fail(`peerDependencies 含私有包: ${name}`)
    if (range.startsWith('workspace:')) {
      const allowed = kind === 'ai' && name === '@geniusmanyxh/fit-ui' && range === 'workspace:^'
      if (!allowed) fail(`peerDependencies['${name}'] 含不允许的 workspace 协议: ${range}`)
    } else if (
      range.startsWith('link:') ||
      range.startsWith('file:') ||
      range.startsWith('catalog:')
    ) {
      fail(`peerDependencies['${name}'] 版本声明非法: ${range}`)
    }
  }
  if (kind === 'ui' && '@geniusmanyxh/fit-ui' in peers) {
    fail('ui peerDependencies 不应声明 @geniusmanyxh/fit-ui')
  }
  if (kind === 'ai') {
    if (!('@geniusmanyxh/fit-ui' in peers)) {
      fail('ai peerDependencies 缺少 @geniusmanyxh/fit-ui')
    }
    const meta = isRecord(pkg.peerDependenciesMeta)
      ? pkg.peerDependenciesMeta['@geniusmanyxh/fit-ui']
      : undefined
    if (!isRecord(meta) || meta.optional !== true) {
      fail('ai peerDependenciesMeta 必须将 @geniusmanyxh/fit-ui 标记为 optional')
    }
  }

  const devDeps = isRecord(pkg.devDependencies) ? pkg.devDependencies : {}
  if (Object.keys(devDeps).length === 0) fail('devDependencies 不能为空')
  for (const [name, range] of Object.entries(devDeps)) {
    if (typeof range !== 'string') {
      fail(`devDependencies['${name}'] 版本必须为字符串`)
      continue
    }
    if (name.startsWith('@fit-internal/')) {
      if (range !== 'workspace:*') {
        fail(`devDependencies['${name}'] 必须使用 workspace:*，实际 ${range}`)
      }
    } else if (!/^(?:catalog:|[\^~]?\d)/.test(range)) {
      fail(`devDependencies['${name}'] 版本声明非法: ${range}`)
    }
  }
  for (const required of ['vue', 'vite', 'typescript']) {
    if (!(required in devDeps)) fail(`devDependencies 缺少 ${required}`)
  }

  if (manifest.package !== expectedName) {
    fail(`manifest.package 应为 ${expectedName}，实际 ${JSON.stringify(manifest.package)}`)
  }
  if (manifest.kind !== kind) {
    fail(`manifest.kind 应为 ${kind}，实际 ${JSON.stringify(manifest.kind)}`)
  }
  const components = Array.isArray(manifest.components) ? manifest.components : []
  if (components.length !== EXPECTED_COMPONENT_COUNTS[kind]) {
    fail(`manifest 组件数应为 ${EXPECTED_COMPONENT_COUNTS[kind]}，实际 ${components.length}`)
  }
  const dirs: string[] = []
  for (const component of components) {
    if (!isRecord(component)) {
      fail('manifest 组件条目必须为对象')
      continue
    }
    const dir = typeof component.dir === 'string' ? component.dir : ''
    const name = typeof component.name === 'string' ? component.name : ''
    if (!dir || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dir)) {
      fail(`manifest 组件 dir 非法: ${JSON.stringify(dir)}`)
    }
    if (kind === 'ui' && !(name.startsWith('Fit') && !name.startsWith('FitAi'))) {
      fail(`ui 组件名必须以 Fit 开头且不得为 FitAi*: ${name}`)
    }
    if (kind === 'ai' && !name.startsWith('FitAi')) {
      fail(`ai 组件名必须以 FitAi 开头: ${name}`)
    }
    if (!Array.isArray(component.exports) || component.exports.length === 0) {
      fail(`manifest 组件 ${dir || '(unknown)'} 缺少 exports`)
    }
    dirs.push(dir)
  }
  if (new Set(dirs).size !== dirs.length) fail('manifest 组件 dir 存在重复')

  const expectedDev: Record<string, string> = { ...PUBLIC_DEV_EXPORTS }
  const expectedPub: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(PUBLIC_PUBLISH_EXPORTS)) {
    expectedPub[key] = isRecord(value) ? { ...value } : value
  }
  for (const dir of dirs) {
    if (!dir) continue
    expectedDev[`./${dir}`] = `./src/${dir}/index.ts`
    expectedDev[`./${dir}/style.css`] = `./src/${dir}/style/index.css`
    expectedPub[`./${dir}`] = {
      types: `./dist/${dir}/index.d.ts`,
      import: `./dist/${dir}/index.js`,
    }
    expectedPub[`./${dir}/style.css`] = `./dist/${dir}/style.css`
  }
  expectedDev['./package.json'] = './package.json'
  expectedPub['./package.json'] = './package.json'

  const dev = isRecord(pkg.exports) ? pkg.exports : null
  const pub = isRecord(pkg.publishConfig?.exports) ? pkg.publishConfig.exports : null
  if (!dev) fail('缺少 exports 对象')
  if (!pub) fail('缺少 publishConfig.exports 对象')

  const compareSubpaths = (
    label: string,
    actual: Record<string, unknown>,
    expected: Record<string, unknown>,
  ): void => {
    const actualKeys = Object.keys(actual)
    const expectedKeys = Object.keys(expected)
    const missing = expectedKeys.filter((key) => !(key in actual))
    const extra = actualKeys.filter((key) => !(key in expected))
    if (missing.length > 0) fail(`${label} 缺少子路径: ${missing.join(', ')}`)
    if (extra.length > 0) fail(`${label} 存在多余子路径: ${extra.join(', ')}`)
    if (actualKeys.length !== expectedKeys.length) {
      fail(`${label} 子路径数应为 ${expectedKeys.length}，实际 ${actualKeys.length}`)
    }
  }
  if (dev) compareSubpaths('exports', dev, expectedDev)
  if (pub) compareSubpaths('publishConfig.exports', pub, expectedPub)

  if (dev) {
    if (JSON.stringify(dev).includes('./dist/')) fail('exports 不应指向 dist 产物')
    for (const [subpath, expectedTarget] of Object.entries(expectedDev)) {
      const actual = dev[subpath]
      if (actual === undefined) continue
      if (typeof actual !== 'string') {
        fail(`exports['${subpath}'] 必须为字符串目标`)
        continue
      }
      if (actual !== expectedTarget) {
        fail(`exports['${subpath}'] 应为 ${expectedTarget}，实际 ${actual}`)
      }
      if (!actual.startsWith('./')) fail(`exports['${subpath}'] 含非相对路径: ${actual}`)
      if (actual.includes('@fit-internal/')) fail(`exports['${subpath}'] 含私有包: ${actual}`)
      if (!exists(actual.slice(2))) fail(`exports['${subpath}'] 目标不存在: ${actual}`)
    }
  }

  if (pub) {
    if (JSON.stringify(pub).includes('./src/')) fail('publishConfig.exports 指向源码 ./src/')
    if (JSON.stringify(pub).includes('@fit-internal/')) {
      fail('publishConfig.exports 含私有包引用')
    }
    for (const [subpath, expectedTarget] of Object.entries(expectedPub)) {
      const actual = pub[subpath]
      if (actual === undefined) continue
      if (typeof expectedTarget === 'string') {
        if (actual !== expectedTarget) {
          fail(
            `publishConfig.exports['${subpath}'] 应为 ${expectedTarget}，实际 ${JSON.stringify(actual)}`,
          )
        }
        if (
          typeof actual === 'string' &&
          subpath !== './package.json' &&
          !actual.startsWith('./dist/')
        ) {
          fail(`publishConfig.exports['${subpath}'] 应指向 dist: ${actual}`)
        }
        continue
      }
      if (!isRecord(expectedTarget)) continue
      if (!isRecord(actual)) {
        fail(`publishConfig.exports['${subpath}'] 必须为 { types, import } 条件对象`)
        continue
      }
      const keys = Object.keys(actual)
      if (keys.join(',') !== 'types,import') {
        fail(
          `publishConfig.exports['${subpath}'] 条件必须按 types/import 顺序且仅含两者，实际 ${keys.join(',')}`,
        )
      }
      for (const condition of ['types', 'import'] as const) {
        const expectedValue = expectedTarget[condition]
        const actualValue = actual[condition]
        if (actualValue !== expectedValue) {
          fail(
            `publishConfig.exports['${subpath}'].${condition} 应为 ${String(expectedValue)}，实际 ${JSON.stringify(actualValue)}`,
          )
        }
      }
    }
  }

  return errors
}

export function auditPackedPackage(input: PackedAuditInput): PackedAuditResult {
  const { kind, sourcePkg, manifest, packedManifest, entries, tgzBytes, uiVersion } = input
  const errors: string[] = []
  const fail = (message: string): void => {
    errors.push(`[${kind}] ${message}`)
  }
  const files = new Set(entries.map((entry) => entry.name))
  const entryByName = new Map(entries.map((entry) => [entry.name, entry]))
  let uncompressedBytes = 0
  let distFileCount = 0
  let distBytes = 0
  for (const entry of entries) {
    uncompressedBytes += entry.size
    if (entry.name.startsWith('package/dist/')) {
      distFileCount++
      distBytes += entry.size
    }
  }

  for (const entry of entries) {
    const { name } = entry
    if (
      name !== 'package/package.json' &&
      name !== 'package/LICENSE' &&
      !name.startsWith('package/dist/')
    ) {
      fail(`tarball 含非 dist 文件: ${name}`)
    }
    if (name.startsWith('package/src/') || /\/src\//.test(name)) {
      fail(`tarball 含源码文件: ${name}`)
    }
    if (name.endsWith('.vue')) fail(`tarball 含 Vue 源码文件: ${name}`)
    if (/(^|\/)(?:__tests__|tests?|examples?)(\/|$)/.test(name)) {
      fail(`tarball 含测试/示例文件: ${name}`)
    }
    if (name.includes('node_modules')) fail(`tarball 含 node_modules: ${name}`)
    if (name.endsWith('.ts') && !name.endsWith('.d.ts')) {
      fail(`tarball 含 TypeScript 源码: ${name}`)
    }
    if (name.endsWith('.map')) {
      let map: unknown
      try {
        map = JSON.parse(entry.content.toString('utf-8'))
      } catch {
        fail(`tarball sourcemap 无法解析: ${name}`)
        continue
      }
      if (isRecord(map)) {
        const sources = Array.isArray(map.sources) ? map.sources : []
        for (const source of sources) {
          if (typeof source === 'string' && isAbsolutePath(source)) {
            fail(`tarball sourcemap 含绝对路径: ${name} -> ${source}`)
          }
        }
        if (typeof map.sourceRoot === 'string' && isAbsolutePath(map.sourceRoot)) {
          fail(`tarball sourcemap sourceRoot 含绝对路径: ${name} -> ${map.sourceRoot}`)
        }
      }
    }
  }

  if (!files.has('package/package.json')) fail('tarball 缺少 package/package.json')
  for (const name of ['package/dist/style.css', 'package/dist/theme.css']) {
    const entry = entryByName.get(name)
    if (!entry || entry.size === 0) {
      fail(`tarball 缺少非空 ${name.replace(/^package\//, '')}`)
    }
  }

  let componentStyleCount = 0
  for (const component of manifest.components) {
    const name = `package/dist/${component.dir}/style.css`
    const entry = entryByName.get(name)
    if (entry && entry.size > 0) componentStyleCount++
    else fail(`tarball 缺少组件样式: ${name}`)
  }

  const pub = isRecord(sourcePkg.publishConfig?.exports) ? sourcePkg.publishConfig.exports : {}
  let targetCount = 0
  for (const [subpath, target] of Object.entries(pub)) {
    const targets: Array<[string, unknown]> =
      typeof target === 'string'
        ? [[subpath, target]]
        : isRecord(target)
          ? [
              [`${subpath}#types`, target.types],
              [`${subpath}#import`, target.import],
            ]
          : []
    for (const [label, value] of targets) {
      if (typeof value !== 'string') {
        fail(`publishConfig.exports ${label} 目标非法: ${JSON.stringify(value)}`)
        continue
      }
      targetCount++
      if (!value.startsWith('./')) fail(`publishConfig.exports ${label} 含非相对路径: ${value}`)
      if (value.startsWith('./src/')) fail(`publishConfig.exports ${label} 指向源码: ${value}`)
      if (value.includes('@fit-internal/')) {
        fail(`publishConfig.exports ${label} 含私有包: ${value}`)
      }
      const entryName = `package/${value.replace(/^\.\//, '')}`
      if (!files.has(entryName)) {
        fail(`publishConfig.exports ${label} 目标不在 tarball: ${value}`)
      }
    }
  }

  if (packedManifest.name !== sourcePkg.name) {
    fail(
      `tarball manifest name 应为 ${String(sourcePkg.name)}，实际 ${JSON.stringify(packedManifest.name)}`,
    )
  }
  if (packedManifest.version !== sourcePkg.version) {
    fail(
      `tarball manifest version 应为 ${String(sourcePkg.version)}，实际 ${JSON.stringify(packedManifest.version)}`,
    )
  }
  if (packedManifest.type !== 'module') {
    fail(`tarball manifest type 必须为 module，实际 ${JSON.stringify(packedManifest.type)}`)
  }
  if (packedManifest.license !== 'MIT') {
    fail(`tarball manifest license 必须为 MIT，实际 ${JSON.stringify(packedManifest.license)}`)
  }
  if (
    !Array.isArray(packedManifest.files) ||
    packedManifest.files.length !== 1 ||
    packedManifest.files[0] !== 'dist'
  ) {
    fail(`tarball manifest files 必须仅包含 dist，实际 ${JSON.stringify(packedManifest.files)}`)
  }
  const packedSideEffects = Array.isArray(packedManifest.sideEffects)
    ? [...packedManifest.sideEffects].sort()
    : []
  const sourceSideEffects = Array.isArray(sourcePkg.sideEffects)
    ? [...sourcePkg.sideEffects].sort()
    : []
  if (stableStringify(packedSideEffects) !== stableStringify(sourceSideEffects)) {
    fail('tarball manifest sideEffects 与源码声明不一致')
  }
  if (!isRecord(packedManifest.publishConfig) || packedManifest.publishConfig.access !== 'public') {
    fail('tarball manifest publishConfig.access 必须为 public')
  }
  if (
    stableStringify(packedManifest.exports) !== stableStringify(sourcePkg.publishConfig?.exports)
  ) {
    fail('tarball manifest.exports 未应用 publishConfig.exports')
  }
  if (JSON.stringify(packedManifest.exports ?? {}).includes('./src/')) {
    fail('tarball manifest exports 指向源码 ./src/')
  }
  const manifestText = JSON.stringify(packedManifest)
  if (manifestText.includes('workspace:')) fail('tarball manifest 残留 workspace: 协议')
  if (manifestText.includes('catalog:')) fail('tarball manifest 残留 catalog: 协议')

  const packedDeps = isRecord(packedManifest.dependencies) ? packedManifest.dependencies : {}
  for (const [name, range] of Object.entries(packedDeps)) {
    if (name.startsWith('@fit-internal/')) {
      fail(`tarball manifest dependencies 含私有包: ${name}`)
    }
    if (typeof range !== 'string' || /^(?:workspace:|catalog:|link:|file:)/.test(range)) {
      fail(`tarball manifest dependencies['${name}'] 未解析为具体版本: ${String(range)}`)
    }
  }
  const packedPeers = isRecord(packedManifest.peerDependencies)
    ? packedManifest.peerDependencies
    : {}
  if (!('vue' in packedPeers)) fail('tarball manifest peerDependencies 缺少 vue')
  for (const [name, range] of Object.entries(packedPeers)) {
    if (name.startsWith('@fit-internal/')) {
      fail(`tarball manifest peerDependencies 含私有包: ${name}`)
    }
    if (typeof range !== 'string' || /^(?:workspace:|catalog:|link:|file:)/.test(range)) {
      fail(`tarball manifest peerDependencies['${name}'] 未解析为具体版本: ${String(range)}`)
    }
  }
  if (kind === 'ai') {
    if (!('@geniusmanyxh/fit-ui' in packedPeers)) {
      fail('ai tarball manifest peerDependencies 缺少 @geniusmanyxh/fit-ui')
    } else if (uiVersion && packedPeers['@geniusmanyxh/fit-ui'] !== `^${uiVersion}`) {
      fail(
        `ai tarball manifest peerDependencies['@geniusmanyxh/fit-ui'] 应为 ^${uiVersion}，实际 ${String(packedPeers['@geniusmanyxh/fit-ui'])}`,
      )
    }
    const meta = isRecord(packedManifest.peerDependenciesMeta)
      ? packedManifest.peerDependenciesMeta['@geniusmanyxh/fit-ui']
      : undefined
    if (!isRecord(meta) || meta.optional !== true) {
      fail('ai tarball manifest peerDependenciesMeta 必须保留 optional')
    }
    if (!packedDeps['markdown-it']) {
      fail('ai tarball manifest dependencies 缺少 markdown-it')
    }
    if (!packedDeps.shiki) fail('ai tarball manifest dependencies 缺少 shiki')
  } else if ('@geniusmanyxh/fit-ui' in packedPeers) {
    fail('ui tarball manifest peerDependencies 不应声明 @geniusmanyxh/fit-ui')
  }
  const packedDev = isRecord(packedManifest.devDependencies) ? packedManifest.devDependencies : {}
  for (const [name, range] of Object.entries(packedDev)) {
    if (typeof range !== 'string' || /^(?:workspace:|catalog:|link:|file:)/.test(range)) {
      fail(`tarball manifest devDependencies['${name}'] 残留工作区/目录协议: ${String(range)}`)
    }
  }

  let rawInternalMentions = 0
  const internalMentionFiles: string[] = []
  for (const entry of entries) {
    if (!entry.name.startsWith('package/dist/')) continue
    if (!/\.(?:js|css|d\.ts|json)$/.test(entry.name)) continue
    const text = entry.content.toString('utf-8')
    const relativeName = entry.name.replace(/^package\//, '')
    if (text.includes('workspace:')) fail(`${relativeName} 含 workspace: 字符串`)
    if (
      /\b[A-Za-z]:[\\/]/.test(text) ||
      text.includes('CodeSpace') ||
      text.includes('.worktrees')
    ) {
      fail(`${relativeName} 含绝对路径/工作区路径`)
    }
    const rawCount = countOccurrences(text, '@fit-internal/')
    if (rawCount > 0) {
      rawInternalMentions += rawCount
      internalMentionFiles.push(relativeName)
    }
    const code = stripComments(text)
    if (code.includes('@fit-internal/')) {
      fail(`${relativeName} 含实际 @fit-internal/ 引用（非注释）`)
    }
    if (code.includes('workspace:')) fail(`${relativeName} 含实际 workspace: 字符串`)
  }

  const stats: TarballStats = {
    tgzBytes,
    entryCount: entries.length,
    uncompressedBytes,
    distFileCount,
    distBytes,
    subpathCount: Object.keys(pub).length,
    targetCount,
    componentStyleCount,
    rawInternalMentions,
    internalMentionFiles,
  }
  return { errors, stats }
}
