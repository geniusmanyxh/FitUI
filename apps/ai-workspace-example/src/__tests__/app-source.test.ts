// A09 AI 工作台参考应用：包与源码约束静态检查（Vapor 强制、公开包 API、
// 无内部导入、无真实网络请求、Beta.3 组件覆盖、本地模拟资源齐全）。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const APP_DIR = resolve(import.meta.dirname, '../..')
const SRC_DIR = resolve(APP_DIR, 'src')

const ALLOWED_FIT_UI_SUBPATHS = new Set([
  '@geniusmanyxh/fit-ui',
  '@geniusmanyxh/fit-ui/style',
  '@geniusmanyxh/fit-ui/button',
  '@geniusmanyxh/fit-ui/card',
  '@geniusmanyxh/fit-ui/config-provider',
  '@geniusmanyxh/fit-ui/dialog',
  '@geniusmanyxh/fit-ui/dropdown',
  '@geniusmanyxh/fit-ui/message',
  '@geniusmanyxh/fit-ui/select',
  '@geniusmanyxh/fit-ui/switch',
  '@geniusmanyxh/fit-ui/tag',
])

const ALLOWED_FIT_AI_SUBPATHS = new Set([
  '@geniusmanyxh/fit-ai',
  '@geniusmanyxh/fit-ai/actions',
  '@geniusmanyxh/fit-ai/attachments',
  '@geniusmanyxh/fit-ai/bubble',
  '@geniusmanyxh/fit-ai/bubble-list',
  '@geniusmanyxh/fit-ai/conversations',
  '@geniusmanyxh/fit-ai/markdown',
  '@geniusmanyxh/fit-ai/prompts',
  '@geniusmanyxh/fit-ai/sender',
  '@geniusmanyxh/fit-ai/sources',
  '@geniusmanyxh/fit-ai/suggestion',
  '@geniusmanyxh/fit-ai/thinking',
  '@geniusmanyxh/fit-ai/tool-call',
  '@geniusmanyxh/fit-ai/welcome',
])

const REQUIRED_AI_COMPONENTS = [
  'FitAiConversations',
  'FitAiWelcome',
  'FitAiPrompts',
  'FitAiSender',
  'FitAiBubbleList',
  'FitAiBubble',
  'FitAiMarkdown',
  'FitAiActions',
  'FitAiSources',
  'FitAiAttachments',
  'FitAiThinking',
  'FitAiToolCall',
  'FitAiSuggestion',
]

const REQUIRED_CORE_COMPONENTS = [
  'FitConfigProvider',
  'FitMessageHost',
  'useMessage',
  'FitButton',
  'FitTag',
  'FitCard',
  'FitSelect',
  'FitSwitch',
  'FitDialog',
]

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

