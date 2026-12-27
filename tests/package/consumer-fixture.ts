// U05 真实发布包消费夹具基础设施：独立消费项目（仓库外临时缓存目录）、
// 缓存键包含 tarball + 消费清单 + 工具版本、安装失败清理本轮不完整缓存。
// 供 tests/package（declaration/examples/build-probe）与 tests/treeshake（runtime）复用。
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
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { v2Root } from './helpers'

/** 消费项目缓存根目录：默认位于仓库外临时目录，彻底脱离 monorepo 模块解析环境。 */
export const consumerCacheRoot = process.env.FIT_CONSUMER_CACHE_DIR
  ? resolve(process.env.FIT_CONSUMER_CACHE_DIR)
  : resolve(tmpdir(), 'fitui-consumer-cache')

const TOOL_PACKAGES = [
  'typescript',
  'vue-tsc',
  'vite',
  '@vitejs/plugin-vue',
  'vue',
  '@types/node',
] as const

let toolVersionsCache: Record<string, string> | undefined

function readPackageVersion(pkg: string): string {
  const file = resolve(v2Root, 'node_modules', pkg, 'package.json')
  if (!existsSync(file)) {
    throw new Error(`无法读取工具版本：${file} 不存在（请先在工作树根执行 pnpm install）`)
  }
  return (JSON.parse(readFileSync(file, 'utf-8')) as { version: string }).version
}

function readPnpmVersion(): string {
  const result = spawnSync('pnpm', ['--version'], {
    cwd: v2Root,
    encoding: 'utf-8',
    shell: process.platform === 'win32',
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    timeout: 30_000,
  })
  const version = (result.stdout ?? '').trim()
  if (result.status === 0 && version) return version
  const manifest = JSON.parse(readFileSync(resolve(v2Root, 'package.json'), 'utf-8')) as {
    packageManager?: string
  }
  const fallback = manifest.packageManager?.split('@').pop()
  if (!fallback) throw new Error('无法读取 pnpm 版本')
  return fallback
}

/**
 * 消费侧子进程环境：剥离 vitest 注入的 NODE_PATH（指向 monorepo node_modules/.pnpm）
 * 与 VITEST_* 变量，确保独立消费项目无法经环境变量回退解析工作区内部包。
 */
export function consumerEnv(
  extra: Record<string, string> = {},
): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {
    ...process.env,
    LANG: 'en_US.UTF-8',
    LC_ALL: 'en_US.UTF-8',
    ...extra,
  }
  delete env.NODE_PATH
  for (const key of Object.keys(env)) {
    if (key === 'VITEST' || key.startsWith('VITEST_')) delete env[key]
  }
  return env
}

/** 读取真实安装的工具版本（node / pnpm / typescript / vue-tsc / vite / plugin-vue / vue / @types/node）。 */
export function readToolVersions(): Record<string, string> {
  if (toolVersionsCache) return toolVersionsCache
  const versions: Record<string, string> = {
    node: process.version,
    pnpm: readPnpmVersion(),
  }
  for (const pkg of TOOL_PACKAGES) versions[pkg] = readPackageVersion(pkg)
  toolVersionsCache = versions
  return versions
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    )
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

export interface ConsumerDigestInput {
  /** 复制到消费项目根目录的 tarball：目标文件名 -> 源 tgz 绝对路径 */
  tarballs: Record<string, string>
  /** 消费清单（package.json 对象） */
  manifest: Record<string, unknown>
  /** 消费清单静态文件（tsconfig / vite config 等）：相对路径 -> 内容 */
  files: Record<string, string>
  /** 工具版本（node / pnpm / typescript / vue-tsc / vite / plugin-vue / vue） */
  toolVersions: Record<string, string>
}

/** 计算消费夹具缓存键：tarball 内容 + 消费清单 + 工具版本任一变化都会改变摘要。 */
export function computeConsumerDigest(input: ConsumerDigestInput): string {
  const hash = createHash('sha256')
  hash.update('fitui-consumer-fixture-v1\n')
  for (const name of Object.keys(input.tarballs).sort()) {
    const file = input.tarballs[name]
    if (!file) continue
    const digest = createHash('sha256').update(readFileSync(file)).digest('hex')
    hash.update(`tarball:${name}:${digest}\n`)
  }
  hash.update(`manifest:${stableStringify(input.manifest)}\n`)
  for (const path of Object.keys(input.files).sort()) {
    const content = input.files[path] ?? ''
    const digest = createHash('sha256').update(content, 'utf-8').digest('hex')
    hash.update(`file:${path}:${digest}\n`)
  }
  for (const key of Object.keys(input.toolVersions).sort()) {
    hash.update(`tool:${key}:${input.toolVersions[key]}\n`)
  }
  return hash.digest('hex')
}

