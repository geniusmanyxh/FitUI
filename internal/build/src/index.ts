// 组件库构建管线：Vite 8 多入口 lib 构建 + 每组件 CSS 关联 + vue-tsc d.ts + exports 同步校验。
// 本文件被 bin/build.mjs 以 Node 原生 TS 执行，保持单文件、无相对模块导入。
// 实验结论（Vite 8.4.5 rolldown）：lib 多入口 + cssCodeSplit 下组件入口不产出 CSS、
// JS 不注入 CSS import，故 CSS 产物由本管线基于源码经 preprocessCSS 确定性生成。
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { parse as parseSfc } from '@vue/compiler-sfc'
import ts from 'typescript'
import { build, preprocessCSS, resolveConfig } from 'vite'

export interface BuildOptions {
  root: string
}

interface ManifestComponent {
  name: string
  dir: string
  exports: string[]
}

interface Manifest {
  package: string
  kind: 'ui' | 'ai'
  components: ManifestComponent[]
}

type ExportValue = string | { types: string; import: string }
type ExportsMap = Record<string, ExportValue>

export interface StyleDependencyNode {
  dir: string
  name: string
  direct: string[]
  styles: string[]
}

export interface StyleDependencyGraph {
  package: string
  kind: 'ui' | 'ai'
  components: StyleDependencyNode[]
}

interface ComponentInfo {
  dir: string
  name: string
  exports: Set<string>
}

interface RuntimeBinding {
  imported: string
  local: string
}

interface RuntimeModuleRef {
  specifier: string
  bindings: RuntimeBinding[]
  defaultBinding?: string
  namespaceBinding?: string
  sideEffect: boolean
  reexport: boolean
  importedNames: string[]
}

interface FileAnalysis {
  refs: RuntimeModuleRef[]
  scriptIdentifiers: Set<string>
  templateTags: Set<string>
  templateExpressions: string[]
  isVue: boolean
}

interface ResolvedComponentTarget {
  componentDir: string
  kind: 'entry' | 'vue' | 'other'
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function collectRuntimeRefs(source: ts.SourceFile): RuntimeModuleRef[] {
  const refs: RuntimeModuleRef[] = []
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.importClause
      if (!clause) {
        refs.push({
          specifier: statement.moduleSpecifier.text,
          bindings: [],
          sideEffect: true,
          reexport: false,
          importedNames: [],
        })
        continue
      }
      if (clause.isTypeOnly) continue
      const bindings: RuntimeBinding[] = []
      let defaultBinding: string | undefined
      let namespaceBinding: string | undefined
      if (clause.name) defaultBinding = clause.name.text
      if (clause.namedBindings) {
        if (ts.isNamedImports(clause.namedBindings)) {
          for (const element of clause.namedBindings.elements) {
            if (element.isTypeOnly) continue
            bindings.push({
              imported: element.propertyName?.text ?? element.name.text,
              local: element.name.text,
            })
          }
        } else {
          namespaceBinding = clause.namedBindings.name.text
        }
      }
      if (!defaultBinding && !namespaceBinding && bindings.length === 0) continue
      refs.push({
        specifier: statement.moduleSpecifier.text,
        bindings,
        ...(defaultBinding ? { defaultBinding } : {}),
        ...(namespaceBinding ? { namespaceBinding } : {}),
        sideEffect: false,
        reexport: false,
        importedNames: [],
      })
    } else if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      if (statement.isTypeOnly) continue
      const importedNames: string[] = []
      if (statement.exportClause && ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          if (element.isTypeOnly) continue
          importedNames.push(element.propertyName?.text ?? element.name.text)
        }
        if (importedNames.length === 0) continue
      } else {
        importedNames.push('*')
      }
      refs.push({
        specifier: statement.moduleSpecifier.text,
        bindings: [],
        sideEffect: false,
        reexport: true,
        importedNames,
      })
    }
  }
  return refs
}

function collectScriptIdentifiers(source: ts.SourceFile): Set<string> {
  const names = new Set<string>()
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) return
    if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly) return
      if (!node.moduleSpecifier && node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const element of node.exportClause.elements) {
          if (element.isTypeOnly) continue
          names.add((element.propertyName ?? element.name).text)
        }
      }
      return
    }
    if (ts.isIdentifier(node)) {
      const parent = node.parent
      if (parent && ts.isPropertyAccessExpression(parent) && parent.name === node) return
      if (parent && ts.isPropertyAssignment(parent) && parent.name === node) return
      if (parent && ts.isMethodDeclaration(parent) && parent.name === node) return
      if (parent && ts.isPropertyDeclaration(parent) && parent.name === node) return
      names.add(node.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return names
}

function collectTemplateUsage(ast: unknown): { tags: Set<string>; expressions: string[] } {
  const tags = new Set<string>()
  const expressions: string[] = []
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item)
      return
    }
    if (!node || typeof node !== 'object') return
    const record = node as Record<string, unknown>
    if (record.type === 1 && typeof record.tag === 'string') tags.add(record.tag)
    if (record.type === 4 && typeof record.content === 'string') expressions.push(record.content)
    for (const key of [
      'children',
      'props',
      'branches',
      'source',
      'valueAlias',
      'keyAlias',
      'indexAlias',
      'condition',
      'content',
      'exp',
      'arg',
    ]) {
      if (key in record) walk(record[key])
    }
  }
  walk(ast)
  return { tags, expressions }
}

