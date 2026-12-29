// 串行步骤执行器：verify / verify-release / ci 流程共用。
// 逐步记录实际退出码与耗时，写汇总日志（gate-logs/<label>-summary.log）；
// 任一步失败立即停止，并以失败步骤的实际退出码退出（不吞掉真实退出码）。
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

export function normalizeStep(step) {
  if (Array.isArray(step)) return { label: step[0], args: step[1] }
  return step
}

export function parseStepsArg(argv, knownLabels) {
  const arg = argv.find((item) => item.startsWith('--steps='))
  if (!arg) return { selected: null, error: null }
  const labels = arg
    .slice('--steps='.length)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const known = new Set(knownLabels)
  const unknown = labels.filter((label) => !known.has(label))
  if (labels.length === 0 || unknown.length > 0) {
    return {
      selected: null,
      error: `未知或空的 --steps：${unknown.join(', ') || '(empty)'}`,
    }
  }
  return { selected: new Set(labels), error: null }
}

export function resolveExitCode(results, activeCount) {
  const failed = results.find((item) => item.status !== 0)
  if (failed) {
    return typeof failed.status === 'number' && failed.status !== 0 ? failed.status : 1
  }
  if (results.length < activeCount) return 1
  return 0
}

export function formatSummary({ label, steps, results, selected, skipped = [], exitCode }) {
  const lines = [`=== ${label} 汇总 ===`]
  const resultByLabel = new Map(results.map((item) => [item.label, item]))
  const skippedByLabel = new Map(skipped.map((item) => [item.label, item.reason]))
  for (const raw of steps) {
    const step = normalizeStep(raw)
    const result = resultByLabel.get(step.label)
    if (result) {
      const status = result.status === 0 ? 'PASS' : 'FAIL'
      const exit =
        result.status === null || result.status === undefined ? 'null' : String(result.status)
      const extra = result.error ? ` error=${result.error}` : ''
      lines.push(`${status}  ${step.label} exit=${exit} duration=${result.durationMs}ms${extra}`)
    } else if (skippedByLabel.has(step.label)) {
      lines.push(`SKIP  ${step.label}（${skippedByLabel.get(step.label)}）`)
    } else if (selected && !selected.has(step.label)) {
      lines.push(`SKIP  ${step.label}（未选中）`)
    } else {
      lines.push(`SKIP  ${step.label}（未执行）`)
    }
  }
  lines.push(`overall exit=${exitCode}`)
  return `${lines.join('\n')}\n`
}

export function runSteps(options) {
  const {
    label,
    steps,
    root,
    env = process.env,
    selected = null,
    skipped = [],
    spawn = spawnSync,
    logger = console,
    command = 'pnpm',
    shell = process.platform === 'win32',
  } = options
  const safeLabel = label.replace(/[^a-zA-Z0-9._-]+/g, '-')
  const summaryFile =
    options.summaryFile === undefined
      ? resolve(root, 'gate-logs', `${safeLabel}-summary.log`)
      : options.summaryFile
  const normalized = steps.map(normalizeStep)
  const active = selected ? normalized.filter((step) => selected.has(step.label)) : normalized
  const results = []
  for (const step of active) {
    logger.log(`\n=== ${label}: ${command} ${step.args.join(' ')} ===`)
    const started = Date.now()
    let outcome
    try {
      outcome = spawn(command, step.args, { cwd: root, env, stdio: 'inherit', shell })
    } catch (error) {
      outcome = { status: null, signal: null, error }
    }
    const durationMs = Date.now() - started
    const status = typeof outcome?.status === 'number' ? outcome.status : null
    const error = outcome?.error ? String(outcome.error.message ?? outcome.error) : undefined
    results.push({
      label: step.label,
      args: step.args,
      status,
      signal: outcome?.signal ?? null,
      error,
      durationMs,
    })
    if (status !== 0) {
      logger.error(
        `\n[${label}] 失败：${command} ${step.args.join(' ')}（exit ${status ?? 'null'}）`,
      )
      break
    }
  }
  const exitCode = resolveExitCode(results, active.length)
  const summary = formatSummary({ label, steps: normalized, results, selected, skipped, exitCode })
  if (summaryFile) {
    mkdirSync(dirname(summaryFile), { recursive: true })
    writeFileSync(summaryFile, summary, 'utf-8')
  }
  logger.log(`\n${summary}`)
  return { ok: exitCode === 0, exitCode, results, summary }
}
