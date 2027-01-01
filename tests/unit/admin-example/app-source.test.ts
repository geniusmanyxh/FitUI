// C15 订单管理参考应用：源码约束静态检查（Vapor 强制、公开包 API、无内部导入、无真实网络请求）。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { v2Root } from '../../package/helpers'

const APP_DIR = resolve(v2Root, 'apps/admin-example')
const SRC_DIR = resolve(APP_DIR, 'src')

const ALLOWED_FIT_UI_SUBPATHS = new Set([
  '@geniusmanyxh/fit-ui',
  '@geniusmanyxh/fit-ui/style',
  '@geniusmanyxh/fit-ui/alert',
  '@geniusmanyxh/fit-ui/button',
  '@geniusmanyxh/fit-ui/card',
  '@geniusmanyxh/fit-ui/checkbox',
  '@geniusmanyxh/fit-ui/config-provider',
  '@geniusmanyxh/fit-ui/date-picker',
  '@geniusmanyxh/fit-ui/date-range-picker',
  '@geniusmanyxh/fit-ui/dialog',
  '@geniusmanyxh/fit-ui/drawer',
  '@geniusmanyxh/fit-ui/empty',
  '@geniusmanyxh/fit-ui/form',
  '@geniusmanyxh/fit-ui/grid',
  '@geniusmanyxh/fit-ui/input',
  '@geniusmanyxh/fit-ui/input-number',
  '@geniusmanyxh/fit-ui/loading',
  '@geniusmanyxh/fit-ui/message',
  '@geniusmanyxh/fit-ui/pagination',
  '@geniusmanyxh/fit-ui/select',
  '@geniusmanyxh/fit-ui/space',
  '@geniusmanyxh/fit-ui/switch',
  '@geniusmanyxh/fit-ui/table',
  '@geniusmanyxh/fit-ui/tabs',
  '@geniusmanyxh/fit-ui/tag',
  '@geniusmanyxh/fit-ui/textarea',
  '@geniusmanyxh/fit-ui/upload',
])