function analyzeSourceFile(file: string, text: string): FileAnalysis {
  if (file.endsWith('.vue')) {
    let descriptor: ReturnType<typeof parseSfc>['descriptor']
    try {
      const parsed = parseSfc(text, { filename: file })
      if (parsed.errors.length > 0) {
        const messages = parsed.errors.map((error) => error.message).join('; ')
        throw new Error(messages)
      }
      descriptor = parsed.descriptor
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(`解析 SFC 失败: ${file}: ${message}`)
    }
    const refs: RuntimeModuleRef[] = []
    const scriptIdentifiers = new Set<string>()
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (!block) continue
      const source = ts.createSourceFile(
        `${file}.${block.lang ?? 'ts'}`,
        block.content,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
      )
      refs.push(...collectRuntimeRefs(source))
      for (const name of collectScriptIdentifiers(source)) scriptIdentifiers.add(name)
    }
    const template = descriptor.template?.ast
      ? collectTemplateUsage(descriptor.template.ast)
      : { tags: new Set<string>(), expressions: [] as string[] }
    return {
      refs,
      scriptIdentifiers,
      templateTags: template.tags,
      templateExpressions: template.expressions,
      isVue: true,
    }
  }
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  return {
    refs: collectRuntimeRefs(source),
    scriptIdentifiers: collectScriptIdentifiers(source),
    templateTags: new Set<string>(),
    templateExpressions: [],
    isVue: false,
  }
}

function isBindingUsed(analysis: FileAnalysis, binding: string): boolean {
  if (analysis.scriptIdentifiers.has(binding)) return true
  if (!analysis.isVue) return false
  const normalized = binding.toLowerCase()
  for (const tag of analysis.templateTags) {
    if (tag.replace(/-/g, '').toLowerCase() === normalized) return true
  }
  const pattern = new RegExp(`\\b${escapeRegExp(binding)}\\b`)
  return analysis.templateExpressions.some((expression) => pattern.test(expression))
}

