// FitUI 2.0 Alpha.2 发布候选串行验收入口（U05）：
// 原有 verify 全部门禁 + 覆盖率 + 真实发布包消费验证 + 文档检查 + 性能验收。
// 全部步骤串行执行（共享消费夹具禁止并发覆盖构建目录）；任一步失败立即以非零退出码结束。
// R02：接入 check:api-freeze（公开 API 冻结基线对比）；A09：接入 ai-workspace-example:build；
// R05：接入 migration-example:build；合并后 22→23 步。
// E01：改用共享串行执行器，保留全部 23 步与 --steps= 分步能力，汇总日志写入
// gate-logs/verify-release-summary.log（含每步实际退出码），失败以失败步骤实际退出码退出。
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseStepsArg, runSteps } from './lib/step-runner.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const steps = [
  ['lint', ['lint']],
  ['format:check', ['format:check']],
  ['typecheck', ['typecheck']],
  ['check:api-freeze', ['check:api-freeze']],
  ['test:unit', ['test:unit']],
  ['test:coverage', ['test:coverage']],
  ['build:ui', ['build:ui']],
  ['build:ai', ['build:ai']],
  ['test:package', ['test:package']],
  ['test:treeshake', ['test:treeshake']],
  ['test:consumer', ['test:consumer']],
  ['probe:build', ['probe:build']],
  ['playground:build', ['playground:build']],
  ['admin-example:build', ['admin-example:build']],
  ['ai-workspace-example:build', ['ai-workspace-example:build']],
  ['migration-example:build', ['migration-example:build']],
  ['docs:build', ['docs:build']],
  ['docs:check:api', ['--filter', '@fit-apps/docs', 'check:api']],
  ['docs:check:coverage', ['--filter', '@fit-apps/docs', 'check:coverage']],
  ['test:perf', ['test:perf']],
  ['test:e2e', ['test:e2e']],
  ['test:visual', ['test:visual']],
  ['test:a11y', ['test:a11y']],
]

const env = {
  ...process.env,
  LANG: 'en_US.UTF-8',
  LC_ALL: 'en_US.UTF-8',
  FIT_PLAYGROUND_PORT: process.env.FIT_PLAYGROUND_PORT ?? '5134',
  FIT_TEST_PORT: process.env.FIT_TEST_PORT ?? '5386',
  FIT_GALLERY_TEST_PORT: process.env.FIT_GALLERY_TEST_PORT ?? '5396',
  FIT_CONSUMER_BROWSER_PORT: process.env.FIT_CONSUMER_BROWSER_PORT ?? '5386',
}

const { selected, error } = parseStepsArg(
  process.argv.slice(2),
  steps.map(([label]) => label),
)
if (error) {
  console.error(`[verify:release] ${error}`)
  process.exit(1)
}
if (selected) {
  console.log(`[verify:release] 仅执行指定步骤：${[...selected].join(', ')}`)
}
const result = runSteps({ label: 'verify:release', steps, root, env, selected })
process.exit(result.exitCode)
