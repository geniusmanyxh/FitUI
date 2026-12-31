// R05 迁移参考应用：包与源码约束静态检查（Vapor 强制、公开包 API、样式契约、
// 自动导入插件按需、无内部导入、无真实网络请求、迁移对照组件覆盖）。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const APP_DIR = resolve(import.meta.dirname, '../..')
const SRC_DIR = resolve(APP_DIR, 'src')

const ALLOWED_FIT_UI_SUBPATHS = new Set([
  '@geniusmanyxh/fit-ui',
  '@geniusmanyxh/fit-ui/style',
  '@geniusmanyxh/fit-ui/theme',
  '@geniusmanyxh/fit-ui/vite',
  '@geniusmanyxh/fit-ui/alert',
  '@geniusmanyxh/fit-ui/button',
  '@geniusmanyxh/fit-ui/card',
  '@geniusmanyxh/fit-ui/checkbox',
  '@geniusmanyxh/fit-ui/config-provider',
  '@geniusmanyxh/fit-ui/dialog',
  '@geniusmanyxh/fit-ui/drawer',
  '@geniusmanyxh/fit-ui/form',
  '@geniusmanyxh/fit-ui/input',
  '@geniusmanyxh/fit-ui/message',
  '@geniusmanyxh/fit-ui/select',
  '@geniusmanyxh/fit-ui/switch',
  '@geniusmanyxh/fit-ui/table',
  '@geniusmanyxh/fit-ui/tag',
  '@geniusmanyxh/fit-ui/textarea',
])

const REQUIRED_COMPONENTS = [
  'FitConfigProvider',
  'FitMessageHost',
  'useMessage',
  'FitAlert',
  'FitButton',
  'FitCard',
  'FitCheckbox',
  'FitCheckboxGroup',
  'FitDialog',
  'FitDrawer',
  'FitForm',
  'FitFormItem',
  'FitInput',
  'FitSelect',
  'FitSwitch',
  'FitTable',
  'FitTag',
  'FitTextarea',
]

const AUTO_IMPORT_FILES = ['src/components/profile-form.vue', 'src/components/simulation-panel.vue']

function walk(dir: string, skip: string[] = []): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (skip.includes(entry)) continue
    if (statSync(full).isDirectory()) files.push(...walk(full, skip))
    else files.push(full)
  }
  return files
}

function readAppFile(name: string): string {
  return readFileSync(resolve(APP_DIR, name), 'utf-8')
}

function srcFiles(): { path: string; content: string }[] {
  return walk(SRC_DIR, ['__tests__']).map((file) => ({
    path: relative(APP_DIR, file).replaceAll('\\', '/'),
    content: readFileSync(file, 'utf-8'),
  }))
}