function resolveRelativeModule(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null
  const clean = specifier.split(/[?#]/)[0] ?? ''
  if (clean.endsWith('.css') || clean.endsWith('.json') || clean.endsWith('.d.ts')) return null
  const base = resolve(dirname(fromFile), clean)
  const candidates: string[] = []
  if (/\.[a-z0-9]+$/i.test(clean)) {
    candidates.push(base)
  } else {
    for (const ext of ['.ts', '.tsx', '.vue', '.js', '.mjs']) candidates.push(`${base}${ext}`)
    for (const ext of ['.ts', '.tsx', '.vue', '.js', '.mjs']) {
      candidates.push(join(base, `index${ext}`))
    }
  }
  for (const candidate of candidates) {
    if (isFile(candidate)) return candidate
  }
  return null
}

function classifyComponentTarget(
  resolvedFile: string,
  srcDir: string,
  componentsByDir: Map<string, ComponentInfo>,
): ResolvedComponentTarget | null {
  const rel = relative(srcDir, resolvedFile).split(sep).join('/')
  if (rel.startsWith('..') || rel.startsWith('/') || isAbsolute(rel)) return null
  const parts = rel.split('/')
  const dir = parts[0]
  if (!dir) return null
  if (!componentsByDir.has(dir)) return null
  if (resolvedFile.endsWith('.vue')) return { componentDir: dir, kind: 'vue' }
  if (parts.length === 2 && /^index\.(ts|tsx|js|mjs)$/.test(parts[1] ?? '')) {
    return { componentDir: dir, kind: 'entry' }
  }
  return { componentDir: dir, kind: 'other' }
}

function refMatchesComponent(
  ref: RuntimeModuleRef,
  target: ResolvedComponentTarget,
  analysis: FileAnalysis,
  targetExports: ReadonlySet<string>,
): boolean {
  if (target.kind === 'other') return false
  if (ref.reexport) {
    if (target.kind === 'vue') return true
    if (ref.importedNames.includes('*')) return true
    return ref.importedNames.some((name) => targetExports.has(name))
  }
  if (ref.sideEffect) return true
  if (target.kind === 'vue') {
    const bindings = [
      ...ref.bindings.map((binding) => binding.local),
      ...(ref.defaultBinding ? [ref.defaultBinding] : []),
      ...(ref.namespaceBinding ? [ref.namespaceBinding] : []),
    ]
    return bindings.some((binding) => isBindingUsed(analysis, binding))
  }
  if (ref.namespaceBinding) return isBindingUsed(analysis, ref.namespaceBinding)
  const matched = ref.bindings.filter((binding) => targetExports.has(binding.imported))
  return matched.some((binding) => isBindingUsed(analysis, binding.local))
}

async function analyzeComponentDependencies(
  component: ComponentInfo,
  srcDir: string,
  componentsByDir: Map<string, ComponentInfo>,
): Promise<Set<string>> {
  const deps = new Set<string>()
  const componentRoot = join(srcDir, component.dir)
  const entryFile = join(componentRoot, 'index.ts')
  if (!isFile(entryFile)) throw new Error(`组件 ${component.dir} 缺少入口 index.ts`)
  const visited = new Set<string>()
  const queue: string[] = [entryFile]
  while (queue.length > 0) {
    const file = queue.shift()!
    if (visited.has(file)) continue
    visited.add(file)
    const text = await readFile(file, 'utf-8')
    const analysis = analyzeSourceFile(file, text)
    for (const ref of analysis.refs) {
      if (!ref.specifier.startsWith('.')) continue
      const resolved = resolveRelativeModule(file, ref.specifier)
      if (!resolved) continue
      const relToComponent = relative(componentRoot, resolved)
      const inSameComponent =
        relToComponent !== '' && !relToComponent.startsWith('..') && !isAbsolute(relToComponent)
      if (inSameComponent) {
        if (!visited.has(resolved)) queue.push(resolved)
        continue
      }
      const target = classifyComponentTarget(resolved, srcDir, componentsByDir)
      if (!target || target.kind === 'other') continue
      if (target.componentDir === component.dir) continue
      const targetComponent = componentsByDir.get(target.componentDir)
      if (!targetComponent) continue
      if (refMatchesComponent(ref, target, analysis, targetComponent.exports)) {
        deps.add(target.componentDir)
      }
    }
  }
  return deps
}

/** 构建期分析组件入口、SFC 与静态运行时导入，生成确定性的组件样式依赖图。 */
export async function buildStyleDependencyGraph(root: string): Promise<StyleDependencyGraph> {
  const pkgRoot = resolve(root)
  const srcDir = join(pkgRoot, 'src')
  const manifest = JSON.parse(
    await readFile(join(srcDir, 'generated/manifest.json'), 'utf-8'),
  ) as Manifest
  const componentsByDir = new Map<string, ComponentInfo>()
  for (const component of manifest.components) {
    componentsByDir.set(component.dir, {
      dir: component.dir,
      name: component.name,
      exports: new Set(component.exports),
    })
  }
  const directByDir = new Map<string, string[]>()
  for (const component of manifest.components) {
    const info = componentsByDir.get(component.dir)!
    const deps = await analyzeComponentDependencies(info, srcDir, componentsByDir)
    directByDir.set(component.dir, [...deps].sort(compareStrings))
  }

  const state = new Map<string, 'visiting' | 'visited'>()
  const stack: string[] = []
  const globalOrder: string[] = []
  const visit = (dir: string): void => {
    const current = state.get(dir)
    if (current === 'visited') return
    if (current === 'visiting') {
      const start = stack.indexOf(dir)
      const cycle = [...stack.slice(start === -1 ? 0 : start), dir]
      throw new Error(`组件样式依赖存在循环: ${cycle.join(' -> ')}`)
    }
    state.set(dir, 'visiting')
    stack.push(dir)
    for (const dep of directByDir.get(dir) ?? []) visit(dep)
    stack.pop()
    state.set(dir, 'visited')
    globalOrder.push(dir)
  }
  for (const component of manifest.components) visit(component.dir)

  const reachable = (dir: string): Set<string> => {
    const set = new Set<string>()
    const walk = (current: string): void => {
      if (set.has(current)) return
      set.add(current)
      for (const dep of directByDir.get(current) ?? []) walk(dep)
    }
    walk(dir)
    return set
  }

  const components: StyleDependencyNode[] = manifest.components.map((component) => {
    const set = reachable(component.dir)
    return {
      dir: component.dir,
      name: component.name,
      direct: directByDir.get(component.dir) ?? [],
      styles: globalOrder.filter((dir) => set.has(dir)),
    }
  })
  return { package: manifest.package, kind: manifest.kind, components }
}

const CSS_IMPORT_ORDER = ['tokens.css', 'index.css']

async function listCssFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = entries.filter((e) => e.isFile() && e.name.endsWith('.css')).map((e) => e.name)
  return files.sort((a, b) => {
    const ia = CSS_IMPORT_ORDER.indexOf(a)
    const ib = CSS_IMPORT_ORDER.indexOf(b)
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    return a.localeCompare(b)
  })
}

async function collectDistCss(distDir: string): Promise<string[]> {
  const found: string[] = []
  async function walk(dir: string): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.name.endsWith('.css')) found.push(full)
    }
  }
  await walk(distDir)
  return found
}

