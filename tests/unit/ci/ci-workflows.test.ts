// E01 CI 工作流与配置验收单测：YAML 本地解析校验、触发分支、五类流程、
// Playwright 1.66.1 安装与系统依赖、Changesets baseBranch、失败产物与串行约束。
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runCli, v2Root } from '../../package/helpers'

const require = createRequire(import.meta.url)
const changesetsRequire = createRequire(require.resolve('@changesets/cli/package.json'))
const yaml = changesetsRequire('yaml') as { parse(text: string): unknown }

interface WorkflowStep {
  uses?: string
  run?: string
  name?: string
  id?: string
  if?: string
  with?: Record<string, unknown>
  env?: Record<string, unknown>
  'continue-on-error'?: boolean
}

interface WorkflowJob {
  name?: string
  needs?: string | string[]
  if?: string
  'runs-on'?: unknown
  steps?: WorkflowStep[]
  outputs?: Record<string, string>
  strategy?: unknown
}

interface Workflow {
  name?: string
  on?: Record<string, unknown>
  jobs?: Record<string, WorkflowJob>
  env?: Record<string, unknown>
}

function readWorkflow(file: string): Workflow {
  const text = readFileSync(resolve(v2Root, '.github/workflows', file), 'utf-8')
  return yaml.parse(text) as Workflow
}

function triggers(workflow: Workflow): Record<string, unknown> {
  return workflow.on ?? {}
}

function branches(trigger: unknown): string[] {
  if (!trigger || typeof trigger !== 'object') return []
  const value = (trigger as { branches?: unknown }).branches
  return Array.isArray(value) ? value.map(String) : []
}

function tags(trigger: unknown): string[] {
  if (!trigger || typeof trigger !== 'object') return []
  const value = (trigger as { tags?: unknown }).tags
  return Array.isArray(value) ? value.map(String) : []
}

function jobSteps(job: WorkflowJob | undefined): WorkflowStep[] {
  return job?.steps ?? []
}

function stepByRun(steps: WorkflowStep[], needle: string): WorkflowStep | undefined {
  return steps.find((step) => typeof step.run === 'string' && step.run.includes(needle))
}

function uploadStep(steps: WorkflowStep[]): WorkflowStep | undefined {
  return steps.find((step) => step.uses === 'actions/upload-artifact@v4')
}

function pathText(step: WorkflowStep | undefined): string {
  const value = step?.with?.path
  return typeof value === 'string' ? value : ''
}

function needsList(job: WorkflowJob | undefined): string[] {
  if (!job?.needs) return []
  return Array.isArray(job.needs) ? job.needs : [job.needs]
}

const workflowFiles = ['fit2-ci.yml', 'fit2-nightly.yml', 'fit2-perf.yml', 'fit2-release.yml']

