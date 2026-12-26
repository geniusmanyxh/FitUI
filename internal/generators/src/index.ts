// 组件清单生成器：扫描 component.meta.ts，统一生成包入口/full/Resolver/Vite 插件/样式入口/清单。
// 本文件被 bin/*.mjs 以 Node 原生 TS 执行，保持单文件、无相对模块导入。
import { access, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export type FitComponentCategory = 'basic' | 'form' | 'data' | 'nav' | 'feedback'
export type FitComponentStatus = 'stable' | 'beta' | 'experimental' | 'deprecated'

/** component.meta.ts 契约（C01+ 全体组件遵循，见 P01 交付报告）。 */
export interface FitComponentMeta {
  /** 主组件名，PascalCase：基础 Fit*，AI FitAi* */
  name: string
  /** 组件目录名，kebab-case，须与所在目录一致 */
  dir: string
  category: FitComponentCategory
  description: string
  /** 组件入口全部命名导出（含子组件） */
  exports: string[]
  /** 文档路由路径 */
  docs: string
  /** 示例标识列表 */
  examples: string[]
  status?: FitComponentStatus
}

export function defineComponentMeta(meta: FitComponentMeta): FitComponentMeta {
  return meta
}

export interface GenerateOptions {
  root: string
  kind: 'ui' | 'ai'
  packageName?: string
}

export interface GenerateResult {
  packageName: string
  kind: 'ui' | 'ai'
  components: FitComponentMeta[]
}

const HEADER = '// 由 @fit-internal/generators 生成，禁止手改。\n'

/** JSON 输出对齐 oxfmt（printWidth=100）：短字符串数组折叠为单行。 */
function formatJson(value: unknown): string {
  const raw = JSON.stringify(value, null, 2)
  return raw.replace(
    /^([ \t]*)"([^"]+)": \[\n([ \t]*)("[^"\n]*"(?:,\n[ \t]*"[^"\n]*")*)\n[ \t]*\]/gm,
    (match, indent: string, key: string, _innerIndent: string, inner: string) => {
      const items = inner.split(/,\n[ \t]*/).map((s) => s.trim())
      const line = `${indent}"${key}": [${items.join(', ')}]`
      return line.length <= 100 ? line : match
    },
  )
}
const CATEGORIES: FitComponentCategory[] = ['basic', 'form', 'data', 'nav', 'feedback']

const INTERNAL_TYPE_IMPORT_PATTERN =
  /(?:from\s+|import\(\s*)['"]@fit-internal\/(?:theme|composables)['"]/

async function hasInternalTypeImports(srcDir: string): Promise<boolean> {
  async function walk(dir: string): Promise<boolean> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name === '__tests__' || entry.name === 'examples') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (await walk(full)) return true
      } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.vue')) {
        const text = await readFile(full, 'utf-8')
        if (INTERNAL_TYPE_IMPORT_PATTERN.test(text)) return true
      }
    }
    return false
  }
  return walk(srcDir)
}

async function scanComponents(root: string, kind: 'ui' | 'ai'): Promise<FitComponentMeta[]> {
  const srcDir = join(root, 'src')
  const entries = await readdir(srcDir, { withFileTypes: true })
  const metas: FitComponentMeta[] = []
  const exportOwner = new Map<string, string>()
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const metaFile = join(srcDir, entry.name, 'component.meta.ts')
    try {
      await access(metaFile)
    } catch {
      continue
    }
    const mod = (await import(pathToFileURL(metaFile).href)) as { default: FitComponentMeta }
    const meta = mod.default
    if (meta.dir !== entry.name) {
      throw new Error(`component.meta.ts dir 与目录不一致: ${metaFile}`)
    }
    if (!meta.exports.includes(meta.name)) {
      throw new Error(`component.meta.ts exports 必须包含主组件名: ${metaFile}`)
    }
    // 基础/AI 白名单隔离：ui 只收 Fit*（非 FitAi*），ai 只收 FitAi*；错误前缀 fail-fast
    if (kind === 'ui' && !/^Fit(?!Ai)/.test(meta.name)) {
      throw new Error(`ui 包组件名必须以 Fit 前缀且非 FitAi*: ${metaFile}（${meta.name}）`)
    }
    if (kind === 'ai' && !meta.name.startsWith('FitAi')) {
      throw new Error(`ai 包组件名必须以 FitAi 前缀: ${metaFile}（${meta.name}）`)
    }
    // 跨组件导出名冲突会导致根入口重复再导出与白名单歧义，fail-fast
    for (const name of meta.exports) {
      const owner = exportOwner.get(name)
      if (owner !== undefined) {
        throw new Error(`组件导出名冲突: ${name} 同时声明于 ${owner} 与 ${entry.name}`)
      }
      exportOwner.set(name, entry.name)
    }
    metas.push(meta)
  }
  return metas.sort((a, b) => a.dir.localeCompare(b.dir))
}