function flattenExportValues(exports: ExportsMap): string[] {
  return Object.values(exports).flatMap((value) =>
    typeof value === 'string' ? [value] : [value.types, value.import],
  )
}

/** 校验 exports：目标存在、无内部包泄漏、无绝对路径、dev 不指 dist、publish 不指 src。 */
export async function validateExports(root: string): Promise<string[]> {
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf-8')) as {
    exports?: ExportsMap
    publishConfig?: { exports?: ExportsMap }
  }
  const errors: string[] = []
  const checks: Array<[string, ExportsMap, 'dev' | 'publish']> = [
    ['exports', pkg.exports ?? {}, 'dev'],
    ['publishConfig.exports', pkg.publishConfig?.exports ?? {}, 'publish'],
  ]
  for (const [label, map, mode] of checks) {
    for (const value of flattenExportValues(map)) {
      if (!value.startsWith('./')) {
        errors.push(`${label} 含非相对路径（绝对路径/裸模块）: ${value}`)
        continue
      }
      if (value.includes('@fit-internal/')) {
        errors.push(`${label} 泄漏内部包: ${value}`)
      }
      if (mode === 'publish' && value.startsWith('./src/')) {
        errors.push(`${label} 指向源码: ${value}`)
      }
      if (mode === 'dev' && value.startsWith('./dist/')) {
        errors.push(`${label} 指向产物: ${value}`)
      }
      if (!existsSync(join(root, value))) {
        errors.push(`${label} 目标不存在: ${value}`)
      }
    }
  }
  return errors
}

/** Core 根入口公开的公共类型（ADR-007 §2）。 */
export const PUBLIC_TYPE_NAMES = [
  'FitSize',
  'FitColor',
  'FitVariant',
  'FitThemeMode',
  'FitResolvedTheme',
  'FitTeleportProps',
] as const

const THEME_TYPE_NAMES = [
  'FitThemeMode',
  'FitResolvedTheme',
  'FitSize',
  'FitColor',
  'FitVariant',
] as const

const INTERNAL_THEME_TYPES = fileURLToPath(
  new URL('../../../packages/theme/src/types.ts', import.meta.url),
)
const INTERNAL_COMPOSABLES_CONFIG = fileURLToPath(
  new URL('../../../packages/composables/src/config-context.ts', import.meta.url),
)

const INTERNAL_TYPE_IMPORT_PATTERN =
  /(?:from\s+|import\(\s*)['"]@fit-internal\/(?:theme|composables)['"]/

const PUBLIC_TYPES_HEADER = [
  '// 由构建管线生成，禁止手改。',
  '// 来源：内部主题类型（packages/theme/src/types.ts）与内部组合式类型（FitTeleportProps）。',
  '// 公开类型模块：包内自包含，发布声明不依赖内部包（ADR-007 §2）。',
].join('\n')

export interface DeclarationDependency {
  kind: 'import' | 'export' | 'import-type' | 'import-equals' | 'module'
  specifier: string
  names: string[]
}

interface ModuleRef extends DeclarationDependency {
  literal: ts.StringLiteral
}

function hasExportModifier(node: ts.Node): boolean {
  if (!ts.canHaveModifiers(node)) return false
  return (
    ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ??
    false
  )
}

function leadingCommentStart(source: ts.SourceFile, node: ts.Node): number {
  const ranges = ts.getLeadingCommentRanges(source.text, node.getFullStart())
  return ranges && ranges.length > 0 ? ranges[0]!.pos : node.getStart(source)
}

function extractTypeDeclarations(
  file: string,
  text: string,
  names: readonly string[],
): Map<string, string> {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const found = new Map<string, string>()
  for (const statement of source.statements) {
    if (!ts.isTypeAliasDeclaration(statement) && !ts.isInterfaceDeclaration(statement)) continue
    const name = statement.name.text
    if (!names.includes(name)) continue
    if (!hasExportModifier(statement)) {
      throw new Error(`内部类型源 ${name} 未导出: ${file}`)
    }
    const start = leadingCommentStart(source, statement)
    found.set(name, text.slice(start, statement.getEnd()).trim())
  }
  for (const name of names) {
    if (!found.has(name)) throw new Error(`内部类型源缺少声明 ${name}: ${file}`)
  }
  return found
}

function collectModuleRefs(source: ts.SourceFile): ModuleRef[] {
  const refs: ModuleRef[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const names: string[] = []
      const clause = node.importClause
      if (clause?.name) names.push(clause.name.text)
      if (clause?.namedBindings) {
        if (ts.isNamedImports(clause.namedBindings)) {
          for (const element of clause.namedBindings.elements) {
            names.push(element.propertyName?.text ?? element.name.text)
          }
        } else {
          names.push('*')
        }
      }
      refs.push({
        kind: 'import',
        specifier: node.moduleSpecifier.text,
        names,
        literal: node.moduleSpecifier,
      })
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const names: string[] = []
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const element of node.exportClause.elements) {
          names.push(element.propertyName?.text ?? element.name.text)
        }
      } else {
        names.push('*')
      }
      refs.push({
        kind: 'export',
        specifier: node.moduleSpecifier.text,
        names,
        literal: node.moduleSpecifier,
      })
    } else if (ts.isImportTypeNode(node)) {
      const argument = node.argument
      if (ts.isLiteralTypeNode(argument) && ts.isStringLiteral(argument.literal)) {
        const names: string[] = []
        if (node.qualifier) {
          let qualifier: ts.EntityName = node.qualifier
          while (ts.isQualifiedName(qualifier)) qualifier = qualifier.left
          names.push(qualifier.text)
        }
        refs.push({
          kind: 'import-type',
          specifier: argument.literal.text,
          names,
          literal: argument.literal,
        })
      }
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteral(node.moduleReference.expression)
    ) {
      refs.push({
        kind: 'import-equals',
        specifier: node.moduleReference.expression.text,
        names: [],
        literal: node.moduleReference.expression,
      })
    } else if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name)) {
      refs.push({ kind: 'module', specifier: node.name.text, names: [], literal: node.name })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return refs
}