describe('CI 工作流 YAML 与触发', () => {
  it('所有 workflow YAML 可本地解析且包含 name/on/jobs', () => {
    for (const file of workflowFiles) {
      const workflow = readWorkflow(file)
      expect(workflow.name, file).toBeTruthy()
      expect(workflow.on, file).toBeTruthy()
      expect(Object.keys(workflow.jobs ?? {}).length, file).toBeGreaterThan(0)
    }
  })

  it('fit2-ci.yml 触发覆盖 dev-vite8、fit2/** 与相关 PR，并支持手动触发', () => {
    const workflow = readWorkflow('fit2-ci.yml')
    const on = triggers(workflow)
    expect(branches(on.push)).toEqual(expect.arrayContaining(['dev-vite8', 'fit2/**']))
    expect(branches(on.pull_request)).toEqual(expect.arrayContaining(['dev-vite8', 'fit2/**']))
    expect(on.workflow_dispatch).toBeDefined()
  })

  it('fit2-ci.yml 包含变更检测、PR 检查与集成分支检查', () => {
    const workflow = readWorkflow('fit2-ci.yml')
    const jobs = workflow.jobs ?? {}
    expect(Object.keys(jobs)).toEqual(
      expect.arrayContaining(['changes', 'pr-check', 'integration-check']),
    )

    const changes = jobs.changes
    expect(changes?.outputs).toEqual(
      expect.objectContaining({
        any: expect.any(String),
        code: expect.any(String),
        docs: expect.any(String),
        browser: expect.any(String),
        consumer: expect.any(String),
        perf: expect.any(String),
        full: expect.any(String),
      }),
    )
    expect(stepByRun(jobSteps(changes), 'node scripts/ci-changes.mjs')).toBeDefined()

    const pr = jobs['pr-check']
    expect(needsList(pr)).toContain('changes')
    expect(pr?.if).toContain('needs.changes.outputs.any')
    const prSteps = jobSteps(pr)
    const prFlow = stepByRun(prSteps, 'node scripts/ci.mjs --flow=pr')
    expect(prFlow).toBeDefined()
    expect(JSON.stringify(prFlow?.env)).toContain('needs.changes.outputs')
    const prPlaywright = stepByRun(prSteps, 'node scripts/ci-playwright.mjs')
    expect(prPlaywright?.run).toContain('--browsers=chromium')
    expect(prPlaywright?.run).toContain('--with-deps')
    expect(prSteps.indexOf(prPlaywright as WorkflowStep)).toBeLessThan(
      prSteps.indexOf(prFlow as WorkflowStep),
    )
    const prUpload = uploadStep(prSteps)
    expect(prUpload?.if).toBe('always()')
    expect(pathText(prUpload)).toContain('test-results/')
    expect(pathText(prUpload)).toContain('playwright-report/')
    expect(pathText(prUpload)).toContain('coverage/')
    expect(pathText(prUpload)).toContain('gate-logs/')
    expect(pathText(prUpload)).toContain('node_modules/.cache/u05-consumer-browser/')
    expect(pathText(prUpload)).toContain('node_modules/.cache/u02-style-browser/')
    expect(prUpload?.with?.['include-hidden-files']).toBe(true)
    expect(prUpload?.with?.['retention-days']).toBeGreaterThan(0)

    const integration = jobs['integration-check']
    expect(needsList(integration)).toContain('changes')
    expect(integration?.if).toContain('needs.changes.outputs.code')
    expect(integration?.if).toContain('needs.changes.outputs.full')
    const integrationSteps = jobSteps(integration)
    const integrationFlow = stepByRun(integrationSteps, 'node scripts/ci.mjs --flow=integration')
    expect(integrationFlow).toBeDefined()
    const integrationPlaywright = stepByRun(integrationSteps, 'node scripts/ci-playwright.mjs')
    expect(integrationPlaywright?.run).toContain('--browsers=chromium')
    expect(integrationPlaywright?.run).toContain('--with-deps')
    expect(integrationSteps.indexOf(integrationPlaywright as WorkflowStep)).toBeLessThan(
      integrationSteps.indexOf(integrationFlow as WorkflowStep),
    )
    const integrationUpload = uploadStep(integrationSteps)
    expect(integrationUpload?.if).toBe('always()')
    expect(pathText(integrationUpload)).toContain('test-results/')
    expect(pathText(integrationUpload)).toContain('playwright-report/')
    expect(pathText(integrationUpload)).toContain('gate-logs/')
    expect(pathText(integrationUpload)).toContain('apps/benchmark/results/')
  })

  it('夜间/性能/发布候选 workflow 覆盖对应流程与触发', () => {
    const nightly = readWorkflow('fit2-nightly.yml')
    const nightlyOn = triggers(nightly)
    expect(Array.isArray(nightlyOn.schedule)).toBe(true)
    expect(nightlyOn.workflow_dispatch).toBeDefined()
    const nightlyJob = nightly.jobs?.nightly
    const nightlySteps = jobSteps(nightlyJob)
    expect(stepByRun(nightlySteps, 'node scripts/ci.mjs --flow=nightly')).toBeDefined()
    const nightlyPlaywright = stepByRun(nightlySteps, 'node scripts/ci-playwright.mjs')
    expect(nightlyPlaywright?.run).toContain('--browsers=all')
    expect(nightlyPlaywright?.run).toContain('--with-deps')
    expect(pathText(uploadStep(nightlySteps))).toContain('test-results/')
    expect(pathText(uploadStep(nightlySteps))).toContain('playwright-report/')
    expect(pathText(uploadStep(nightlySteps))).toContain('gate-logs/')

    const perf = readWorkflow('fit2-perf.yml')
    const perfOn = triggers(perf)
    expect(Array.isArray(perfOn.schedule)).toBe(true)
    expect(perfOn.workflow_dispatch).toBeDefined()
    expect(branches(perfOn.push)).toContain('dev-vite8')
    const perfJob = perf.jobs?.perf
    expect(String(perfJob?.['runs-on'])).toMatch(/fitui-perf|FIT_PERF_RUNNER/)
    const perfSteps = jobSteps(perfJob)
    expect(stepByRun(perfSteps, 'node scripts/ci.mjs --flow=perf')).toBeDefined()
    const perfPlaywright = stepByRun(perfSteps, 'node scripts/ci-playwright.mjs')
    expect(perfPlaywright?.run).toContain('--browsers=chromium')
    expect(perfPlaywright?.run).toContain('--with-deps')
    expect(pathText(uploadStep(perfSteps))).toContain('apps/benchmark/results/')
    expect(pathText(uploadStep(perfSteps))).toContain('gate-logs/')

    const release = readWorkflow('fit2-release.yml')
    const releaseOn = triggers(release)
    expect(releaseOn.workflow_dispatch).toBeDefined()
    expect(tags(releaseOn.push)).toEqual(
      expect.arrayContaining(['v*', '@geniusmanyxh/fit-ui@*', '@geniusmanyxh/fit-ai@*']),
    )
    const releaseJob = release.jobs?.['release-candidate']
    const releaseSteps = jobSteps(releaseJob)
    expect(stepByRun(releaseSteps, 'node scripts/ci.mjs --flow=release')).toBeDefined()
    const releasePlaywright = stepByRun(releaseSteps, 'node scripts/ci-playwright.mjs')
    expect(releasePlaywright?.run).toContain('--browsers=all')
    expect(releasePlaywright?.run).toContain('--with-deps')
    const releaseUpload = uploadStep(releaseSteps)
    expect(pathText(releaseUpload)).toContain('test-results/')
    expect(pathText(releaseUpload)).toContain('playwright-report/')
    expect(pathText(releaseUpload)).toContain('coverage/')
    expect(pathText(releaseUpload)).toContain('gate-logs/')
    expect(pathText(releaseUpload)).toContain('apps/benchmark/results/')
  })
})

