// E01 变更检测：按变更文件分类，输出 any/code/docs/browser/consumer/perf/full。
// 根测试配置、构建配置、Changesets 配置、工作区配置与 CI 自身变更一律触发 full（全部检查）。
// 纯函数 classifyChanges 供单测；CLI 支持 --files / --stdin / --base / --head / --full / --json / --github-output。
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function globToRegExp(pattern) {
  let out = '^'
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]
    if (ch === '*') {
      if (pattern[i + 1] === '*') {
        if (pattern[i + 2] === '/') {
          out += '(?:.*/)?'
          i += 2
        } else {
          out += '.*'
          i += 1
        }
      } else {
        out += '[^/]*'
      }
    } else if (ch === '?') {
      out += '[^/]'
    } else {
      out += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    }
  }
  out += '$'
  return new RegExp(out)
}

export function matchesPattern(file, pattern) {
  return globToRegExp(pattern).test(file)
}

export const CHANGE_PATTERNS = {
  code: [
    'packages/**',
    'apps/**',
    'internal/**',
    'tests/**',
    'scripts/**',
    '.github/workflows/**',
    '.changeset/**',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.json',
    'vitest.config.ts',
    'playwright.config.ts',
    '.oxlintrc.json',
    '.oxfmtrc.json',
    'commitlint.config.cjs',
    '.husky/**',
  ],
  docs: [
    'docs/**',
    'apps/docs/**',
    'packages/**',
    'internal/**',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.json',
    'scripts/**',
    '.github/workflows/**',
    '*.md',
  ],
  browser: [
    'packages/**',
    'apps/playground/**',
    'apps/docs/**',
    'internal/testing/**',
    'tests/e2e/**',
    'tests/visual/**',
    'tests/accessibility/**',
    'tests/fixtures/**',
    'playwright.config.ts',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'scripts/**',
    '.github/workflows/**',
  ],
  consumer: [
    'packages/**',
    'internal/**',
    'tests/package/**',
    'tests/treeshake/**',
    'tests/consumer/**',
    'tests/fixtures/**',
    'scripts/**',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    '.changeset/**',
    'vitest.config.ts',
    'tsconfig.json',
    '.github/workflows/**',
  ],
  perf: [
    'packages/**',
    'apps/benchmark/**',
    'tests/perf/**',
    'internal/build/**',
    'internal/testing/**',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'scripts/**',
    '.github/workflows/**',
  ],
  full: [
    // 根测试配置
    'vitest.config.ts',
    'playwright.config.ts',
    'tests/**/vitest.config.ts',
    'internal/testing/**',
    // 构建配置
    'internal/build/**',
    'internal/generators/**',
    'internal/config/**',
    'tsconfig.json',
    'packages/*/tsconfig*.json',
    'apps/*/vite.config.*',
    'apps/docs/.vitepress/**',
    'tests/fixtures/*/vite.config.*',
    'tests/fixtures/*/tsconfig*.json',
    // Changesets 配置
    '.changeset/**',
    // 工作区配置
    'pnpm-workspace.yaml',
    'pnpm-lock.yaml',
    'package.json',
    'packages/*/package.json',
    'apps/*/package.json',
    'internal/*/package.json',
    'tests/fixtures/*/package.json',
    // CI 自身与根 lint/format 配置
    '.github/workflows/**',
    'scripts/**',
    '.oxlintrc.json',
    '.oxfmtrc.json',
    'commitlint.config.cjs',
  ],
}

const compiled = Object.fromEntries(
  Object.entries(CHANGE_PATTERNS).map(([category, patterns]) => [
    category,
    patterns.map((pattern) => globToRegExp(pattern)),
  ]),
)

const OUTPUT_KEYS = ['any', 'code', 'docs', 'browser', 'consumer', 'perf', 'full']
const ZERO_SHA = /^0+$/