/** 以 TypeScript AST 收集声明文件中的模块依赖（普通导入、再导出、import() 类型表达式等）。 */
export function collectDeclarationDependencies(
  fileName: string,
  text: string,
): DeclarationDependency[] {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  return collectModuleRefs(source).map(({ kind, specifier, names }) => ({ kind, specifier, names }))
}

export interface RewriteDeclarationOptions {
  resolveSpecifier: (specifier: string, fileName: string) => string
  exportedNames: ReadonlySet<string>
}

/** 以 AST 定位内部模块说明符并改写为包内相对声明，同时校验引用的类型名已公开导出。 */
export function rewriteInternalTypeReferences(
  fileName: string,
  text: string,
  options: RewriteDeclarationOptions,
): { text: string; rewritten: number } {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const refs = collectModuleRefs(source).filter((ref) => ref.specifier.startsWith('@fit-internal/'))
  if (refs.length === 0) return { text, rewritten: 0 }
  const edits: Array<{ start: number; end: number; replacement: string }> = []
  for (const ref of refs) {
    if (ref.kind === 'module') {
      throw new Error(`发布声明不得声明内部环境模块: ${ref.specifier}（${fileName}）`)
    }
    const target = options.resolveSpecifier(ref.specifier, fileName)
    if (!target.startsWith('.')) {
      throw new Error(
        `内部模块 ${ref.specifier} 的目标说明符必须为相对路径: ${target}（${fileName}）`,
      )
    }
    for (const name of ref.names) {
      if (name === '*') continue
      if (!options.exportedNames.has(name)) {
        throw new Error(
          `发布声明引用的内部类型 ${name} 未在公共类型模块导出（${fileName} ← ${ref.specifier}）`,
        )
      }
    }
    edits.push({
      start: ref.literal.getStart(source),
      end: ref.literal.getEnd(),
      replacement: `'${target}'`,
    })
  }
  edits.sort((a, b) => b.start - a.start)
  let output = text
  for (const edit of edits) {
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end)
  }
  return { text: output, rewritten: edits.length }
}

/** 从内部主题/组合式类型源提取并生成包内自包含的公开类型模块 src/types.ts。 */
export async function generatePublicTypesModule(
  root: string,
): Promise<{ file: string; names: string[] }> {
  const themeText = await readFile(INTERNAL_THEME_TYPES, 'utf-8')
  const composablesText = await readFile(INTERNAL_COMPOSABLES_CONFIG, 'utf-8')
  const themeDecls = extractTypeDeclarations(INTERNAL_THEME_TYPES, themeText, THEME_TYPE_NAMES)
  const teleportDecls = extractTypeDeclarations(INTERNAL_COMPOSABLES_CONFIG, composablesText, [
    'FitTeleportProps',
  ])
  const chunks = [
    ...THEME_TYPE_NAMES.map((name) => themeDecls.get(name)!),
    teleportDecls.get('FitTeleportProps')!,
  ]
  const content = `${PUBLIC_TYPES_HEADER}\n\n${chunks.join('\n\n')}\n`
  const source = ts.createSourceFile(
    'types.ts',
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  )
  const refs = collectModuleRefs(source)
  if (refs.length > 0) {
    throw new Error(
      `公开类型模块必须自包含，存在模块引用: ${refs.map((r) => r.specifier).join(', ')}`,
    )
  }
  const exported = new Set<string>()
  for (const statement of source.statements) {
    if (
      (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) &&
      hasExportModifier(statement)
    ) {
      exported.add(statement.name.text)
    }
  }
  for (const name of PUBLIC_TYPE_NAMES) {
    if (!exported.has(name)) throw new Error(`公开类型模块缺少导出 ${name}`)
  }
  const file = join(resolve(root), 'src/types.ts')
  await writeFile(file, content, 'utf-8')
  return { file, names: [...PUBLIC_TYPE_NAMES] }
}

