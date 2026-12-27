// E01 Playwright 浏览器与系统依赖安装：严格校验冻结版本 1.66.1（catalog 与已安装版本一致），
// 通过 @fit-internal/testing 的 Playwright CLI 执行 install --with-deps（Linux CI 默认带系统依赖）。
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const FROZEN_PLAYWRIGHT_VERSION = '1.66.1'
export const PLAYWRIGHT_BROWSERS = ['chromium', 'firefox', 'webkit']

export function parseBrowserArg(value = 'all') {
  const raw = String(value ?? '').trim()
  if (!raw) throw new Error('未指定浏览器（可选：chromium、firefox、webkit、all）')
  if (raw === 'all') return [...PLAYWRIGHT_BROWSERS]
  const names = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (names.length === 0) throw new Error('未指定浏览器（可选：chromium、firefox、webkit、all）')
  const result = []
  for (const name of names) {
    if (!PLAYWRIGHT_BROWSERS.includes(name)) {
      throw new Error(`未知浏览器：${name}（可选：chromium、firefox、webkit、all）`)
    }
    if (!result.includes(name)) result.push(name)
  }
  return result
}

export function readCatalogPlaywrightVersion(projectRoot = root) {
  const text = readFileSync(resolve(projectRoot, 'pnpm-workspace.yaml'), 'utf-8')
  const match = text.match(/^\s*['"]?@playwright\/test['"]?:\s*['"]?([^\s'"]+)['"]?\s*$/m)
  return match?.[1] ?? null
}

export function resolveInstalledPlaywrightVersion(projectRoot = root) {
  const require = createRequire(resolve(projectRoot, 'internal/testing/package.json'))
  const pkgPath = require.resolve('@playwright/test/package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
  return typeof pkg.version === 'string' ? pkg.version : null
}

export function buildInstallArgs({ browsers, withDeps }) {
  return [
    '--filter',
    '@fit-internal/testing',
    'exec',
    'playwright',
    'install',
    ...(withDeps ? ['--with-deps'] : []),
    ...browsers,
  ]
}

export function verifyFrozenVersion(projectRoot = root) {
  const errors = []
  let catalog = null
  let installed = null
  try {
    catalog = readCatalogPlaywrightVersion(projectRoot)
  } catch (error) {
    errors.push(`读取 catalog 失败：${String(error?.message ?? error)}`)
  }
  try {
    installed = resolveInstalledPlaywrightVersion(projectRoot)
  } catch (error) {
    errors.push(`读取已安装版本失败：${String(error?.message ?? error)}`)
  }
  if (catalog !== FROZEN_PLAYWRIGHT_VERSION) {
    errors.push(
      `pnpm-workspace.yaml catalog @playwright/test=${catalog ?? '(缺失)'}，期望冻结版本 ${FROZEN_PLAYWRIGHT_VERSION}`,
    )
  }
  if (installed !== FROZEN_PLAYWRIGHT_VERSION) {
    errors.push(
      `已安装 @playwright/test=${installed ?? '(缺失)'}，期望冻结版本 ${FROZEN_PLAYWRIGHT_VERSION}`,
    )
  }
  return { catalog, installed, frozen: FROZEN_PLAYWRIGHT_VERSION, ok: errors.length === 0, errors }
}

function parseArgs(argv) {
  const options = { browsers: 'all', check: false, dryRun: false, withDeps: null, help: false }
  for (const arg of argv) {
    if (arg === '--check') options.check = true
    else if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--with-deps') options.withDeps = true
    else if (arg === '--no-deps') options.withDeps = false
    else if (arg === '--help' || arg === '-h') options.help = true
    else if (arg.startsWith('--browsers=')) options.browsers = arg.slice('--browsers='.length)
    else throw new Error(`未知参数：${arg}`)
  }
  return options
}

export function main(argv = process.argv.slice(2)) {
  let options
  try {
    options = parseArgs(argv)
  } catch (error) {
    console.error(`[ci-playwright] ${error.message}`)
    return 1
  }
  if (options.help) {
    console.log(
      '用法：node scripts/ci-playwright.mjs [--browsers=chromium|all|chromium,firefox,webkit] [--check] [--dry-run] [--with-deps|--no-deps]',
    )
    return 0
  }
  let browsers
  try {
    browsers = parseBrowserArg(options.browsers)
  } catch (error) {
    console.error(`[ci-playwright] ${error.message}`)
    return 1
  }
  const version = verifyFrozenVersion(root)
  if (!version.ok) {
    for (const message of version.errors) console.error(`[ci-playwright] ${message}`)
    return 1
  }
  const withDeps = options.withDeps ?? process.platform === 'linux'
  const args = buildInstallArgs({ browsers, withDeps })
  const commandLine = `pnpm ${args.join(' ')}`
  if (options.check) {
    console.log(
      `[ci-playwright] Playwright ${version.installed}（冻结版本 ${FROZEN_PLAYWRIGHT_VERSION}，catalog ${version.catalog}）`,
    )
    return 0
  }
  if (options.dryRun) {
    console.log(`[ci-playwright] 将执行：${commandLine}`)
    return 0
  }
  console.log(
    `[ci-playwright] 安装 Playwright ${version.installed} 浏览器：${browsers.join(' ')}（${withDeps ? '含系统依赖 --with-deps' : '不含系统依赖'}）`,
  )
  const result = spawnSync('pnpm', args, {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
  })
  const exitCode = typeof result.status === 'number' ? result.status : 1
  const logFile = resolve(root, 'gate-logs/ci-playwright.log')
  mkdirSync(dirname(logFile), { recursive: true })
  writeFileSync(
    logFile,
    [
      `version=${version.installed}`,
      `browsers=${browsers.join(',')}`,
      `withDeps=${withDeps}`,
      `command=${commandLine}`,
      `exit=${exitCode}`,
      '',
    ].join('\n'),
    'utf-8',
  )
  if (exitCode !== 0) console.error(`[ci-playwright] 安装失败（exit ${exitCode}）：${commandLine}`)
  return exitCode
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main())
}
