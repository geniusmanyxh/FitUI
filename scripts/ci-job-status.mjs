// E01 作业状态记录：把 job 状态与各步骤 outcome/conclusion 写入 gate-logs/ci-<job>-status.log，
// 与各脚本汇总日志（含实际退出码）一起作为失败产物上传。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function parseStepsJson(text) {
  if (!text) return {}
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    return {}
  } catch {
    return {}
  }
}

export function formatJobStatus({ job, status, steps }) {
  const lines = [`job=${job} status=${status}`]
  for (const [name, info] of Object.entries(steps ?? {})) {
    const outcome = info?.outcome || 'unknown'
    const conclusion = info?.conclusion || 'unknown'
    lines.push(`step=${name} outcome=${outcome} conclusion=${conclusion}`)
  }
  return `${lines.join('\n')}\n`
}

export function main(argv = process.argv.slice(2)) {
  const fileArg = argv.find((arg) => arg.startsWith('--file='))
  const job = process.env.FIT_CI_JOB ?? 'unknown'
  const status = process.env.FIT_CI_JOB_STATUS ?? 'unknown'
  const steps = parseStepsJson(process.env.FIT_CI_STEPS_JSON ?? '')
  const file = fileArg
    ? fileArg.slice('--file='.length)
    : (process.env.FIT_CI_STATUS_FILE ?? resolve(root, 'gate-logs', `ci-${job}-status.log`))
  const text = formatJobStatus({ job, status, steps })
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text, 'utf-8')
  console.log(text.trimEnd())
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main())
}
