// E01 变更检测脚本单测：分类规则覆盖根测试配置、构建配置、Changesets 配置、工作区配置；
// CLI 支持 --files / --json / --github-output / git diff / --full。
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CHANGE_PATTERNS, classifyChanges, globToRegExp } from '../../../scripts/ci-changes.mjs'
import { runCli } from '../../package/helpers'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e01-changes-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('ci-changes 分类规则', () => {
  it('glob 匹配支持 **、* 与根文件', () => {
    expect(globToRegExp('packages/**').test('packages/ui/src/button/button.vue')).toBe(true)
    expect(globToRegExp('packages/**').test('apps/playground/src/app.vue')).toBe(false)
    expect(globToRegExp('tests/**/vitest.config.ts').test('tests/consumer/vitest.config.ts')).toBe(
      true,
    )
    expect(globToRegExp('tests/**/vitest.config.ts').test('tests/vitest.config.ts')).toBe(true)
    expect(globToRegExp('packages/*/tsconfig*.json').test('packages/ui/tsconfig.build.json')).toBe(
      true,
    )
    expect(globToRegExp('*.md').test('README.md')).toBe(true)
    expect(globToRegExp('*.md').test('docs/guide.md')).toBe(false)
  })

  it('组件源码变更触发 code/docs/browser/consumer/perf，但不触发 full', () => {
    const result = classifyChanges(['packages/ui/src/button/button.vue'])
    expect(result).toEqual({
      any: true,
      code: true,
      docs: true,
      browser: true,
      consumer: true,
      perf: true,
      full: false,
    })
  })

  it('根测试配置、构建配置、Changesets 配置、工作区配置均触发 full 与全部类别', () => {
    const files = [
      'vitest.config.ts',
      'playwright.config.ts',
      'tests/consumer/vitest.config.ts',
      'internal/build/src/index.ts',
      'internal/generators/src/index.ts',
      'internal/testing/src/playwright/config.ts',
      'tsconfig.json',
      'packages/ui/tsconfig.build.json',
      'apps/playground/vite.config.ts',
      '.changeset/config.json',
      'pnpm-workspace.yaml',
      'pnpm-lock.yaml',
      'package.json',
      'packages/ui/package.json',
      '.github/workflows/fit2-ci.yml',
      'scripts/verify.mjs',
    ]
    for (const file of files) {
      const result = classifyChanges([file])
      expect(result, file).toEqual({
        any: true,
        code: true,
        docs: true,
        browser: true,
        consumer: true,
        perf: true,
        full: true,
      })
    }
  })

  it('docs 变更只触发 docs；e2e 测试变更触发 browser；消费测试变更触发 consumer', () => {
    expect(classifyChanges(['docs/guide.md'])).toEqual({
      any: true,
      code: false,
      docs: true,
      browser: false,
      consumer: false,
      perf: false,
      full: false,
    })
    expect(classifyChanges(['README.md'])).toEqual({
      any: true,
      code: false,
      docs: true,
      browser: false,
      consumer: false,
      perf: false,
      full: false,
    })
    expect(classifyChanges(['tests/e2e/smoke.spec.ts'])).toEqual({
      any: true,
      code: true,
      docs: false,
      browser: true,
      consumer: false,
      perf: false,
      full: false,
    })
    expect(classifyChanges(['tests/consumer/browser.test.ts'])).toEqual({
      any: true,
      code: true,
      docs: false,
      browser: false,
      consumer: true,
      perf: false,
      full: false,
    })
    expect(classifyChanges(['apps/benchmark/run.mjs'])).toEqual({
      any: true,
      code: true,
      docs: false,
      browser: false,
      consumer: false,
      perf: true,
      full: false,
    })
    expect(classifyChanges(['tests/fixtures/build-probe/src/index.ts'])).toEqual({
      any: true,
      code: true,
      docs: false,
      browser: true,
      consumer: true,
      perf: false,
      full: false,
    })
  })

  it('空变更与 --full 语义', () => {
    expect(classifyChanges([])).toEqual({
      any: false,
      code: false,
      docs: false,
      browser: false,
      consumer: false,
      perf: false,
      full: false,
    })
    expect(classifyChanges([], { full: true })).toEqual({
      any: true,
      code: true,
      docs: true,
      browser: true,
      consumer: true,
      perf: true,
      full: true,
    })
    expect(classifyChanges(['docs/guide.md'], { full: true }).full).toBe(true)
  })

  it('CHANGE_PATTERNS 显式包含根测试/构建/Changesets/工作区配置', () => {
    const full = CHANGE_PATTERNS.full.join('\n')
    for (const pattern of [
      'vitest.config.ts',
      'playwright.config.ts',
      'internal/build/**',
      'internal/generators/**',
      'tsconfig.json',
      '.changeset/**',
      'pnpm-workspace.yaml',
      'pnpm-lock.yaml',
      'package.json',
    ]) {
      expect(full, pattern).toContain(pattern)
    }
  })
})