function walk(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

function readAppFile(name: string): string {
  return readFileSync(resolve(APP_DIR, name), 'utf-8')
}

function srcFiles(): { path: string; content: string }[] {
  return walk(SRC_DIR).map((file) => ({
    path: relative(APP_DIR, file).replaceAll('\\', '/'),
    content: readFileSync(file, 'utf-8'),
  }))
}

describe('admin-example 包与构建配置', () => {
  it('workspace 包名、脚本与依赖仅使用现有 catalog 与 workspace fit-ui', () => {
    const pkg = JSON.parse(readAppFile('package.json')) as {
      name: string
      private?: boolean
      scripts?: Record<string, string>
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(pkg.name).toBe('@fit-apps/admin-example')
    expect(pkg.private).toBe(true)
    expect(pkg.scripts?.dev).toBe('vite')
    expect(pkg.scripts?.build).toBe('vite build')
    expect(pkg.dependencies).toEqual({ '@geniusmanyxh/fit-ui': 'workspace:*' })
    expect(pkg.devDependencies).toEqual({
      '@vitejs/plugin-vue': 'catalog:',
      vite: 'catalog:',
      vue: 'catalog:',
    })
    const allDeps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    for (const forbidden of ['vue-router', 'pinia', 'vuex', 'axios', 'react-router']) {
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

  it('Vite 配置使用 @vitejs/plugin-vue、strictPort 与 5148 默认端口', () => {
    const viteConfig = readAppFile('vite.config.ts')
    expect(viteConfig).toContain("import vue from '@vitejs/plugin-vue'")
    expect(viteConfig).toContain("import { defineConfig } from 'vite'")
    expect(viteConfig).toContain('FIT_ADMIN_PORT')
    expect(viteConfig).toContain('5148')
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
  })
})

describe('admin-example 源码约束', () => {
  it('全部 .vue 使用 <script setup lang="ts" vapor> 且无 VDOM/实例逃逸写法', () => {
    const files = srcFiles().filter((file) => file.path.endsWith('.vue'))
    expect(files.length).toBeGreaterThanOrEqual(5)
    for (const file of files) {
      expect(file.content, file.path).toMatch(/<script setup lang="ts" vapor>/)
      expect(file.content, file.path).not.toContain('getCurrentInstance')
      expect(file.content, file.path).not.toMatch(/\bh\(/)
      expect(file.content, file.path).not.toContain('@ts-ignore')
      expect(file.content, file.path).not.toContain('@ts-expect-error')
      expect(file.content, file.path).not.toContain('v-html')
    }
  })

  it('只导入公开包 API，禁止 @fit-internal / packages 源码 / 未公开子路径', () => {
    const files = srcFiles()
    expect(files.length).toBeGreaterThanOrEqual(8)
    for (const file of files) {
      expect(file.content, file.path).not.toContain('@fit-internal')
      expect(file.content, file.path).not.toMatch(/from\s+['"](?:\.\.\/)+packages\//)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/src/)
      expect(file.content, file.path).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui\/internal/)
      const specifiers = [...file.content.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)].map(
        (match) => match[1] ?? '',
      )
      for (const specifier of specifiers) {
        if (!specifier.startsWith('@geniusmanyxh/fit-ui')) continue
        expect(ALLOWED_FIT_UI_SUBPATHS.has(specifier), `${file.path}: ${specifier}`).toBe(true)
      }
    }
  })

  it('不发起真实网络请求（无 fetch / XHR / WebSocket / axios / sendBeacon）', () => {
    for (const file of srcFiles()) {
      expect(file.content, file.path).not.toMatch(/\bfetch\s*\(/)
      expect(file.content, file.path).not.toContain('XMLHttpRequest')
      expect(file.content, file.path).not.toContain('WebSocket')
      expect(file.content, file.path).not.toContain('axios')
      expect(file.content, file.path).not.toContain('sendBeacon')
    }
  })

  it('应用结构完整：入口、store、模拟 API、视图与抽屉组件', () => {
    for (const file of [
      'src/main.ts',
      'src/app.vue',
      'src/styles.css',
      'src/types.ts',
      'src/store.ts',
      'src/data/seed.ts',
      'src/api/mock-api.ts',
      'src/components/app-header.vue',
      'src/components/orders-view.vue',
      'src/components/customer-select.vue',
      'src/components/order-drawer.vue',
      'src/components/debug-view.vue',
      'src/utils/error-focus.ts',
    ]) {
      expect(existsSync(resolve(APP_DIR, file)), file).toBe(true)
    }
    const app = readAppFile('src/app.vue')
    expect(app).toContain('FitConfigProvider')
    expect(app).toContain('FitMessageHost')
    expect(app).toContain('OrdersView')
    expect(app).toContain('DebugView')
    expect(app).toContain('OrderDrawer')
  })

  it('N02 移动摘要布局：订单卡片、可展开详情、排序控件与筛选折叠', () => {
    const orders = readAppFile('src/components/orders-view.vue')
    expect(orders).toContain('admin-order-card')
    expect(orders).toContain('admin-card-toggle-')
    expect(orders).toContain('admin-card-detail-')
    expect(orders).toContain('admin-mobile-sort')
    expect(orders).toContain('admin-filter-toggle')
    expect(orders).toContain('admin-mobile-list')
    expect(orders).toContain('FitLoading')
    expect(orders).toContain('FitCheckbox')
    expect(orders).toContain('priorityDisplay')
    expect(orders).toContain('admin-priority-plain')
  })

  it('N02 编辑抽屉：内容占满、错误聚焦、保存防重复与失败重试入口', () => {
    const drawer = readAppFile('src/components/order-drawer.vue')
    expect(drawer).toContain('align-items: stretch')
    expect(drawer).toContain('focusFirstErrorField')
    expect(drawer).toContain('admin-save-retry')
    expect(drawer).toContain('store.saving')
    expect(drawer).toContain('order-drawer__save')
  })
})
