// FitUI 2.0 串行验证入口（阶段 1 版：P01/P02/P03 已接线）。
// 后续任务按职责扩展命令列表：Q03 追加 test:perf。
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const steps = [
  'lint',
  'format:check',
  'typecheck',
  'test:unit',
  'build:ui',
  'build:ai',
  'test:package',
  'test:treeshake',
  'probe:build',
  'playground:build',
  'docs:build',
  'test:e2e',
  'test:visual',
  'test:a11y',
]

const env = { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' }
const results = []

for (const script of steps) {
  console.log(`\n=== verify: pnpm ${script} ===`)
  const r = spawnSync('pnpm', [script], {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  const ok = r.status === 0
  results.push([script, ok])
  if (!ok) {
    console.error(`\n[verify] 失败：pnpm ${script}（exit ${r.status}）`)
    break
  }
}

console.log('\n=== verify 汇总 ===')
for (const [script, ok] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${script}`)
const failed = results.some(([, ok]) => !ok) || results.length < steps.length
process.exit(failed ? 1 : 0)
