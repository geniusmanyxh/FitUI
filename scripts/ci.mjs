// E01 CI 五类流程入口：PR / 集成分支 / 夜间 / 固定设备性能 / 发布候选。
// 全部步骤串行执行（共享消费夹具禁止并发覆盖构建目录）；变更检测输出经 FIT_CI_CHANGES 控制 PR 可选步骤。
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseStepsArg, runSteps } from './lib/step-runner.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const FLOWS = {
  pr: [
    { label: 'lint', args: ['lint'] },
    { label: 'format:check', args: ['format:check'] },
    { label: 'typecheck', args: ['typecheck'] },
    { label: 'test:unit', args: ['test:unit'] },
    { label: 'test:coverage', args: ['test:coverage'] },
    { label: 'build:ui', args: ['build:ui'] },
    { label: 'build:ai', args: ['build:ai'] },
    { label: 'test:package', args: ['test:package'], group: 'consumer' },
    { label: 'test:consumer', args: ['test:consumer'], group: 'consumer' },
    { label: 'test:e2e:smoke', args: ['test:e2e:smoke'], group: 'browser' },
    { label: 'docs:build', args: ['docs:build'], group: 'docs' },
  ],
  integration: [
    { label: 'lint', args: ['lint'] },
    { label: 'format:check', args: ['format:check'] },
    { label: 'typecheck', args: ['typecheck'] },
    { label: 'check:api-freeze', args: ['check:api-freeze'] },
    { label: 'test:unit', args: ['test:unit'] },
    { label: 'test:coverage', args: ['test:coverage'] },
    { label: 'build:ui', args: ['build:ui'] },
    { label: 'build:ai', args: ['build:ai'] },
    { label: 'test:package', args: ['test:package'] },
    { label: 'test:treeshake', args: ['test:treeshake'] },
    { label: 'test:consumer', args: ['test:consumer'] },
    { label: 'probe:build', args: ['probe:build'] },
    { label: 'playground:build', args: ['playground:build'] },
    { label: 'admin-example:build', args: ['admin-example:build'] },
    { label: 'ai-workspace-example:build', args: ['ai-workspace-example:build'] },
    { label: 'migration-example:build', args: ['migration-example:build'] },
    { label: 'docs:build', args: ['docs:build'] },
    { label: 'docs:check:api', args: ['--filter', '@fit-apps/docs', 'check:api'] },
    { label: 'docs:check:coverage', args: ['--filter', '@fit-apps/docs', 'check:coverage'] },
    { label: 'test:e2e:chromium', args: ['test:e2e:chromium'] },
  ],
  nightly: [
    { label: 'test:e2e', args: ['test:e2e'] },
    { label: 'test:visual', args: ['test:visual'] },
    { label: 'test:a11y', args: ['test:a11y'] },
    { label: 'test:consumer:examples', args: ['test:consumer:examples'] },
  ],
  perf: [
    { label: 'test:perf', args: ['test:perf'] },
    {
      label: 'test:perf:scenarios',
      args: ['test:perf:scenarios'],
      optionalScript: true,
      skipReason: 'package.json 未定义 test:perf:scenarios（新增专项场景由 E03 交付）',
    },
  ],
  release: [{ label: 'verify:release', args: ['verify:release'] }],
}

export function readPackageScripts(projectRoot = root) {
  const pkg = JSON.parse(readFileSync(resolve(projectRoot, 'package.json'), 'utf-8'))
  return pkg.scripts ?? {}
}

export function resolveFlowSteps(flow, options = {}) {
  const steps = FLOWS[flow]
  if (!steps) throw new Error(`未知流程：${flow}（可选：${Object.keys(FLOWS).join('、')}）`)
  const pkgScripts = options.pkgScripts ?? readPackageScripts(options.root ?? root)
  const active = []
  const skipped = []
  for (const step of steps) {
    if (step.optionalScript && !pkgScripts[step.label]) {
      skipped.push({ label: step.label, reason: step.skipReason ?? 'package.json 未定义该脚本' })
    } else {
      active.push(step)
    }
  }
  return { steps: active, skipped }
}

