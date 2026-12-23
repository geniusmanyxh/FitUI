import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const require = createRequire(import.meta.url)

// 根入口 vue 是 Node CJS，无 Vapor 运行时 API；测试必须用浏览器 ESM bundler 构建
// （ADR-001 第 2 条，此配置不得回退）
const vueEsmBundler = fileURLToPath(
  new URL('./node_modules/vue/dist/vue.runtime.esm-bundler.js', import.meta.url),
)

// projects 模式下 @vue/* 的 deps.inline 不一定被继承，且默认 server 条件含 "node"
// 会把 @vue/* 解析到 CJS index.js（无 initFeatureFlags 等 Vapor API）。
// 显式把 @vue/* 也 alias 到 esm-bundler 构建：该文件名命中 vitest 默认 inline 规则，
// 保证整条依赖链单一 ESM bundler 构建，与 ADR-001 第 2 条一致。
const vuePkgDir = dirname(require.resolve('vue/package.json'))
const vueRuntimePackages = ['runtime-dom', 'runtime-core', 'runtime-vapor', 'shared', 'reactivity']
const vueAliases = [
  { find: /^vue$/, replacement: vueEsmBundler },
  ...vueRuntimePackages.map((pkg) => ({
    find: new RegExp(`^@vue/${pkg}$`),
    replacement: join(
      dirname(require.resolve(`@vue/${pkg}/package.json`, { paths: [vuePkgDir] })),
      'dist',
      `${pkg}.esm-bundler.js`,
    ),
  })),
]

// vue 及其 @vue/* 依赖内联处理，保证与 alias 指向同一份模块（ADR-001 第 2 条，不得回退）
const vueInlineDeps = { deps: { inline: ['vue', /^@vue\//] } }

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: vueAliases },
  test: {
    maxWorkers: 2,
    server: vueInlineDeps,
    projects: [
      {
        // 项目自包含声明插件/alias/inline，避免继承歧义导致 vue 双构建混用
        plugins: [vue()],
        resolve: { alias: vueAliases },
        test: {
          name: 'unit',
          environment: 'jsdom',
          include: ['packages/*/src/**/__tests__/**/*.test.ts', 'tests/unit/**/*.test.ts'],
          server: vueInlineDeps,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['packages/*/src/**', 'internal/testing/src/**'],
      exclude: [
        // 仅限生成代码 / 声明 / 纯示例 / 测试自身，不排除业务逻辑：
        '**/__tests__/**', // 测试文件自身
        '**/examples/**', // 纯示例（不参与发布）
        '**/*.d.ts', // 类型声明
        '**/types.ts', // 纯类型声明文件
        '**/component.meta.ts', // 组件元信息声明（生成器输入）
        'packages/*/src/index.ts', // 生成器产出的全局 barrel 入口
        'internal/testing/src/playwright/**', // 浏览器侧助手，由 Playwright 套件覆盖
      ],
      thresholds: {
        statements: 90,
        lines: 90,
        functions: 90,
        branches: 85,
      },
    },
  },
})