describe('ci-changes CLI', () => {
  it('--files 与 --json 输出分类结果，并写入 GITHUB_OUTPUT', () => {
    const dir = tempDir()
    const outputFile = resolve(dir, 'github-output.txt')
    const result = runCli('scripts/ci-changes.mjs', [
      '--files=packages/ui/src/button/button.vue,docs/guide.md',
      '--json',
      `--github-output=${outputFile}`,
    ])
    expect(result.status).toBe(0)
    const parsed = JSON.parse(result.stdout) as Record<string, boolean>
    expect(parsed.code).toBe(true)
    expect(parsed.docs).toBe(true)
    expect(parsed.full).toBe(false)
    const output = readFileSync(outputFile, 'utf-8')
    expect(output).toContain('code=true')
    expect(output).toContain('full=false')
    expect(output).toContain('any=true')
  })

  it('--full 强制全部类别为 true', () => {
    const result = runCli('scripts/ci-changes.mjs', ['--full', '--json'])
    expect(result.status).toBe(0)
    const parsed = JSON.parse(result.stdout) as Record<string, boolean>
    expect(parsed).toEqual({
      any: true,
      code: true,
      docs: true,
      browser: true,
      consumer: true,
      perf: true,
      full: true,
    })
  })

  it('在真实 git 仓库中按 --base/--head 计算变更；零 SHA 回退 full', () => {
    const dir = tempDir()
    const git = (args: string[]) =>
      spawnSync('git', args, { cwd: dir, encoding: 'utf-8', shell: process.platform === 'win32' })
    expect(git(['init', '-q']).status).toBe(0)
    expect(git(['config', 'user.email', 'e01@example.com']).status).toBe(0)
    expect(git(['config', 'user.name', 'E01']).status).toBe(0)
    writeFileSync(resolve(dir, 'README.md'), '# a\n', 'utf-8')
    expect(git(['add', '.']).status).toBe(0)
    expect(git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'init']).status).toBe(0)
    writeFileSync(resolve(dir, 'README.md'), '# b\n', 'utf-8')
    expect(git(['add', '.']).status).toBe(0)
    expect(git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'docs']).status).toBe(0)
    const result = runCli('scripts/ci-changes.mjs', ['--base=HEAD~1', '--head=HEAD', '--json'], dir)
    expect(result.status).toBe(0)
    const parsed = JSON.parse(result.stdout) as Record<string, boolean>
    expect(parsed.any).toBe(true)
    expect(parsed.docs).toBe(true)
    expect(parsed.code).toBe(false)
    const zero = runCli(
      'scripts/ci-changes.mjs',
      ['--base=0000000000000000000000000000000000000000', '--head=HEAD', '--json'],
      dir,
    )
    expect(zero.status).toBe(0)
    expect((JSON.parse(zero.stdout) as Record<string, boolean>).full).toBe(true)
  })
})