export function parseChangesEnv(value) {
  if (value === undefined || value === null || value === '') return null
  let parsed
  try {
    parsed = JSON.parse(value)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const normalized = {}
  for (const [key, raw] of Object.entries(parsed)) {
    if (raw === true || raw === 'true') normalized[key] = true
    else if (raw === false || raw === 'false') normalized[key] = false
    else normalized[key] = Boolean(raw)
  }
  return Object.keys(normalized).length > 0 ? normalized : null
}

export function shouldRunStep(step, changes) {
  if (!changes) return true
  if (!step.group) return true
  if (changes.full === true) return true
  return changes[step.group] === true
}

export function selectFlowSteps(flow, options = {}) {
  const changes = options.changes ?? null
  const resolved = resolveFlowSteps(flow, options)
  const steps = []
  const skipped = [...resolved.skipped]
  for (const step of resolved.steps) {
    if (shouldRunStep(step, changes)) steps.push(step)
    else skipped.push({ label: step.label, reason: `变更检测：${step.group}=false` })
  }
  return { steps, skipped }
}

function parseArgs(argv) {
  const options = { flow: null, changes: null, help: false }
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg.startsWith('--flow=')) options.flow = arg.slice('--flow='.length)
    else if (arg.startsWith('--steps=')) continue
    else if (arg.startsWith('--changes=')) options.changes = arg.slice('--changes='.length)
    else throw new Error(`未知参数：${arg}`)
  }
  return options
}

export function main(argv = process.argv.slice(2)) {
  let options
  try {
    options = parseArgs(argv)
  } catch (error) {
    console.error(`[ci] ${error.message}`)
    return 1
  }
  if (options.help) {
    console.log(
      '用法：node scripts/ci.mjs --flow=<pr|integration|nightly|perf|release> [--steps=a,b] [--changes=<json>]',
    )
    for (const [flow, steps] of Object.entries(FLOWS)) {
      console.log(`  ${flow}: ${steps.map((step) => step.label).join(', ')}`)
    }
    return 0
  }
  if (!options.flow) {
    console.error('[ci] 缺少 --flow（可选：pr、integration、nightly、perf、release）')
    return 1
  }
  if (!FLOWS[options.flow]) {
    console.error(`[ci] 未知流程：${options.flow}（可选：${Object.keys(FLOWS).join('、')}）`)
    return 1
  }
  const changes = parseChangesEnv(options.changes ?? process.env.FIT_CI_CHANGES)
  const { steps, skipped } = selectFlowSteps(options.flow, { changes })
  const { selected, error } = parseStepsArg(
    argv,
    steps.map((step) => step.label),
  )
  if (error) {
    console.error(`[ci:${options.flow}] ${error}`)
    return 1
  }
  for (const item of skipped) console.log(`[ci:${options.flow}] 跳过 ${item.label}：${item.reason}`)
  const env = {
    ...process.env,
    LANG: 'en_US.UTF-8',
    LC_ALL: 'en_US.UTF-8',
    FIT_PLAYGROUND_PORT: process.env.FIT_PLAYGROUND_PORT ?? '5134',
    FIT_TEST_PORT: process.env.FIT_TEST_PORT ?? '5386',
    FIT_GALLERY_TEST_PORT: process.env.FIT_GALLERY_TEST_PORT ?? '5396',
    FIT_CONSUMER_BROWSER_PORT: process.env.FIT_CONSUMER_BROWSER_PORT ?? '5386',
  }
  const result = runSteps({
    label: `ci-${options.flow}`,
    steps,
    root,
    env,
    selected,
    skipped,
    summaryFile: resolve(root, 'gate-logs', `ci-${options.flow}-summary.log`),
  })
  return result.exitCode
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main())
}
