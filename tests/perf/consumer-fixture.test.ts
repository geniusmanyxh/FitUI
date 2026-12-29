// M3 消费夹具安装失败恢复单测：失败清理半残缓存（node_modules / 锁文件 / marker /
// pnpm 调试日志）→ 下一次调用干净重装；连续失败仍保持可重试；清理失败不掩盖原始错误；
// 安装未生成 node_modules 视为失败。全部使用注入 runInstall/removePath，不依赖网络。
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { ensureConsumerFixture, type ConsumerFixtureOptions } from '../package/consumer-fixture'

const tempRoots: string[] = []

function tempRoot(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e03-m3-'))
  tempRoots.push(dir)
  return dir
}

function makeTarball(dir: string, name: string, content: string): string {
  const file = resolve(dir, name)
  writeFileSync(file, content, 'utf-8')
  return file
}

function baseOptions(
  root: string,
  overrides: Partial<ConsumerFixtureOptions> = {},
): ConsumerFixtureOptions {
  return {
    cacheRoot: root,
    cacheKey: 'm3-app',
    name: 'consumer-m3',
    dependencies: { '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz' },
    devDependencies: {},
    files: { 'tsconfig.json': '{"compilerOptions":{"strict":true}}' },
    tarballs: { 'fit-ui.tgz': makeTarball(root, 'fit-ui.tgz', 'tarball') },
    ...overrides,
  }
}

afterEach(() => {
  for (const dir of tempRoots.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('消费夹具安装失败清理与重装（M3）', () => {
  it('失败清理半残 node_modules/锁文件/marker/pnpm 调试日志，下一次调用干净重装成功', () => {
    const root = tempRoot()
    const dir = resolve(root, 'm3-app')
    let attempts = 0
    const runInstall = (target: string): void => {
      attempts += 1
      if (attempts === 1) {
        mkdirSync(resolve(target, 'node_modules/partial'), { recursive: true })
        writeFileSync(resolve(target, 'node_modules/partial/file'), 'x', 'utf-8')
        writeFileSync(resolve(target, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n', 'utf-8')
        writeFileSync(resolve(target, 'pnpm-debug.log'), 'debug\n', 'utf-8')
        writeFileSync(resolve(target, '.pnpm-debug.log'), 'debug\n', 'utf-8')
        writeFileSync(resolve(target, '.install-marker'), 'stale', 'utf-8')
        throw new Error('模拟首次安装失败')
      }
      mkdirSync(resolve(target, 'node_modules'), { recursive: true })
      writeFileSync(resolve(target, 'node_modules/.installed'), String(attempts), 'utf-8')
    }
    const options = baseOptions(root, { runInstall })

    expect(() => ensureConsumerFixture(options)).toThrow('模拟首次安装失败')
    expect(attempts).toBe(1)
    expect(existsSync(resolve(dir, 'node_modules'))).toBe(false)
    expect(existsSync(resolve(dir, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(dir, '.install-marker'))).toBe(false)
    expect(existsSync(resolve(dir, 'pnpm-debug.log'))).toBe(false)
    expect(existsSync(resolve(dir, '.pnpm-debug.log'))).toBe(false)
    expect(existsSync(resolve(dir, 'package.json'))).toBe(true)

    const fixture = ensureConsumerFixture(options)
    expect(attempts).toBe(2)
    expect(existsSync(resolve(fixture.dir, 'node_modules/.installed'))).toBe(true)
    expect(readFileSync(resolve(fixture.dir, '.install-marker'), 'utf-8')).toBe(fixture.digest)

    const cached = ensureConsumerFixture(options)
    expect(cached.digest).toBe(fixture.digest)
    expect(attempts).toBe(2)
  })

  it('连续两次安装失败均清理半残缓存且不写 marker，第三次调用干净重装成功', () => {
    const root = tempRoot()
    const dir = resolve(root, 'm3-app')
    let attempts = 0
    const runInstall = (target: string): void => {
      attempts += 1
      mkdirSync(resolve(target, 'node_modules/partial'), { recursive: true })
      writeFileSync(resolve(target, 'pnpm-lock.yaml'), 'lock\n', 'utf-8')
      if (attempts <= 2) throw new Error(`模拟第 ${attempts} 次安装失败`)
      mkdirSync(resolve(target, 'node_modules'), { recursive: true })
    }
    const options = baseOptions(root, { runInstall })

    expect(() => ensureConsumerFixture(options)).toThrow('模拟第 1 次安装失败')
    expect(existsSync(resolve(dir, 'node_modules'))).toBe(false)
    expect(existsSync(resolve(dir, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(dir, '.install-marker'))).toBe(false)

    expect(() => ensureConsumerFixture(options)).toThrow('模拟第 2 次安装失败')
    expect(existsSync(resolve(dir, 'node_modules'))).toBe(false)
    expect(existsSync(resolve(dir, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(dir, '.install-marker'))).toBe(false)

    const fixture = ensureConsumerFixture(options)
    expect(attempts).toBe(3)
    expect(existsSync(resolve(fixture.dir, 'node_modules'))).toBe(true)
    expect(existsSync(resolve(fixture.dir, '.install-marker'))).toBe(true)
  })

  it('清理失败不掩盖原始安装错误并暴露清理失败原因，下一次调用可重试成功', () => {
    const root = tempRoot()
    let attempts = 0
    let failCleanup = true
    const runInstall = (target: string): void => {
      attempts += 1
      mkdirSync(resolve(target, 'node_modules/partial'), { recursive: true })
      if (attempts === 1) throw new Error('模拟安装失败')
    }
    const options = baseOptions(root, {
      runInstall,
      removePath: (target: string) => {
        if (failCleanup && target.endsWith('node_modules') && existsSync(target)) {
          throw new Error('模拟清理失败')
        }
        rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
      },
    })

    let caught: unknown
    try {
      ensureConsumerFixture(options)
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(Error)
    expect((caught as Error).message).toContain('模拟安装失败')
    expect((caught as Error).message).toContain('模拟清理失败')
    expect(attempts).toBe(1)

    failCleanup = false
    const fixture = ensureConsumerFixture(options)
    expect(attempts).toBe(2)
    expect(existsSync(resolve(fixture.dir, 'node_modules'))).toBe(true)
    expect(existsSync(resolve(fixture.dir, '.install-marker'))).toBe(true)
  })

  it('安装返回但未生成 node_modules 视为失败并清理，下一次调用可重装', () => {
    const root = tempRoot()
    const dir = resolve(root, 'm3-app')
    let attempts = 0
    const runInstall = (target: string): void => {
      attempts += 1
      if (attempts === 1) {
        writeFileSync(resolve(target, 'pnpm-lock.yaml'), 'lock\n', 'utf-8')
        return
      }
      mkdirSync(resolve(target, 'node_modules'), { recursive: true })
    }
    const options = baseOptions(root, { runInstall })

    expect(() => ensureConsumerFixture(options)).toThrow(/node_modules/)
    expect(existsSync(resolve(dir, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(dir, '.install-marker'))).toBe(false)

    const fixture = ensureConsumerFixture(options)
    expect(attempts).toBe(2)
    expect(existsSync(resolve(fixture.dir, 'node_modules'))).toBe(true)
    expect(existsSync(resolve(fixture.dir, '.install-marker'))).toBe(true)
  })
})