async function listDeclarationFiles(dir: string): Promise<string[]> {
  const files: string[] = []
  async function walk(current: string): Promise<void> {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.name.endsWith('.d.ts')) files.push(full)
    }
  }
  await walk(dir)
  return files.sort()
}

async function collectExportedTypeNames(file: string): Promise<Set<string>> {
  const text = await readFile(file, 'utf-8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const names = new Set<string>()
  for (const statement of source.statements) {
    if (
      (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) &&
      hasExportModifier(statement)
    ) {
      names.add(statement.name.text)
    }
  }
  return names
}

function relativeSpecifier(fromFile: string, targetNoExt: string): string {
  const rel = relative(dirname(fromFile), targetNoExt).split(sep).join('/')
  return rel.startsWith('.') ? rel : `./${rel}`
}

async function rewritePublishedDeclarations(
  distDir: string,
  publicTypesFile: string,
  exportedNames: ReadonlySet<string>,
): Promise<void> {
  const targetNoExt = publicTypesFile.replace(/\.d\.ts$/, '')
  for (const file of await listDeclarationFiles(distDir)) {
    if (file === publicTypesFile) continue
    const text = await readFile(file, 'utf-8')
    const result = rewriteInternalTypeReferences(file, text, {
      resolveSpecifier: (specifier) => {
        if (specifier === '@fit-internal/theme' || specifier === '@fit-internal/composables') {
          return relativeSpecifier(file, targetNoExt)
        }
        throw new Error(`未支持的内部模块引用: ${specifier}（${file}）`)
      },
      exportedNames,
    })
    if (result.rewritten > 0) await writeFile(file, result.text, 'utf-8')
  }
}

export interface ValidateDeclarationsOptions {
  requiredPublicTypes?: readonly string[]
}

/** 以 TypeScript AST 校验发布声明：无私有模块依赖、相对引用可解析、裸模块为已声明依赖。 */
export async function validatePublishedDeclarations(
  root: string,
  options: ValidateDeclarationsOptions = {},
): Promise<string[]> {
  const pkgRoot = resolve(root)
  const distDir = join(pkgRoot, 'dist')
  const pkg = JSON.parse(await readFile(join(pkgRoot, 'package.json'), 'utf-8')) as {
    dependencies?: Record<string, string>
    peerDependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const allowedBare = new Set<string>([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ])
  const errors: string[] = []
  for (const file of await listDeclarationFiles(distDir)) {
    const text = await readFile(file, 'utf-8')
    const rel = relative(pkgRoot, file).split(sep).join('/')
    for (const ref of collectDeclarationDependencies(file, text)) {
      if (ref.specifier.startsWith('@fit-internal/')) {
        errors.push(`${rel}: 发布声明引用私有模块 ${ref.specifier}`)
        continue
      }
      if (ref.specifier.startsWith('.')) {
        // CSS 副作用导入由消费侧打包器/vite/client 通配声明处理，不要求 dist 内存在同名源码路径
        if (ref.specifier.endsWith('.css')) continue
        const target = resolve(dirname(file), ref.specifier)
        const candidates = [
          target,
          `${target}.d.ts`,
          `${target}.ts`,
          `${target}.js`,
          join(target, 'index.d.ts'),
          join(target, 'index.js'),
        ]
        if (!candidates.some((candidate) => existsSync(candidate))) {
          errors.push(`${rel}: 相对声明引用无法解析 ${ref.specifier}`)
        }
        continue
      }
      const packageName = ref.specifier.startsWith('@')
        ? ref.specifier.split('/').slice(0, 2).join('/')
        : ref.specifier.split('/')[0]!
      if (!allowedBare.has(packageName)) {
        errors.push(`${rel}: 发布声明引用未声明依赖 ${ref.specifier}`)
      }
    }
  }
  if (options.requiredPublicTypes && options.requiredPublicTypes.length > 0) {
    const publicTypesFile = join(distDir, 'types.d.ts')
    if (!existsSync(publicTypesFile)) {
      errors.push('缺少公开类型声明模块 dist/types.d.ts')
    } else {
      const text = await readFile(publicTypesFile, 'utf-8')
      const refs = collectDeclarationDependencies(publicTypesFile, text)
      if (refs.length > 0) {
        errors.push(
          `dist/types.d.ts 必须自包含，存在模块引用: ${refs.map((r) => r.specifier).join(', ')}`,
        )
      }
      const exported = await collectExportedTypeNames(publicTypesFile)
      for (const name of options.requiredPublicTypes) {
        if (!exported.has(name)) errors.push(`dist/types.d.ts 缺少公开类型导出 ${name}`)
      }
    }
  }
  return errors
}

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

export async function buildPackage(options: BuildOptions): Promise<{ components: number }> {
  const root = resolve(options.root)
  const src = join(root, 'src')
  const dist = join(root, 'dist')
  const manifest = JSON.parse(
    await readFile(join(src, 'generated/manifest.json'), 'utf-8'),
  ) as Manifest
  const components = manifest.components
  const styleGraph = await buildStyleDependencyGraph(root)
  const styleNodeByDir = new Map(styleGraph.components.map((node) => [node.dir, node]))
  const pkgFile = join(root, 'package.json')
  const pkg = JSON.parse(await readFile(pkgFile, 'utf-8')) as Record<string, unknown>
  const internalTypeDeps = ['@fit-internal/theme', '@fit-internal/composables']
  const hasInternalTypeDeps = internalTypeDeps.some((dep) => {
    const devDeps = pkg.devDependencies as Record<string, string> | undefined
    const deps = pkg.dependencies as Record<string, string> | undefined
    return dep in (devDeps ?? {}) || dep in (deps ?? {})
  })
  const needsPublicTypes = manifest.kind === 'ui' && (await hasInternalTypeImports(src))
  const enforceDeclarations = needsPublicTypes || hasInternalTypeDeps
  if (needsPublicTypes) await generatePublicTypesModule(root)

  const iconsDir = join(src, 'icons')
  const icons = existsSync(iconsDir)
    ? (await readdir(iconsDir)).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, ''))
    : []

  const entry: Record<string, string> = {
    index: join(src, 'index.ts'),
    full: join(src, 'full.ts'),
    resolver: join(src, 'resolver/index.ts'),
    vite: join(src, 'vite/index.ts'),
    style: join(src, 'style.ts'),
    theme: join(src, 'theme.ts'),
  }
  for (const c of components) entry[`${c.dir}/index`] = join(src, c.dir, 'index.ts')
  for (const icon of icons) entry[`icons/${icon}`] = join(src, 'icons', `${icon}.ts`)

  // 1) JS 多入口构建：external vue，CSS 不内联进 JS。
  // Vite 8 以 process.env.NODE_ENV 判定 isProduction；调用环境（如 vitest 的 NODE_ENV=test）
  // 会使 plugin-vue 走 dev 分支并向产物注入 __file 构建机绝对路径，必须显式固定 production。
  const prevNodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    await build({
      root,
      configFile: false,
      plugins: [vue()],
      logLevel: 'warn',
      build: {
        outDir: 'dist',
        emptyOutDir: true,
        minify: false,
        cssMinify: false,
        cssCodeSplit: true,
        lib: { entry, formats: ['es'] },
        // ai 包运行时外部化 markdown-it/shiki（ADR-006 §3）；shiki 经源码 dynamic
        // import 消费，外部化后保留 import('shiki') 异步分包语义，禁进首屏依赖图
        rolldownOptions: {
          external:
            manifest.kind === 'ai'
              ? ['vue', /^vue\//, 'markdown-it', /^markdown-it\//, 'shiki', /^shiki\//]
              : ['vue', /^vue\//],
        },
      },
    })
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = prevNodeEnv
  }

  // 2) CSS 确定性产物：theme 单模块（组件 JS 副作用共享引入）、每组件独立 style.css、style.css 汇总全量
  const cssConfig = await resolveConfig({ root, configFile: false }, 'build')
  for (const file of await collectDistCss(dist)) await rm(file)

  const themeFile = join(src, 'style/theme.css')
  const theme = await preprocessCSS(await readFile(themeFile, 'utf-8'), themeFile, cssConfig)
  await writeFile(join(dist, 'theme.css'), theme.code, 'utf-8')

  const componentCss: string[] = []
  for (const c of components) {
    const styleDir = join(src, c.dir, 'style')
    const files = await listCssFiles(styleDir)
    const source = (await Promise.all(files.map((f) => readFile(join(styleDir, f), 'utf-8')))).join(
      '\n',
    )
    const processed = await preprocessCSS(source, join(styleDir, 'index.css'), cssConfig)
    componentCss.push(processed.code)
    await mkdir(join(dist, c.dir), { recursive: true })
    // style.css 仅含组件自身样式；主题经 JS 副作用以共享模块引入，
    // 避免 @import 在每个 CSS 产物内各自内联导致主题重复。
    await writeFile(join(dist, c.dir, 'style.css'), processed.code, 'utf-8')
    // 组件 JS 副作用关联公共主题 + 依赖组件 CSS（依赖在前）+ 自身 CSS（最后）
    const styleNode = styleNodeByDir.get(c.dir)
    if (!styleNode) throw new Error(`样式依赖图缺少组件 ${c.dir}`)
    const cssImports = ["import '../theme.css'"]
    for (const styleDir of styleNode.styles) {
      cssImports.push(
        styleDir === c.dir ? "import './style.css'" : `import '../${styleDir}/style.css'`,
      )
    }
    const header = `${cssImports.join('\n')}\n`
    const jsFile = join(dist, c.dir, 'index.js')
    const js = await readFile(jsFile, 'utf-8')
    const jsBody = js.replace(/^(?:import ['"][^'"]+\.css['"]\n)+/, '')
    await writeFile(jsFile, `${header}${jsBody}`, 'utf-8')
  }
  await writeFile(join(dist, 'style.css'), [theme.code, ...componentCss].join('\n'), 'utf-8')
  await writeFile(
    join(dist, 'style-deps.json'),
    `${JSON.stringify(styleGraph, null, 2)}\n`,
    'utf-8',
  )
  await writeFile(join(dist, 'theme.js'), "import './theme.css'\n", 'utf-8')
  await writeFile(join(dist, 'style.js'), "import './style.css'\n", 'utf-8')
  // full 入口全量语义：关联汇总样式（根入口保持纯 JS 再导出以支持按需摇树）
  const fullFile = join(dist, 'full.js')
  const fullJs = await readFile(fullFile, 'utf-8')
  if (!fullJs.startsWith("import './style.css'")) {
    await writeFile(fullFile, `import './style.css'\n${fullJs}`, 'utf-8')
  }

  // 3) vue-tsc 产出 d.ts（rootDir src → dist）
  const vueTsc = spawnSync(
    process.execPath,
    [join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), '-p', 'tsconfig.build.json'],
    {
      cwd: root,
      encoding: 'utf-8',
      env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
      timeout: 200_000,
    },
  )
  if (vueTsc.error || vueTsc.status !== 0) {
    // .error 覆盖进程未能启动的场景（如 vue-tsc 未安装时 ENOENT），给出可读报错
    throw new Error(
      `vue-tsc 失败${vueTsc.error ? `（${vueTsc.error.message}）` : ''}:\n${vueTsc.stdout}\n${vueTsc.stderr}`,
    )
  }

  // 3.5) 发布声明：内部模块引用改写为包内相对声明，并以 AST 校验依赖
  if (enforceDeclarations) {
    if (needsPublicTypes) {
      const publicTypesFile = join(dist, 'types.d.ts')
      if (!existsSync(publicTypesFile)) {
        throw new Error('vue-tsc 未产出公开类型声明模块 dist/types.d.ts')
      }
      const exportedNames = await collectExportedTypeNames(publicTypesFile)
      await rewritePublishedDeclarations(dist, publicTypesFile, exportedNames)
    }
    const declarationErrors = await validatePublishedDeclarations(root, {
      requiredPublicTypes: needsPublicTypes ? PUBLIC_TYPE_NAMES : [],
    })
    if (declarationErrors.length > 0) {
      throw new Error(`发布声明校验失败:\n${declarationErrors.join('\n')}`)
    }
  }

  // 4) exports 同步生成（dev → src，publishConfig → dist）并校验
  const dev: ExportsMap = {
    '.': './src/index.ts',
    './full': './src/full.ts',
    './resolver': './src/resolver/index.ts',
    './vite': './src/vite/index.ts',
    './style': './src/style.ts',
    './theme': './src/theme.ts',
  }
  const pub: ExportsMap = {
    '.': { types: './dist/index.d.ts', import: './dist/index.js' },
    './full': { types: './dist/full.d.ts', import: './dist/full.js' },
    './resolver': { types: './dist/resolver/index.d.ts', import: './dist/resolver.js' },
    './vite': { types: './dist/vite/index.d.ts', import: './dist/vite.js' },
    './style': './dist/style.css',
    './theme': './dist/theme.css',
  }
  for (const c of components) {
    dev[`./${c.dir}`] = `./src/${c.dir}/index.ts`
    dev[`./${c.dir}/style.css`] = `./src/${c.dir}/style/index.css`
    pub[`./${c.dir}`] = {
      types: `./dist/${c.dir}/index.d.ts`,
      import: `./dist/${c.dir}/index.js`,
    }
    pub[`./${c.dir}/style.css`] = `./dist/${c.dir}/style.css`
  }
  for (const icon of icons) {
    dev[`./icons/${icon}`] = `./src/icons/${icon}.ts`
    pub[`./icons/${icon}`] = {
      types: `./dist/icons/${icon}.d.ts`,
      import: `./dist/icons/${icon}.js`,
    }
  }
  dev['./package.json'] = './package.json'
  pub['./package.json'] = './package.json'

  pkg.exports = dev
  pkg.publishConfig = { ...(pkg.publishConfig as object | undefined), exports: pub }
  // 组件/样式入口 JS/TS 自身带 CSS 副作用导入，必须显式声明，
  // 否则消费侧 rolldown 依据 sideEffects 白名单将其摇掉导致样式丢失。
  pkg.sideEffects = [
    '**/*.css',
    './src/*/index.ts',
    './src/full.ts',
    './src/style.ts',
    './src/theme.ts',
    './dist/*/index.js',
    './dist/full.js',
    './dist/style.js',
    './dist/theme.js',
  ]
  await writeFile(pkgFile, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')

  const errors = await validateExports(root)
  if (errors.length > 0) {
    throw new Error(`exports 校验失败:\n${errors.join('\n')}`)
  }

  return { components: components.length }
}
