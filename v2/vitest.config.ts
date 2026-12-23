import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    // vue 的 Node 入口（index.mjs/CJS）不导出 Vapor API（createVaporApp 等），
    // 单测必须走 esm-bundler 构建，与 Vite 应用侧行为一致。
    alias: [
      { find: /^vue$/, replacement: 'vue/dist/vue.runtime.esm-bundler.js' },
      {
        find: /^@vue\/runtime-dom$/,
        replacement: '@vue/runtime-dom/dist/runtime-dom.esm-bundler.js',
      },
      {
        find: /^@vue\/runtime-core$/,
        replacement: '@vue/runtime-core/dist/runtime-core.esm-bundler.js',
      },
      {
        find: /^@vue\/runtime-vapor$/,
        replacement: '@vue/runtime-vapor/dist/runtime-vapor.esm-bundler.js',
      },
      { find: /^@vue\/reactivity$/, replacement: '@vue/reactivity/dist/reactivity.esm-bundler.js' },
      { find: /^@vue\/shared$/, replacement: '@vue/shared/dist/shared.esm-bundler.js' },
    ],
  },
  test: {
    environment: 'jsdom',
    maxWorkers: 2,
    include: ['tests/unit/**/*.test.ts'],
    server: {
      deps: {
        // 内联 vue 运行时，确保 runtime-dom/runtime-vapor 统一解析到 esm-bundler，
        // 避免 Node CJS 与 bundler 双实例。
        inline: ['vue', /^@vue\//],
      },
    },
  },
})
