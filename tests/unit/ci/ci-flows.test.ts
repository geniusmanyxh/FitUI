// E01 CI 五类流程定义单测：PR / 集成 / 夜间 / 性能 / 发布候选步骤覆盖，
// 性能新增专项场景钩子，变更检测控制 PR 可选步骤，CLI --help / 未知流程。
import { describe, expect, it } from 'vitest'
import {
  FLOWS,
  parseChangesEnv,
  resolveFlowSteps,
  selectFlowSteps,
  shouldRunStep,
} from '../../../scripts/ci.mjs'
import { runCli } from '../../package/helpers'

describe('ci.mjs 五类流程定义', () => {
  it('包含 pr / integration / nightly / perf / release 五类流程', () => {
    expect(Object.keys(FLOWS).sort()).toEqual(['integration', 'nightly', 'perf', 'pr', 'release'])
  })

  it('PR 流程覆盖 lint/format/typecheck/unit/coverage/build/消费测试/浏览器冒烟', () => {
    const labels = FLOWS.pr.map((step) => step.label)
    for (const label of [
      'lint',
      'format:check',
      'typecheck',
      'test:unit',
      'test:coverage',
      'build:ui',
      'build:ai',
      'test:package',
      'test:consumer',
      'test:e2e:smoke',
    ]) {
      expect(labels, label).toContain(label)
    }
    expect(labels.indexOf('build:ui')).toBeLessThan(labels.indexOf('test:package'))
    expect(labels.indexOf('build:ai')).toBeLessThan(labels.indexOf('test:consumer'))
  })

  it('集成流程覆盖完整包检查/Tree Shaking/文档构建/浏览器回归', () => {
    const labels = FLOWS.integration.map((step) => step.label)
    for (const label of [
      'test:package',
      'test:treeshake',
      'test:consumer',
      'playground:build',
      'admin-example:build',
      'ai-workspace-example:build',
      'migration-example:build',
      'docs:build',
      'docs:check:api',
      'docs:check:coverage',
      'check:api-freeze',
      'test:e2e:chromium',
    ]) {
      expect(labels, label).toContain(label)
    }
    expect(labels).toHaveLength(20)
    expect(FLOWS.integration.find((step) => step.label === 'check:api-freeze')?.args).toEqual([
      'check:api-freeze',
    ])
    expect(labels.indexOf('admin-example:build')).toBeLessThan(
      labels.indexOf('ai-workspace-example:build'),
    )
    expect(labels.indexOf('ai-workspace-example:build')).toBeLessThan(
      labels.indexOf('migration-example:build'),
    )
    expect(labels.indexOf('migration-example:build')).toBeLessThan(labels.indexOf('docs:build'))
  })

  it('夜间流程覆盖三浏览器四视口/视觉/无障碍/全部示例', () => {
    expect(FLOWS.nightly.map((step) => step.label)).toEqual([
      'test:e2e',
      'test:visual',
      'test:a11y',
      'test:consumer:examples',
    ])
  })

  it('性能流程包含现有 8 场景与新增专项场景钩子；发布候选执行 verify:release', () => {
    expect(FLOWS.perf.map((step) => step.label)).toEqual(['test:perf', 'test:perf:scenarios'])
    expect(FLOWS.release.map((step) => step.label)).toEqual(['verify:release'])
    const without = resolveFlowSteps('perf', { pkgScripts: {} })
    expect(without.steps.map((step) => step.label)).toEqual(['test:perf'])
    expect(without.skipped).toEqual([
      { label: 'test:perf:scenarios', reason: expect.stringContaining('E03') },
    ])
    const withScenarios = resolveFlowSteps('perf', {
      pkgScripts: { 'test:perf:scenarios': 'node apps/benchmark/scenarios.mjs' },
    })
    expect(withScenarios.steps.map((step) => step.label)).toEqual([
      'test:perf',
      'test:perf:scenarios',
    ])
    expect(withScenarios.skipped).toEqual([])
  })

  it('变更检测输出控制 PR 可选步骤；full 强制全部执行', () => {
    expect(parseChangesEnv(undefined)).toBeNull()
    expect(parseChangesEnv('')).toBeNull()
    expect(parseChangesEnv('{"code":"true","consumer":"false","full":"false"}')).toEqual({
      code: true,
      consumer: false,
      full: false,
    })
    expect(parseChangesEnv('not-json')).toBeNull()
    expect(parseChangesEnv('{}')).toBeNull()
    const changes = {
      any: true,
      code: true,
      docs: false,
      browser: false,
      consumer: false,
      perf: false,
      full: false,
    }
    expect(shouldRunStep({ label: 'lint', args: ['lint'] }, changes)).toBe(true)
    expect(
      shouldRunStep(
        { label: 'test:consumer', args: ['test:consumer'], group: 'consumer' },
        changes,
      ),
    ).toBe(false)
    expect(
      shouldRunStep(
        { label: 'test:consumer', args: ['test:consumer'], group: 'consumer' },
        { ...changes, full: true },
      ),
    ).toBe(true)
    expect(
      shouldRunStep({ label: 'test:consumer', args: ['test:consumer'], group: 'consumer' }, null),
    ).toBe(true)
    const selected = selectFlowSteps('pr', { changes, pkgScripts: {} })
    const selectedLabels = selected.steps.map((step) => step.label)
    expect(selectedLabels).not.toContain('test:consumer')
    expect(selectedLabels).not.toContain('test:e2e:smoke')
    expect(selectedLabels).not.toContain('docs:build')
    expect(selectedLabels).toContain('lint')
    expect(selected.skipped.map((item) => item.label)).toContain('test:consumer')
    const full = selectFlowSteps('pr', { changes: { ...changes, full: true }, pkgScripts: {} })
    const fullLabels = full.steps.map((step) => step.label)
    expect(fullLabels).toContain('test:consumer')
    expect(fullLabels).toContain('test:e2e:smoke')
    expect(fullLabels).toContain('docs:build')
  })

  it('CLI --help 列出五类流程，未知流程非零退出', () => {
    const help = runCli('scripts/ci.mjs', ['--help'])
    expect(help.status).toBe(0)
    for (const flow of ['pr', 'integration', 'nightly', 'perf', 'release']) {
      expect(help.stdout).toContain(flow)
    }
    const bad = runCli('scripts/ci.mjs', ['--flow=unknown'])
    expect(bad.status).toBe(1)
    expect(bad.stderr).toContain('未知流程')
  })
})
