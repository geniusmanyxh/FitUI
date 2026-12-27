// FitUI 2.0 Alpha.2 发布候选串行验收入口（U05）：
// 原有 verify 全部门禁 + 覆盖率 + 真实发布包消费验证 + 文档检查 + 性能验收。
// 全部步骤串行执行（共享消费夹具禁止并发覆盖构建目录）；任一步失败立即以非零退出码结束。
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const steps = [
  ['lint', ['lint']],
  ['format:check', ['format:check']],
  ['typecheck', ['typecheck']],
  ['test:unit', ['test:unit']],
  ['test:coverage', ['test:coverage']],
  ['build:ui', ['build:ui']],
  ['build:ai', ['build:ai']],
  ['test:package', ['test:package']],
  ['test:treeshake', ['test:treeshake']],
  ['test:consumer', ['test:consumer']],
  ['probe:build', ['probe:build']],
  ['playground:build', ['playground:build']],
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
  FIT_PLAYGROUND_PORT: process.env.FIT_PLAYGROUND_PORT ?? '5133',
  FIT_TEST_PORT: process.env.FIT_TEST_PORT ?? '5385',
  FIT_GALLERY_TEST_PORT: process.env.FIT_GALLERY_TEST_PORT ?? '5395',
  FIT_CONSUMER_BROWSER_PORT: process.env.FIT_CONSUMER_BROWSER_PORT ?? '5385',
}

// 可选 --steps=lint,format:check,... 仅执行指定步骤（本地分步验收用；默认执行全部步骤）。
const stepsArg = process.argv.find((arg) => arg.startsWith('--steps='))
const selected = stepsArg
  ? new Set(
      stepsArg
        .slice('--steps='.length)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    )
  : null
if (selected) {
  const known = new Set(steps.map(([label]) => label))
  const unknown = [...selected].filter((label) => !known.has(label))
  if (unknown.length > 0 || selected.size === 0) {
    console.error(`[verify:release] 未知或空的 --steps：${unknown.join(', ') || '(empty)'}`)
    process.exit(1)
  }
  console.log(`[verify:release] 仅执行指定步骤：${[...selected].join(', ')}`)
}
const activeSteps = selected ? steps.filter(([label]) => selected.has(label)) : steps
const results = []

for (const [label, args] of activeSteps) {
  console.log(`\n=== verify:release: pnpm ${args.join(' ')} ===`)
  const r = spawnSync('pnpm', args, {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  const ok = r.status === 0
  results.push([label, ok])
  if (!ok) {
    console.error(`\n[verify:release] 失败：pnpm ${args.join(' ')}（exit ${r.status}）`)
    break
  }
}

console.log('\n=== verify:release 汇总 ===')
for (const [label] of steps) {
  const result = results.find(([name]) => name === label)
  if (result) console.log(`${result[1] ? 'PASS' : 'FAIL'}  ${label}`)
  else if (!selected) console.log(`SKIP  ${label}`)
}
const failed = results.some(([, ok]) => !ok) || results.length < activeSteps.length
process.exit(failed ? 1 : 0)