export interface ConsumerFixtureOptions {
  /** 缓存子目录（场景名） */
  cacheKey: string
  name: string
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  /** 消费清单静态文件（相对消费项目根目录） */
  files: Record<string, string>
  /** 复制到消费项目根目录的 tarball：目标文件名 -> 源 tgz 绝对路径 */
  tarballs: Record<string, string>
  /** 覆盖缓存根目录（测试用） */
  cacheRoot?: string
  installTimeout?: number
  /** 测试注入：替换真实 pnpm install */
  runInstall?: (dir: string, timeout: number) => void
  /** 测试注入：替换真实文件删除（用于模拟清理失败） */
  removePath?: (path: string) => void
}

export interface ConsumerFixture {
  dir: string
  digest: string
}

function defaultRunInstall(dir: string, timeout: number): void {
  const result = spawnSync(
    'pnpm',
    ['install', '--ignore-workspace', '--prefer-offline', '--registry=https://registry.npmjs.org'],
    {
      cwd: dir,
      encoding: 'utf-8',
      shell: process.platform === 'win32',
      env: consumerEnv(),
      timeout,
    },
  )
  if (result.status !== 0) {
    throw new Error(
      `pnpm install 失败（cwd=${dir}，exit ${result.status}）:\n${result.stdout ?? ''}\n${result.stderr ?? ''}`,
    )
  }
}

function defaultRemovePath(path: string): void {
  rmSync(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}

const INSTALL_ARTIFACTS = [
  'node_modules',
  'pnpm-lock.yaml',
  '.install-marker',
  'pnpm-debug.log',
  '.pnpm-debug.log',
] as const

/** 清理安装产物（半残 node_modules / 锁文件 / marker / pnpm 调试日志），返回失败明细。 */
function cleanInstallArtifacts(dir: string, remove: (path: string) => void): string[] {
  const failures: string[] = []
  for (const artifact of INSTALL_ARTIFACTS) {
    try {
      remove(resolve(dir, artifact))
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      failures.push(`${artifact}: ${message}`)
    }
  }
  return failures
}

/** 准备独立消费项目并按缓存键安装；安装失败时清理本轮不完整缓存，下一次调用可干净重装。 */
export function ensureConsumerFixture(options: ConsumerFixtureOptions): ConsumerFixture {
  const root = options.cacheRoot ?? consumerCacheRoot
  const dir = resolve(root, options.cacheKey)
  mkdirSync(dir, { recursive: true })
  const manifest = {
    name: options.name,
    version: '0.0.0',
    private: true,
    type: 'module',
    dependencies: options.dependencies,
    devDependencies: options.devDependencies,
  }
  writeFileSync(resolve(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8')
  for (const [relativePath, content] of Object.entries(options.files)) {
    const file = resolve(dir, relativePath)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content, 'utf-8')
  }
  for (const [name, source] of Object.entries(options.tarballs)) {
    cpSync(source, resolve(dir, name))
  }
  const digest = computeConsumerDigest({
    tarballs: options.tarballs,
    manifest,
    files: options.files,
    toolVersions: readToolVersions(),
  })
  const marker = resolve(dir, '.install-marker')
  const installed =
    existsSync(marker) &&
    readFileSync(marker, 'utf-8') === digest &&
    existsSync(resolve(dir, 'node_modules'))
  if (installed) return { dir, digest }

  const remove = options.removePath ?? defaultRemovePath
  const preCleanFailures = cleanInstallArtifacts(dir, remove)
  if (preCleanFailures.length > 0) {
    throw new Error(`消费夹具缓存清理失败（dir=${dir}）：${preCleanFailures.join('；')}`)
  }
  try {
    ;(options.runInstall ?? defaultRunInstall)(dir, options.installTimeout ?? 200_000)
    if (!existsSync(resolve(dir, 'node_modules'))) {
      throw new Error(`安装完成但未生成 node_modules（dir=${dir}）`)
    }
  } catch (error) {
    const cleanupFailures = cleanInstallArtifacts(dir, remove)
    const installMessage = error instanceof Error ? error.message : String(error)
    if (cleanupFailures.length > 0) {
      throw new Error(
        `消费夹具安装失败且缓存清理失败（dir=${dir}）：${installMessage}；清理失败：${cleanupFailures.join('；')}`,
        { cause: error },
      )
    }
    throw error
  }
  writeFileSync(marker, digest, 'utf-8')
  return { dir, digest }
}

/** 读取目录下全部文本文件（相对路径统一为 `/`），用于复用只读模板目录。 */
export function readDirFiles(root: string, skip: string[] = []): Record<string, string> {
  const files: Record<string, string> = {}
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      const rel = relative(root, full).replaceAll('\\', '/')
      if (entry.isDirectory()) walk(full)
      else if (!skip.includes(rel)) files[rel] = readFileSync(full, 'utf-8')
    }
  }
  walk(root)
  return files
}

/** child 是否位于 parent 目录内（用于断言消费项目脱离仓库）。 */
export function isInside(parent: string, child: string): boolean {
  const rel = relative(resolve(parent), resolve(child))
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}