function importSpecifiers(content: string): { specifier: string; typeOnly: boolean }[] {
  const results: { specifier: string; typeOnly: boolean }[] = []
  for (const line of content.split(/\r?\n/)) {
    const typeImport = /^\s*import\s+type\s+/.test(line)
    const fromMatch = line.match(/(?:from\s+|import\s+)['"]([^'"]+)['"]/)
    if (fromMatch?.[1]) {
      results.push({
        specifier: fromMatch[1],
        typeOnly: typeImport || /^\s*import\s+type\b/.test(line),
      })
    }
    const sideEffect = line.match(/^\s*import\s+['"]([^'"]+)['"]/)
    if (sideEffect?.[1]) results.push({ specifier: sideEffect[1], typeOnly: false })
    const exportFrom = line.match(/^\s*export\s+(?:type\s+)?[^'"]*from\s+['"]([^'"]+)['"]/)
    if (exportFrom?.[1])
      results.push({ specifier: exportFrom[1], typeOnly: /^\s*export\s+type\b/.test(line) })
  }
  return results
}

describe('ai-workspace-example 包与构建配置', () => {
  it('workspace 包名、脚本与依赖仅使用现有 catalog 与 fit-ui / fit-ai workspace', () => {
    const pkg = JSON.parse(readAppFile('package.json')) as {
      name: string
      private?: boolean
      scripts?: Record<string, string>
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(pkg.name).toBe('@fit-apps/ai-workspace-example')
    expect(pkg.private).toBe(true)
    expect(pkg.scripts?.dev).toBe('vite')
    expect(pkg.scripts?.build).toBe('vite build')
    expect(pkg.dependencies).toEqual({
      '@geniusmanyxh/fit-ai': 'workspace:*',
      '@geniusmanyxh/fit-ui': 'workspace:*',
    })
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
      'markdown-it',
      'marked',
      'shiki',
      'highlight.js',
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

  it('Vite 配置使用 @vitejs/plugin-vue、strictPort 与 5163 默认端口', () => {
    const viteConfig = readAppFile('vite.config.ts')
    expect(viteConfig).toContain("import vue from '@vitejs/plugin-vue'")
    expect(viteConfig).toContain("import { defineConfig } from 'vite'")
    expect(viteConfig).toContain('FIT_AI_WORKSPACE_PORT')
    expect(viteConfig).toContain('5163')
    expect(viteConfig).toContain('strictPort: true')
  })

  it('index.html 与 Vapor 入口：createVaporApp + 主题防闪烁脚本', () => {
    const html = readAppFile('index.html')
    expect(html).toContain('lang="zh-CN"')
    expect(html).toContain('id="app"')
    expect(html).toContain('/src/main.ts')
    expect(html).toContain('data-fit-theme')
    const main = readAppFile('src/main.ts')
    expect(main).toContain('createVaporApp(')
    expect(main).toContain("mount('#app')")
    expect(main).not.toContain('createApp(')
    expect(main).toContain("import '@geniusmanyxh/fit-ui/style'")
  })
})

describe('ai-workspace-example 源码约束', () => {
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
    }
  })

  it('只导入公开包 API，禁止 @fit-internal / packages 源码 / 未公开子路径 / 第三方库', () => {
    const files = srcFiles()
    expect(files.length).toBeGreaterThanOrEqual(12)
    for (const file of files) {
      expect(file.content, file.path).not.toContain('@fit-internal')
      expect(file.content, file.path).not.toMatch(/from\s+['"](?:\.\.\/)+packages\//)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-(?:ui|ai)\/src/)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/internal/)
      for (const { specifier, typeOnly } of importSpecifiers(file.content)) {
        if (specifier.startsWith('.')) continue
        if (specifier === 'vue') continue
        if (specifier.startsWith('@geniusmanyxh/fit-ui')) {
          expect(ALLOWED_FIT_UI_SUBPATHS.has(specifier), `${file.path}: ${specifier}`).toBe(true)
          continue
        }
        if (specifier.startsWith('@geniusmanyxh/fit-ai')) {
          expect(ALLOWED_FIT_AI_SUBPATHS.has(specifier), `${file.path}: ${specifier}`).toBe(true)
          if (specifier === '@geniusmanyxh/fit-ai') {
            expect(typeOnly, `${file.path}: 根入口仅允许类型导入`).toBe(true)
          }
          continue
        }
        throw new Error(`${file.path}: 禁止的导入来源 ${specifier}`)
      }
    }
  })

  it('不发起真实网络请求，且源码中的外部链接仅限文档样例域名', () => {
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
      expect(file.content, file.path).not.toMatch(/url\(\s*['"]?https?:/)
    }
  })

  it('覆盖全部 Beta.3 新 AI 组件与既有 AI 组件，并按需组合核心组件', () => {
    const contents = srcFiles()
      .map((file) => file.content)
      .join('\n')
    for (const name of REQUIRED_AI_COMPONENTS) {
      expect(contents, `缺少 AI 组件使用：${name}`).toContain(name)
    }
    for (const name of REQUIRED_CORE_COMPONENTS) {
      expect(contents, `缺少核心组件使用：${name}`).toContain(name)
    }
    // 关键组件按子路径导入（值导入禁止走根入口）
    for (const subpath of [
      '@geniusmanyxh/fit-ai/conversations',
      '@geniusmanyxh/fit-ai/welcome',
      '@geniusmanyxh/fit-ai/prompts',
      '@geniusmanyxh/fit-ai/sender',
      '@geniusmanyxh/fit-ai/bubble-list',
      '@geniusmanyxh/fit-ai/bubble',
      '@geniusmanyxh/fit-ai/markdown',
      '@geniusmanyxh/fit-ai/actions',
      '@geniusmanyxh/fit-ai/sources',
      '@geniusmanyxh/fit-ai/attachments',
      '@geniusmanyxh/fit-ai/thinking',
      '@geniusmanyxh/fit-ai/tool-call',
      '@geniusmanyxh/fit-ai/suggestion',
    ]) {
      expect(contents, `缺少子路径导入：${subpath}`).toContain(`from '${subpath}'`)
    }
  })

  it('应用结构完整：入口、store、模拟流、数据、工具与视图组件', () => {
    for (const file of [
      'src/main.ts',
      'src/app.vue',
      'src/styles.css',
      'src/types.ts',
      'src/store.ts',
      'src/api/mock-stream.ts',
      'src/data/seed.ts',
      'src/data/answers.ts',
      'src/data/attachments.ts',
      'src/utils/format.ts',
      'src/components/app-header.vue',
      'src/components/conversation-sidebar.vue',
      'src/components/chat-panel.vue',
      'src/components/composer-panel.vue',
      'src/components/answer-inspector.vue',
      'src/components/simulation-panel.vue',
    ]) {
      expect(existsSync(resolve(APP_DIR, file)), file).toBe(true)
    }
    const app = readAppFile('src/app.vue')
    expect(app).toContain('FitConfigProvider')
    expect(app).toContain('FitMessageHost')
    expect(app).toContain('ConversationSidebar')
    expect(app).toContain('ChatPanel')
    expect(app).toContain('ComposerPanel')
    expect(app).toContain('AnswerInspector')
    expect(app).toContain('SimulationPanel')
    expect(app).toContain('store.dispose()')
  })

  it('本地模拟资源文件齐全（附件不请求外部 URL）', () => {
    const svg = readAppFile('public/mock-files/architecture.svg')
    expect(svg).toContain('<svg')
    expect(svg).toContain('</svg>')
    const md = readAppFile('public/mock-files/release-checklist.md')
    expect(md).toContain('#')
    expect(md.length).toBeGreaterThan(40)
  })
})
