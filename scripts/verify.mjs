// FitUI 2.0 串行验证入口（阶段 1 版：P01/P02/P03 已接线）。
// 后续任务按职责扩展命令列表：Q03 追加 test:perf。
// R02：接入 check:api-freeze（公开 API 冻结基线对比）；A09：接入 ai-workspace-example:build；
// R05：接入 migration-example:build；合并后 17→18 步。
// E01：改用共享串行执行器，保留全部 18 步与 pnpm verify 全量验收能力（默认全量串行，
// 支持 --steps= 本地分步验收），汇总日志写入 gate-logs/verify-summary.log（含每步实际退出码），
// 失败以失败步骤的实际退出码退出。
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseStepsArg, runSteps } from './lib/step-runner.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const steps = [
  'lint',
  'format:check',
  'typecheck',
  'check:api-freeze',
  'test:unit',
  'build:ui',
  'build:ai',
  'test:package',
  'test:treeshake',
  'probe:build',
  'playground:build',
  'admin-example:build',
  'ai-workspace-example:build',
  'migration-example:build',
  'docs:build',
  'test:e2e',
  'test:visual',
  'test:a11y',
].map((script) => [script, [script]])

const env = { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' }
const { selected, error } = parseStepsArg(
  process.argv.slice(2),
  steps.map(([label]) => label),
)
if (error) {
  console.error(`[verify] ${error}`)
  process.exit(1)
}
if (selected) {
  console.log(`[verify] 仅执行指定步骤：${[...selected].join(', ')}`)
}
const result = runSteps({ label: 'verify', steps, root, env, selected })
process.exit(result.exitCode)