describe('Playwright 冻结版本、Changesets 与根命令', () => {
  it('Playwright 安装使用冻结版本 1.66.1 与系统依赖（--with-deps）', () => {
    const script = readFileSync(resolve(v2Root, 'scripts/ci-playwright.mjs'), 'utf-8')
    expect(script).toContain('1.66.1')
    expect(script).toContain('--with-deps')
    expect(script).toContain('@fit-internal/testing')
    const workspace = readFileSync(resolve(v2Root, 'pnpm-workspace.yaml'), 'utf-8')
    expect(workspace).toMatch(/['"]?@playwright\/test['"]?:\s*1\.66\.1/)
    for (const file of workflowFiles) {
      const text = readFileSync(resolve(v2Root, '.github/workflows', file), 'utf-8')
      expect(text, file).not.toContain('npx playwright')
      expect(text, file).not.toContain('playwright@latest')
    }
  })

  it('Changesets baseBranch 统一为 dev-vite8', () => {
    const config = JSON.parse(readFileSync(resolve(v2Root, '.changeset/config.json'), 'utf-8')) as {
      baseBranch?: string
    }
    expect(config.baseBranch).toBe('dev-vite8')
  })

  it('根命令保留 verify / verify:release 并新增 CI 脚本', () => {
    const pkg = JSON.parse(readFileSync(resolve(v2Root, 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>
    }
    expect(pkg.scripts.verify).toBe('node scripts/verify.mjs')
    expect(pkg.scripts['verify:release']).toBe('node scripts/verify-release.mjs')
    expect(pkg.scripts['test:e2e:smoke']).toContain('smoke.spec.ts')
    expect(pkg.scripts['test:e2e:smoke']).toContain('chromium-desktop-1440')
    expect(pkg.scripts['test:e2e:chromium']).toContain('--project=chromium-*')
    expect(pkg.scripts['ci:changes']).toBe('node scripts/ci-changes.mjs')
    expect(pkg.scripts['ci:playwright']).toBe('node scripts/ci-playwright.mjs')
    expect(pkg.scripts['ci:flow']).toBe('node scripts/ci.mjs')
    expect(pkg.scripts['check:api-freeze']).toBe('node scripts/check-api-freeze.mjs')
    expect(pkg.scripts['admin-example:dev']).toBe('pnpm --filter @fit-apps/admin-example dev')
    expect(pkg.scripts['admin-example:build']).toBe('pnpm --filter @fit-apps/admin-example build')
    expect(pkg.scripts['ai-workspace-example:dev']).toBe(
      'pnpm --filter @fit-apps/ai-workspace-example dev',
    )
    expect(pkg.scripts['ai-workspace-example:build']).toBe(
      'pnpm --filter @fit-apps/ai-workspace-example build',
    )
    expect(pkg.scripts['migration-example:dev']).toBe(
      'pnpm --filter @fit-apps/migration-example dev',
    )
    expect(pkg.scripts['migration-example:build']).toBe(
      'pnpm --filter @fit-apps/migration-example build',
    )
    const verify = readFileSync(resolve(v2Root, 'scripts/verify.mjs'), 'utf-8')
    for (const step of [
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
    ]) {
      expect(verify, `verify 缺少步骤 ${step}`).toContain(step)
    }
    const verifyStepBlock = verify.match(/const steps = \[([\s\S]*?)\]\.map/)?.[1] ?? ''
    const verifyLabels = [...verifyStepBlock.matchAll(/'([^']+)'/g)].map((match) => match[1])
    expect(verifyLabels).toHaveLength(18)
    expect(verifyLabels).toContain('check:api-freeze')
    expect(verifyLabels).toContain('ai-workspace-example:build')
    expect(verifyLabels).toContain('migration-example:build')
    expect(verifyLabels.indexOf('check:api-freeze')).toBeLessThan(verifyLabels.indexOf('test:unit'))
    expect(verifyLabels.indexOf('admin-example:build')).toBeLessThan(
      verifyLabels.indexOf('ai-workspace-example:build'),
    )
    expect(verifyLabels.indexOf('ai-workspace-example:build')).toBeLessThan(
      verifyLabels.indexOf('migration-example:build'),
    )
    expect(verifyLabels.indexOf('migration-example:build')).toBeLessThan(
      verifyLabels.indexOf('docs:build'),
    )
  })

  it('verify / verify-release / ci 流程保留 --steps 校验（未知步骤非零退出）', () => {
    const verify = runCli('scripts/verify.mjs', ['--steps=unknown'])
    expect(verify.status).toBe(1)
    expect(verify.stderr).toContain('未知或空的 --steps')
    const release = runCli('scripts/verify-release.mjs', ['--steps=unknown'])
    expect(release.status).toBe(1)
    expect(release.stderr).toContain('未知或空的 --steps')
    const flow = runCli('scripts/ci.mjs', ['--flow=pr', '--steps=unknown'])
    expect(flow.status).toBe(1)
    expect(flow.stderr).toContain('未知或空的 --steps')
  })
})

describe('失败产物与串行约束', () => {
  it('每个执行 CI 流程的 job 都保留状态日志与失败产物（报告/截图/trace/退出码）', () => {
    for (const file of workflowFiles) {
      const workflow = readWorkflow(file)
      for (const [jobName, job] of Object.entries(workflow.jobs ?? {})) {
        const steps = jobSteps(job)
        const flowStep = stepByRun(steps, 'node scripts/ci.mjs')
        if (!flowStep) continue
        const statusStep = stepByRun(steps, 'node scripts/ci-job-status.mjs')
        expect(statusStep, `${file}:${jobName}`).toBeDefined()
        expect(statusStep?.if, `${file}:${jobName}`).toBe('always()')
        expect(JSON.stringify(statusStep?.env), `${file}:${jobName}`).toContain('job.status')
        const upload = uploadStep(steps)
        expect(upload, `${file}:${jobName}`).toBeDefined()
        expect(upload?.if, `${file}:${jobName}`).toBe('always()')
        expect(upload?.with?.['if-no-files-found'], `${file}:${jobName}`).toBe('ignore')
        expect(pathText(upload), `${file}:${jobName}`).toContain('gate-logs/')
        expect(
          steps.some((step) => step['continue-on-error'] === true),
          `${file}:${jobName}`,
        ).toBe(false)
      }
    }
  })

  it('共享消费夹具任务串行：无 matrix 并发、执行器串行、消费 vitest 单 worker', () => {
    for (const file of workflowFiles) {
      const workflow = readWorkflow(file)
      for (const [jobName, job] of Object.entries(workflow.jobs ?? {})) {
        expect(job.strategy, `${file}:${jobName}`).toBeUndefined()
      }
    }
    const ci = readFileSync(resolve(v2Root, 'scripts/ci.mjs'), 'utf-8')
    expect(ci).toContain('runSteps')
    expect(ci).not.toContain('Promise.all')
    const verifyRelease = readFileSync(resolve(v2Root, 'scripts/verify-release.mjs'), 'utf-8')
    expect(verifyRelease).toContain('runSteps')
    const consumerConfig = readFileSync(resolve(v2Root, 'tests/consumer/vitest.config.ts'), 'utf-8')
    expect(consumerConfig).toContain('maxWorkers: 1')
    expect(consumerConfig).toContain('fileParallelism: false')
  })
})