export async function generatePackage(options: GenerateOptions): Promise<GenerateResult> {
  const root = resolve(options.root)
  const packageName =
    options.packageName ??
    (JSON.parse(await readFile(join(root, 'package.json'), 'utf-8')) as { name: string }).name
  const components = await scanComponents(root, options.kind)
  const src = join(root, 'src')
  await mkdir(join(src, 'generated'), { recursive: true })
  await mkdir(join(src, 'resolver'), { recursive: true })
  await mkdir(join(src, 'vite'), { recursive: true })

  // 根入口：静态命名再导出，保持可静态分析（tree-shaking 友好）
  const indexLines = components.flatMap((c) => [
    `export { ${c.exports.join(', ')} } from './${c.dir}/index'`,
    `export type * from './${c.dir}/types'`,
  ])
  // AI 共享数据模型（src/types.ts，Lead 预置，ADR-006 §2）：根入口再导出公共类型
  if (options.kind === 'ai') indexLines.push(`export type * from './types'`)
  // Core 公开类型模块（src/types.ts，构建期由内部主题类型生成，ADR-007 §2）
  if (options.kind === 'ui' && (await hasInternalTypeImports(src))) {
    indexLines.push(`export type * from './types'`)
  }
  // 空包（如 AI 库首批组件落地前）须保持 ESM 模块语义，否则 full.ts 再导出报 TS2306
  if (indexLines.length === 0) indexLines.push('export {}')
  await writeFile(join(src, 'index.ts'), HEADER + indexLines.join('\n') + '\n', 'utf-8')

  // full 入口：全量注册独立于根入口
  const fullImports = components
    .map((c) => `import { ${c.exports.join(', ')} } from './${c.dir}/index'`)
    .join('\n')
  const registrations = components
    .flatMap((c) => c.exports.map((name) => `  app.component('${name}', ${name})`))
    .join('\n')
  // 空集合输出须与 oxfmt 一致（空函数体/空对象折叠为 {}），避免再生成后 format:check 失败
  const full = [
    HEADER,
    "import type { App } from 'vue'",
    // full 语义为全量：JS 注册 + 全量样式（dev 经源码 CSS 导入，dist 由构建注入 style.css）
    "import './style'",
    ...(fullImports ? [fullImports] : []),
    '',
    "export * from './index'",
    '',
    ...(registrations
      ? ['export function install(app: App): void {', registrations, '}']
      : ['export function install(_app: App): void {}']),
    '',
    'export default { install }',
    '',
  ].join('\n')
  await writeFile(join(src, 'full.ts'), full, 'utf-8')

  // Resolver 白名单：导出名 → 组件目录
  const whitelistEntries = components
    .flatMap((c) => c.exports.map((name) => `  ${name}: '${c.dir}',`))
    .join('\n')
  await writeFile(
    join(src, 'generated/whitelist.ts'),
    `${HEADER}export const whitelist: Record<string, string> = ${
      whitelistEntries ? `{\n${whitelistEntries}\n}` : '{}'
    }\n`,
    'utf-8',
  )

  // 清单与文档导航（D01 消费，基础/AI 分离）
  await writeFile(
    join(src, 'generated/manifest.json'),
    formatJson({ package: packageName, kind: options.kind, components }) + '\n',
    'utf-8',
  )
  const categories = Object.fromEntries(
    CATEGORIES.map((category) => [
      category,
      components
        .filter((c) => c.category === category)
        .map((c) => ({
          name: c.name,
          dir: c.dir,
          docs: c.docs,
          description: c.description,
          examples: c.examples,
          ...(c.status ? { status: c.status } : {}),
        })),
    ]),
  )
  await writeFile(
    join(src, 'generated/docs-nav.json'),
    formatJson({ package: packageName, kind: options.kind, categories }) + '\n',
    'utf-8',
  )

  // Resolver：返回组件入口路径，JS/类型/CSS 经由入口副作用自动关联（VDOM 消费侧用）
  const resolverName = options.kind === 'ui' ? 'FitUIResolver' : 'FitAiResolver'
  const guard =
    options.kind === 'ui'
      ? "    if (name.startsWith('FitAi')) return undefined\n"
      : "    if (!name.startsWith('FitAi')) return undefined\n"
  const resolver = [
    HEADER,
    "import { whitelist } from '../generated/whitelist'",
    '',
    `const packageName = '${packageName}'`,
    '',
    'export interface FitResolverResult {',
    '  name: string',
    '  from: string',
    '}',
    '',
    `export function ${resolverName}(): (name: string) => FitResolverResult | undefined {`,
    '  return (name) => {',
    guard + '    const dir = whitelist[name]',
    '    if (!dir) return undefined',
    '    return { name, from: `${packageName}/${dir}` }',
    '  }',
    '}',
    '',
  ].join('\n')
  await writeFile(join(src, 'resolver/index.ts'), resolver, 'utf-8')

  // Vapor 自动导入插件：复制模板 + 基于白名单的包级工厂
  const templateFile = fileURLToPath(new URL('./templates/vapor-plugin.ts', import.meta.url))
  await copyFile(templateFile, join(src, 'vite/plugin.ts'))
  const viteEntry = [
    HEADER,
    "import { whitelist } from '../generated/whitelist'",
    "import { createVaporAutoImport } from './plugin'",
    '',
    `const packageName = '${packageName}'`,
    '',
    'export default function fitVaporPlugin() {',
    '  const components = Object.fromEntries(',
    '    Object.entries(whitelist).map(([name, dir]) => [name, `${packageName}/${dir}`]),',
    '  )',
    '  return createVaporAutoImport({ components })',
    '}',
    '',
    'export { createVaporAutoImport }',
    '',
  ].join('\n')
  await writeFile(join(src, 'vite/index.ts'), viteEntry, 'utf-8')

  // 样式入口：style 全量、theme 仅公共主题
  const styleLines = [
    HEADER,
    "import './style/theme.css'",
    ...components.map((c) => `import './${c.dir}/style/index.css'`),
  ]
  await writeFile(join(src, 'style.ts'), styleLines.join('\n') + '\n', 'utf-8')
  await writeFile(join(src, 'theme.ts'), `${HEADER}import './style/theme.css'\n`, 'utf-8')

  return { packageName, kind: options.kind, components }
}
