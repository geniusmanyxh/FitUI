import { defineConfig } from 'vitepress'

// 导航结构（基础组件 / AI 组件强制隔离）由 D01 任务实现。
export default defineConfig({
  lang: 'zh-CN',
  title: 'FitUI 2.0',
  description: 'FitUI 2.0 组件库文档 — Vue Vapor / Vite 8 / 深海青设计系统',
  vite: {
    server: {
      port: Number(process.env.FIT_DOCS_PORT ?? 5200),
      strictPort: true,
    },
  },
})