export function classifyChanges(files, options = {}) {
  const normalized = files
    .map((file) => String(file).replaceAll('\\', '/').replace(/^\.\//, '').trim())
    .filter(Boolean)
  const forcedFull = options.full === true
  const full =
    forcedFull || normalized.some((file) => compiled.full.some((regex) => regex.test(file)))
  if (full) {
    return {
      any: true,
      code: true,
      docs: true,
      browser: true,
      consumer: true,
      perf: true,
      full: true,
    }
  }
  const hit = (category) =>
    normalized.some((file) => compiled[category].some((regex) => regex.test(file)))
  return {
    any: normalized.length > 0,
    code: hit('code'),
    docs: hit('docs'),
    browser: hit('browser'),
    consumer: hit('consumer'),
    perf: hit('perf'),
    full: false,
  }
}

export function resolveChangedFiles({ base, head, cwd = process.cwd(), spawn = spawnSync } = {}) {
  if (!base || !head || ZERO_SHA.test(base) || ZERO_SHA.test(head)) {
    return {
      files: [],
      full: true,
      reason: '缺少基准/目标提交或为零 SHA（新分支/手动触发），按全量变更处理',
    }
  }
  const run = (args) =>
    spawn('git', args, {
      cwd,
      encoding: 'utf-8',
      shell: process.platform === 'win32',
      env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    })
  let result = run(['diff', '--name-only', `${base}...${head}`])
  if (result.status !== 0) result = run(['diff', '--name-only', base, head])
  if (result.status !== 0) {
    return {
      files: [],
      full: true,
      reason: `git diff 失败（exit ${result.status ?? 'null'}）：${(result.stderr ?? '').trim()}`,
    }
  }
  const files = (result.stdout ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  return { files, full: false }
}

export function readGitHubEvent(env = process.env) {
  const eventName = env.GITHUB_EVENT_NAME
  if (!eventName || eventName === 'workflow_dispatch' || eventName === 'schedule') {
    return { full: true, reason: `事件 ${eventName ?? '(本地)'} 按全量变更处理` }
  }
  const eventPath = env.GITHUB_EVENT_PATH
  if (!eventPath || !existsSync(eventPath)) {
    return { full: true, reason: '缺少 GITHUB_EVENT_PATH，按全量变更处理' }
  }
  let event
  try {
    event = JSON.parse(readFileSync(eventPath, 'utf-8'))
  } catch (error) {
    return { full: true, reason: `解析事件负载失败：${String(error?.message ?? error)}` }
  }
  if (eventName === 'pull_request' || eventName === 'pull_request_target') {
    const base = event?.pull_request?.base?.sha
    const head = event?.pull_request?.head?.sha
    if (base && head) return { base, head, full: false }
    return { full: true, reason: 'PR 事件缺少 base/head SHA，按全量变更处理' }
  }
  if (eventName === 'push') {
    const base = event?.before
    const head = event?.after ?? env.GITHUB_SHA
    if (base && head) return { base, head, full: false }
    return { full: true, reason: 'push 事件缺少 before/after SHA，按全量变更处理' }
  }
  return { full: true, reason: `未识别事件 ${eventName}，按全量变更处理` }
}

export function writeGitHubOutput(file, summary) {
  const lines = OUTPUT_KEYS.map((key) => `${key}=${summary[key] ? 'true' : 'false'}`)
  appendFileSync(file, `${lines.join('\n')}\n`, 'utf-8')
}

function parseArgs(argv) {
  const options = {
    files: [],
    filesProvided: false,
    base: null,
    head: null,
    full: false,
    json: false,
    stdin: false,
    githubOutput: null,
    help: false,
  }
  for (const arg of argv) {
    if (arg === '--full') options.full = true
    else if (arg === '--json') options.json = true
    else if (arg === '--stdin') options.stdin = true
    else if (arg === '--help' || arg === '-h') options.help = true
    else if (arg.startsWith('--files=')) {
      options.filesProvided = true
      options.files.push(
        ...arg
          .slice('--files='.length)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      )
    } else if (arg.startsWith('--base=')) options.base = arg.slice('--base='.length)
    else if (arg.startsWith('--head=')) options.head = arg.slice('--head='.length)
    else if (arg.startsWith('--github-output=')) {
      options.githubOutput = arg.slice('--github-output='.length)
    } else throw new Error(`未知参数：${arg}`)
  }
  return options
}

export function main(argv = process.argv.slice(2)) {
  let options
  try {
    options = parseArgs(argv)
  } catch (error) {
    console.error(`[ci-changes] ${error.message}`)
    return 1
  }
  if (options.help) {
    console.log(
      '用法：node scripts/ci-changes.mjs [--files=a,b] [--stdin] [--base=<ref>] [--head=<ref>] [--full] [--json] [--github-output=<file>]',
    )
    return 0
  }
  let files = options.files
  let full = options.full
  let reason = ''
  if (options.stdin) {
    files = readFileSync(0, 'utf-8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  }
  if (!options.filesProvided && !options.stdin && !full) {
    let base = options.base
    let head = options.head
    if (!base && !head) {
      if (process.env.GITHUB_EVENT_NAME) {
        const event = readGitHubEvent(process.env)
        if (event.full) {
          full = true
          reason = event.reason ?? ''
        } else {
          base = event.base
          head = event.head
        }
      } else {
        base = 'HEAD~1'
        head = 'HEAD'
      }
    } else {
      base = base ?? 'HEAD~1'
      head = head ?? 'HEAD'
    }
    if (!full) {
      const resolved = resolveChangedFiles({ base, head, cwd: process.cwd() })
      files = resolved.files
      if (resolved.full) {
        full = true
        reason = resolved.reason ?? ''
      }
    }
  }
  const summary = classifyChanges(files, { full })
  const outputFile = options.githubOutput ?? process.env.GITHUB_OUTPUT ?? null
  if (outputFile) writeGitHubOutput(outputFile, summary)
  if (options.json) {
    console.log(JSON.stringify(summary, null, 2))
  } else {
    const parts = OUTPUT_KEYS.map((key) => `${key}=${summary[key]}`)
    console.log(
      `[ci-changes] files=${files.length} ${parts.join(' ')}${reason ? `（${reason}）` : ''}`,
    )
  }
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main())
}