/** 去掉模板字符串内容（迁移对照数据里的代码片段不是真实 import）。 */
function stripCodeSamples(content: string): string {
  return content.replace(/`[^`]*`/g, "''")
}

function importSpecifiers(content: string): { specifier: string; typeOnly: boolean }[] {
  const results: { specifier: string; typeOnly: boolean }[] = []
  for (const match of content.matchAll(/^[ \t]*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/gm)) {
    const clause = match[1] ?? ''
    results.push({ specifier: match[2] ?? '', typeOnly: /^type\b/.test(clause.trim()) })
  }
  for (const match of content.matchAll(/^[ \t]*import\s+['"]([^'"]+)['"]/gm)) {
    results.push({ specifier: match[1] ?? '', typeOnly: false })
  }
  for (const match of content.matchAll(
    /^[ \t]*export\s+(?:type\s+)?[^'"]*from\s+['"]([^'"]+)['"]/gm,
  )) {
    results.push({ specifier: match[1] ?? '', typeOnly: false })
  }
  return results
}

/** 提取非 type 的 import 子句（用于断言自动导入文件不手写 Fit* 值导入）。 */
function valueImportClauses(content: string): string[] {
  const clauses: string[] = []
  for (const match of content.matchAll(/^[ \t]*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/gm)) {
    const clause = (match[1] ?? '').trim()
    if (/^type\b/.test(clause)) continue
    clauses.push(`${clause} <- ${match[2] ?? ''}`)
  }
  return clauses
}

function fitValueImports(content: string): string[] {
  const hits: string[] = []
  for (const entry of valueImportClauses(stripCodeSamples(content))) {
    const [clause = '', specifier = ''] = entry.split(' <- ')
    if (!specifier?.startsWith('@geniusmanyxh/fit-ui')) continue
    const named = clause.match(/\{([\s\S]*)\}/)?.[1] ?? ''
    for (const raw of named.split(',')) {
      const part = raw.trim().replace(/^type\s+/, '')
      const name = part.split(/\s+as\s+/)[0]?.trim() ?? ''
      if (/^Fit[A-Z]/.test(name)) hits.push(`${name} (${specifier})`)
    }
    const rest = clause.replace(/\{[\s\S]*\}/, '').trim()
    if (rest && /^Fit[A-Z]/.test(rest)) hits.push(`${rest} (${specifier})`)
  }
  return hits
}

describe('migration-example 包与构建配置', () => {
  it('workspace 包名、脚本与依赖仅使用现有 catalog 与 fit-ui workspace', () => {
    const pkg = JSON.parse(readAppFile('package.json')) as {
      name: string
      private?: boolean
      scripts?: Record<string, string>
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(pkg.name).toBe('@fit-apps/migration-example')
    expect(pkg.private).toBe(true)
    expect(pkg.scripts?.dev).toBe('vite --configLoader runner')
    expect(pkg.scripts?.build).toBe('vite build --configLoader runner')
    expect(pkg.dependencies).toEqual({ '@geniusmanyxh/fit-ui': 'workspace:*' })
    expect(pkg.devDependencies).toEqual({
      '@vitejs/plugin-vue': 'catalog:',
      vite: 'catalog:',
      vue: 'catalog:',
    })
    const allDeps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    for (const forbidden of [
      'vue-router',
      'pinia',
      'vuex',
      'axios',
      'react-router',
      '@geniusmanyxh/fit-ai',
    ]) {
      expect(allDeps).not.toContain(forbidden)
    }
  })

  it('独立 tsconfig 严格模式（strict + noUncheckedIndexedAccess + skipLibCheck:false + 无 paths/extends）', () => {
    const tsconfig = JSON.parse(readAppFile('tsconfig.json')) as {
      extends?: string
      compilerOptions?: Record<string, unknown>
      include?: string[]
    }
    expect(tsconfig.extends).toBeUndefined()
    expect(tsconfig.compilerOptions?.strict).toBe(true)
    expect(tsconfig.compilerOptions?.skipLibCheck).toBe(false)
    expect(tsconfig.compilerOptions?.noUncheckedIndexedAccess).toBe(true)
    expect(tsconfig.compilerOptions?.noEmit).toBe(true)
    expect(tsconfig.compilerOptions?.paths).toBeUndefined()
    expect(tsconfig.include).toEqual(expect.arrayContaining(['src/**/*.ts', 'src/**/*.vue']))
  })

  it('Vite 配置启用 Vapor 自动导入插件、strictPort 与 5153 默认端口', () => {
    const viteConfig = readAppFile('vite.config.ts')
    expect(viteConfig).toContain("import vue from '@vitejs/plugin-vue'")
    expect(viteConfig).toContain("import { defineConfig } from 'vite'")
    expect(viteConfig).toContain("import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'")
    expect(viteConfig).toContain('fitVaporPlugin()')
    expect(viteConfig).toContain('FIT_MIGRATION_PORT')
    expect(viteConfig).toContain('5153')
    expect(viteConfig).toContain('strictPort: true')
  })

  it('index.html 与 Vapor 入口：createVaporApp + /theme 令牌 + /style 全量样式 + 主题防闪烁脚本', () => {
    const html = readAppFile('index.html')
    expect(html).toContain('lang="zh-CN"')
    expect(html).toContain('id="app"')
    expect(html).toContain('/src/main.ts')
    expect(html).toContain('data-fit-theme')
    const main = readAppFile('src/main.ts')
    expect(main).toContain('createVaporApp(')
    expect(main).toContain("mount('#app')")
    expect(main).not.toContain('createApp(')
    expect(main).toContain("import '@geniusmanyxh/fit-ui/theme'")
    expect(main).toContain("import '@geniusmanyxh/fit-ui/style'")
  })
})

describe('migration-example 源码约束', () => {
  it('全部 .vue 使用 <script setup lang="ts" vapor> 且无 VDOM/实例逃逸写法', () => {
    const files = srcFiles().filter((file) => file.path.endsWith('.vue'))
    expect(files.length).toBeGreaterThanOrEqual(6)
    for (const file of files) {
      expect(file.content, file.path).toMatch(/<script setup lang="ts" vapor>/)
      expect(file.content, file.path).not.toContain('getCurrentInstance')
      expect(file.content, file.path).not.toMatch(/\bh\(/)
      expect(file.content, file.path).not.toContain('@ts-ignore')
      expect(file.content, file.path).not.toContain('@ts-expect-error')
      expect(file.content, file.path).not.toContain('v-html')
      expect(file.content, file.path).not.toContain('defineModel')
      expect(file.content, file.path).not.toContain('createApp(')
    }
  })

  it('只导入公开包 API，禁止 @fit-internal / packages 源码 / 未公开子路径 / fit-ai / 第三方库', () => {
    const files = srcFiles()
    expect(files.length).toBeGreaterThanOrEqual(14)
    for (const file of files) {
      expect(file.content, file.path).not.toContain('@fit-internal')
      expect(file.content, file.path).not.toMatch(/from\s+['"](?:\.\.\/)+packages\//)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/src/)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/internal/)
      expect(file.content, file.path).not.toContain('@geniusmanyxh/fit-ai')
      for (const { specifier } of importSpecifiers(stripCodeSamples(file.content))) {
        if (specifier.startsWith('.')) continue
        if (specifier === 'vue') continue
        if (specifier.startsWith('@geniusmanyxh/fit-ui')) {
          expect(ALLOWED_FIT_UI_SUBPATHS.has(specifier), `${file.path}: ${specifier}`).toBe(true)
          continue
        }
        throw new Error(`${file.path}: 禁止的导入来源 ${specifier}`)
      }
    }
  })

  it('样式契约：根入口仅 app.vue 值导入并配合 /style；自动导入文件不手写 Fit* 值导入；显式子路径导入齐全', () => {
    const files = srcFiles()
    const rootValueImportFiles = files
      .filter((file) =>
        stripCodeSamples(file.content).match(
          /^import\s+(?!type\b)[^\n]*from\s+['"]@geniusmanyxh\/fit-ui['"]/m,
        ),
      )
      .map((file) => file.path)
    expect(rootValueImportFiles).toEqual(['src/app.vue'])
    const app = readAppFile('src/app.vue')
    expect(app).toMatch(
      /import\s+\{[^}]*\bFitConfigProvider\b[^}]*\}\s+from\s+'@geniusmanyxh\/fit-ui'/,
    )
    expect(app).toMatch(
      /import\s+\{[^}]*\bFitMessageHost\b[^}]*\}\s+from\s+'@geniusmanyxh\/fit-ui'/,
    )

    for (const path of AUTO_IMPORT_FILES) {
      const content = readAppFile(path)
      expect(fitValueImports(content), path).toEqual([])
    }
    const profileForm = readAppFile('src/components/profile-form.vue')
    for (const tag of [
      '<FitForm',
      '<FitFormItem',
      '<FitInput',
      '<FitSelect',
      '<FitCheckboxGroup',
      '<FitCheckbox',
      '<FitSwitch',
      '<FitTextarea',
      '<FitButton',
      '<FitAlert',
    ]) {
      expect(profileForm, `profile-form 缺少自动导入标签 ${tag}`).toContain(tag)
    }
    const simulation = readAppFile('src/components/simulation-panel.vue')
    for (const tag of ['<FitCard', '<FitSwitch', '<FitSelect']) {
      expect(simulation, `simulation-panel 缺少自动导入标签 ${tag}`).toContain(tag)
    }

    const all = files.map((file) => file.content).join('\n')
    for (const subpath of [
      '@geniusmanyxh/fit-ui/button',
      '@geniusmanyxh/fit-ui/tag',
      '@geniusmanyxh/fit-ui/card',
      '@geniusmanyxh/fit-ui/table',
      '@geniusmanyxh/fit-ui/dialog',
      '@geniusmanyxh/fit-ui/drawer',
      '@geniusmanyxh/fit-ui/message',
      '@geniusmanyxh/fit-ui/alert',
    ]) {
      expect(all, `缺少显式子路径导入：${subpath}`).toContain(`from '${subpath}'`)
    }
  })

  it('组件覆盖：迁移涉及的核心 1.x 组件在 2.0 均有对应使用', () => {
    const contents = srcFiles()
      .map((file) => file.content)
      .join('\n')
    for (const name of REQUIRED_COMPONENTS) {
      expect(contents, `缺少组件使用：${name}`).toContain(name)
    }
  })

  it('不发起真实网络请求，且源码中无外部 URL', () => {
    for (const file of srcFiles()) {
      expect(file.content, file.path).not.toMatch(/\bfetch\s*\(/)
      expect(file.content, file.path).not.toContain('XMLHttpRequest')
      expect(file.content, file.path).not.toContain('WebSocket')
      expect(file.content, file.path).not.toContain('EventSource')
      expect(file.content, file.path).not.toContain('axios')
      expect(file.content, file.path).not.toContain('sendBeacon')
      const urls = [...file.content.matchAll(/https?:\/\/[^\s'"`)]+/g)].map((match) => match[0])
      for (const url of urls) {
        expect(url.startsWith('https://fitui.example.com/'), `${file.path}: ${url}`).toBe(true)
      }
    }
  })

  it('应用结构完整：入口、store、模拟 API、数据、工具、组件与 README 齐全', () => {
    for (const file of [
      'README.md',
      'index.html',
      'vite.config.ts',
      'tsconfig.json',
      'src/main.ts',
      'src/app.vue',
      'src/styles.css',
      'src/types.ts',
      'src/store.ts',
      'src/api/mock-api.ts',
      'src/data/seed.ts',
      'src/data/migration-comparison.ts',
      'src/utils/profile.ts',
      'src/utils/theme.ts',
      'src/components/app-header.vue',
      'src/components/profile-form.vue',
      'src/components/team-table.vue',
      'src/components/member-drawer.vue',
      'src/components/simulation-panel.vue',
      'src/components/migration-compare.vue',
    ]) {
      expect(existsSync(resolve(APP_DIR, file)), file).toBe(true)
    }
    const app = readAppFile('src/app.vue')
    expect(app).toContain('FitConfigProvider')
    expect(app).toContain('FitMessageHost')
    expect(app).toContain('ProfileForm')
    expect(app).toContain('SimulationPanel')
    expect(app).toContain('TeamTable')
    expect(app).toContain('MigrationCompare')
    expect(app).toContain('MemberDrawer')
    expect(app).toContain('store.dispose()')
    const readme = readAppFile('README.md')
    for (const text of [
      'migration-example:dev',
      'migration-example:build',
      '@geniusmanyxh/fit-ui/vite',
      '@geniusmanyxh/fit-ui/style',
      '@geniusmanyxh/fit-ui/theme',
      '迁移对照',
    ]) {
      expect(readme, `README 缺少 ${text}`).toContain(text)
    }
  })
})
