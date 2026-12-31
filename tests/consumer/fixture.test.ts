// U05 消费夹具基础设施单测：缓存键包含 tarball、消费清单与工具版本；
// 安装失败时清理本轮不完整缓存（node_modules / 锁文件 / marker）。
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  computeConsumerDigest,
  consumerEnv,
  ensureConsumerFixture,
  readToolVersions,
  type ConsumerFixtureOptions,
} from '../package/consumer-fixture'
import { v2Root } from '../package/helpers'

const tempRoots: string[] = []

function tempRoot(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-u05-fixture-'))
  tempRoots.push(dir)
  return dir
}

function makeTarball(dir: string, name: string, content: string): string {
  const file = resolve(dir, name)
  writeFileSync(file, content, 'utf-8')
  return file
}

afterEach(() => {
  for (const dir of tempRoots.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('消费夹具缓存键与安装失败清理', () => {
  it('缓存键包含 tarball、消费清单与工具版本：任一变化都会改变摘要', () => {
    const root = tempRoot()
    const tgzA = makeTarball(root, 'a.tgz', 'tarball-a')
    const tgzB = makeTarball(root, 'b.tgz', 'tarball-b')
    const base = {
      tarballs: { 'fit-ui.tgz': tgzA },
      manifest: { name: 'consumer', dependencies: { '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz' } },
      files: { 'tsconfig.json': '{"compilerOptions":{"strict":true}}' },
      toolVersions: { node: 'v24.11.1', typescript: '5.9.3' },
    }
    const digest = computeConsumerDigest(base)
    expect(computeConsumerDigest({ ...base })).toBe(digest)
    expect(computeConsumerDigest({ ...base, tarballs: { 'fit-ui.tgz': tgzB } })).not.toBe(digest)
    expect(
      computeConsumerDigest({ ...base, manifest: { ...base.manifest, name: 'consumer-2' } }),
    ).not.toBe(digest)
    expect(computeConsumerDigest({ ...base, files: { 'tsconfig.json': '{}' } })).not.toBe(digest)
    expect(
      computeConsumerDigest({
        ...base,
        toolVersions: { ...base.toolVersions, typescript: '5.9.4' },
      }),
    ).not.toBe(digest)
  })

  it('工具版本读取真实安装版本（node/pnpm/typescript/vue-tsc/vite/plugin-vue/vue）', () => {
    const versions = readToolVersions()
    expect(versions.node).toBe(process.version)
    expect(versions.pnpm).toMatch(/^\d+\.\d+\.\d+/)
    expect(versions.typescript).toBe('5.9.3')
    expect(versions['vue-tsc']).toBe('3.4.4')
    expect(versions.vite).toBe('8.4.5')
    expect(versions['@vitejs/plugin-vue']).toBe('6.1.2')
    expect(versions.vue).toBe('3.6.0-rc.20')
  })

  it('命中缓存不重复安装；清单变化触发重装', () => {
    const root = tempRoot()
    const tgz = makeTarball(root, 'fit-ui.tgz', 'tarball')
    let installs = 0
    const runInstall = (dir: string): void => {
      installs += 1
      mkdirSync(resolve(dir, 'node_modules'), { recursive: true })
      writeFileSync(resolve(dir, 'node_modules/.installed'), String(installs), 'utf-8')
    }
    const options: ConsumerFixtureOptions = {
      cacheRoot: root,
      cacheKey: 'app',
      name: 'consumer-test',
      dependencies: { '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz' },
      devDependencies: {},
      files: { 'tsconfig.json': '{"compilerOptions":{"strict":true}}' },
      tarballs: { 'fit-ui.tgz': tgz },
      runInstall,
    }
    const first = ensureConsumerFixture(options)
    expect(installs).toBe(1)
    const second = ensureConsumerFixture(options)
    expect(second.digest).toBe(first.digest)
    expect(installs).toBe(1)
    const changed = ensureConsumerFixture({ ...options, files: { 'tsconfig.json': '{}' } })
    expect(changed.digest).not.toBe(first.digest)
    expect(installs).toBe(2)
  })

  it('消费侧子进程环境剥离 NODE_PATH 与 VITEST_*（防止回退解析 monorepo 内部包）', () => {
    const env = consumerEnv({ NODE_ENV: 'production' })
    expect(env.NODE_PATH).toBeUndefined()
    expect(env.VITEST).toBeUndefined()
    expect(Object.keys(env).some((key) => key.startsWith('VITEST_'))).toBe(false)
    expect(env.NODE_ENV).toBe('production')
  })

  it('根命令与 verify:release 接线完整（串行消费验证 + 原有 verify + 覆盖率 + 文档检查 + 性能）', () => {
    const pkg = JSON.parse(readFileSync(resolve(v2Root, 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>
    }
    expect(pkg.scripts['test:consumer:types']).toContain('tests/consumer/types.test.ts')
    expect(pkg.scripts['test:consumer:types']).toContain('tests/consumer/fixture.test.ts')
    expect(pkg.scripts['test:consumer:types']).toContain('tests/consumer/admin-example.test.ts')
    expect(pkg.scripts['test:consumer:types']).toContain(
      'tests/consumer/ai-workspace-example.test.ts',
    )
    expect(pkg.scripts['test:consumer:types']).toContain('tests/consumer/migration-example.test.ts')
    expect(pkg.scripts['test:consumer:styles']).toContain('style-consumption.test.ts')
    expect(pkg.scripts['test:consumer:styles']).toContain('style-browser.test.ts')
    expect(pkg.scripts['test:consumer:styles']).toContain('tests/consumer/styles.test.ts')
    expect(pkg.scripts['test:consumer:styles']).toContain('tests/consumer/browser.test.ts')
    expect(pkg.scripts['test:consumer:examples']).toContain('tests/package/examples.test.ts')
    expect(pkg.scripts['test:consumer']).toContain('test:consumer:types')
    expect(pkg.scripts['test:consumer']).toContain('test:consumer:styles')
    expect(pkg.scripts['test:consumer']).toContain('test:consumer:examples')
    expect(pkg.scripts['test:consumer']).toContain('size-audit.test.ts')
    expect(pkg.scripts['verify:release']).toBe('node scripts/verify-release.mjs')
    const script = readFileSync(resolve(v2Root, 'scripts/verify-release.mjs'), 'utf-8')
    for (const step of [
      'lint',
      'format:check',
      'typecheck',
      'test:unit',
      'test:coverage',
      'build:ui',
      'build:ai',
      'test:package',
      'test:treeshake',
      'test:consumer',
      'probe:build',
      'playground:build',
      'admin-example:build',
      'ai-workspace-example:build',
      'migration-example:build',
      'docs:build',
      'check:api',
      'check:coverage',
      'check:api-freeze',
      'test:perf',
      'test:e2e',
      'test:visual',
      'test:a11y',
    ]) {
      expect(script, `verify:release 缺少步骤 ${step}`).toContain(step)
    }
    const releaseStepBlock = script.match(/const steps = \[([\s\S]*?)\n\]/)?.[1] ?? ''
    const releaseLabels = [...releaseStepBlock.matchAll(/\[\s*'([^']+)'\s*,\s*\[/g)].map(
      (match) => match[1],
    )
    expect(releaseLabels).toHaveLength(23)
    expect(releaseLabels).toContain('check:api-freeze')
    expect(releaseLabels).toContain('ai-workspace-example:build')
    expect(releaseLabels).toContain('migration-example:build')
    expect(releaseLabels.indexOf('admin-example:build')).toBeLessThan(
      releaseLabels.indexOf('ai-workspace-example:build'),
    )
    expect(releaseLabels.indexOf('ai-workspace-example:build')).toBeLessThan(
      releaseLabels.indexOf('migration-example:build'),
    )
    expect(releaseLabels.indexOf('migration-example:build')).toBeLessThan(
      releaseLabels.indexOf('docs:build'),
    )
  })

  it('安装失败时清理本轮不完整缓存（node_modules / 锁文件 / marker）', () => {
    const root = tempRoot()
    const tgz = makeTarball(root, 'fit-ui.tgz', 'tarball')
    const options: ConsumerFixtureOptions = {
      cacheRoot: root,
      cacheKey: 'broken',
      name: 'consumer-broken',
      dependencies: { '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz' },
      devDependencies: {},
      files: {},
      tarballs: { 'fit-ui.tgz': tgz },
      runInstall: (dir) => {
        mkdirSync(resolve(dir, 'node_modules/partial'), { recursive: true })
        writeFileSync(resolve(dir, 'node_modules/partial/file'), 'x', 'utf-8')
        writeFileSync(resolve(dir, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n', 'utf-8')
        throw new Error('模拟安装失败')
      },
    }
    expect(() => ensureConsumerFixture(options)).toThrow('模拟安装失败')
    const dir = resolve(root, 'broken')
    expect(existsSync(resolve(dir, 'node_modules'))).toBe(false)
    expect(existsSync(resolve(dir, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(dir, '.install-marker'))).toBe(false)
    expect(existsSync(resolve(dir, 'package.json'))).toBe(true)
  })
})
