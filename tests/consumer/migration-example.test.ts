// R05 1.x → 2.0 迁移参考应用 tarball 独立消费验收：
// 把 apps/migration-example 复制到仓库外消费夹具，安装真实 @geniusmanyxh/fit-ui tarball 后
// 执行严格类型检查（strict + skipLibCheck:false + noUncheckedIndexedAccess）与生产构建
// （默认 Vite bundle 配置加载器，验证 tarball 内 dist/vite.js 自动导入插件），
// 不依赖 monorepo 内部解析、工作区协议或 @fit-internal 私有包。
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runInConsumer } from '../package/consumer'
import { ensureConsumerFixture, isInside } from '../package/consumer-fixture'
import { v2Root } from '../package/helpers'
import { ensurePacked } from '../treeshake/real-consumer'

const APP_DIR = resolve(v2Root, 'apps/migration-example')

function collectDir(dir: string, prefix: string, skip: string[] = []): Record<string, string> {
  const files: Record<string, string> = {}
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    const rel = `${prefix}/${entry.name}`
    if (entry.isDirectory()) {
      if (skip.includes(rel)) continue
      Object.assign(files, collectDir(full, rel, skip))
    } else {
      files[rel] = readFileSync(full, 'utf-8')
    }
  }
  return files
}

function collectAppFiles(): Record<string, string> {
  const files: Record<string, string> = {}
  for (const name of ['index.html', 'vite.config.ts', 'tsconfig.json']) {
    files[name] = readFileSync(resolve(APP_DIR, name), 'utf-8')
  }
  Object.assign(files, collectDir(resolve(APP_DIR, 'src'), 'src', ['src/__tests__']))
  return files
}

function collectDistText(dir: string, ext: string): string {
  let text = ''
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) text += collectDistText(full, ext)
    else if (entry.endsWith(ext)) text += readFileSync(full, 'utf-8')
  }
  return text
}

describe('迁移参考应用 tarball 独立消费（严格类型检查 + 生产构建）', () => {
  it('复制到仓库外消费夹具、安装真实 tarball、严格类型检查与生产构建通过', () => {
    const { uiTgz } = ensurePacked()
    const files = collectAppFiles()
    const fixture = ensureConsumerFixture({
      cacheKey: 'migration-example',
      name: 'consumer-migration-example',
      dependencies: {
        '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz',
        vue: '3.6.0-rc.20',
      },
      devDependencies: {
        '@vitejs/plugin-vue': '6.1.2',
        typescript: '5.9.3',
        vite: '8.4.5',
        'vue-tsc': '3.4.4',
      },
      files,
      tarballs: { 'fit-ui.tgz': uiTgz },
      installTimeout: 400_000,
    })
    const dir = fixture.dir

    // 1) 消费项目脱离仓库，仅安装真实 tarball 与冻结工具版本
    expect(isInside(v2Root, dir), `消费项目必须脱离仓库目录：${dir}`).toBe(false)
    const tsconfig = JSON.parse(readFileSync(resolve(dir, 'tsconfig.json'), 'utf-8')) as {
      extends?: string
      compilerOptions?: Record<string, unknown>
    }
    expect(tsconfig.extends).toBeUndefined()
    expect(tsconfig.compilerOptions?.strict).toBe(true)
    expect(tsconfig.compilerOptions?.skipLibCheck).toBe(false)
    expect(tsconfig.compilerOptions?.noUncheckedIndexedAccess).toBe(true)
    expect(tsconfig.compilerOptions?.paths).toBeUndefined()
    const pkg = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf-8')) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const versions = [
      ...Object.values(pkg.dependencies ?? {}),
      ...Object.values(pkg.devDependencies ?? {}),
    ]
    for (const version of versions) {
      expect(version, `禁止工作区/链接协议：${version}`).not.toMatch(/^(workspace|link|portal):/)
      expect(version, `禁止浮动版本：${version}`).not.toMatch(/^[\^~]|latest/)
    }
    expect(existsSync(resolve(dir, 'node_modules/@fit-internal'))).toBe(false)
    const installed = resolve(dir, 'node_modules/@geniusmanyxh/fit-ui')
    expect(existsSync(installed)).toBe(true)
    const real = realpathSync(installed)
    const rel = relative(dir, real)
    expect(
      rel.startsWith('..') || isAbsolute(rel),
      `fit-ui 必须来自消费项目自身 node_modules：${real}`,
    ).toBe(false)

    // 2) 应用源码不引用内部包/源码子路径
    for (const [file, content] of Object.entries(files)) {
      if (!file.startsWith('src/')) continue
      expect(content, file).not.toContain('@fit-internal')
      expect(content, file).not.toMatch(/from\s+['"](?:\.\.\/)+packages\//)
      expect(content, file).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/src/)
    }

    // 3) 严格类型检查（vue-tsc --noEmit）
    const typecheck = runInConsumer(dir, ['node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit'])
    expect(typecheck.output).not.toContain('error TS')
    expect(typecheck.status, typecheck.output).toBe(0)

    // 4) 生产构建（vite build，默认 bundle 配置加载器；验证 tarball dist/vite.js 自动导入插件）
    const build = runInConsumer(dir, ['node_modules/vite/bin/vite.js', 'build'])
    expect(build.status, build.output).toBe(0)
    const dist = resolve(dir, 'dist')
    expect(existsSync(resolve(dist, 'index.html'))).toBe(true)
    const html = readFileSync(resolve(dist, 'index.html'), 'utf-8')
    expect(html).toContain('/assets/')
    const css = collectDistText(dist, '.css')
    const js = collectDistText(dist, '.js')
    for (const marker of [
      '.fit-form',
      '.fit-form-item',
      '.fit-input',
      '.fit-select',
      '.fit-checkbox',
      '.fit-checkbox-group',
      '.fit-switch',
      '.fit-textarea',
      '.fit-table',
      '.fit-tag',
      '.fit-button',
      '.fit-card',
      '.fit-dialog',
      '.fit-drawer',
      '.fit-alert',
      '.fit-message',
      '.fit-config-provider',
    ]) {
      expect(css, `构建 CSS 缺少 ${marker}`).toContain(marker)
    }
    expect(css).not.toContain('@fit-internal')
    expect(js).not.toContain('@fit-internal')
    for (const text of [
      'FitUI 迁移参考应用',
      '用户资料与权限',
      '保存资料与权限',
      '迁移对照：1.x → 2.0',
      '数据修订',
    ]) {
      expect(js, `构建 JS 缺少文案 ${text}`).toContain(text)
    }
  }, 600_000)
})
