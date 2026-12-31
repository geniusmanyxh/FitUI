import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

// 文档站点配置：基础组件 / AI 组件导航强制隔离，侧边栏由生成产物 docs-nav.json 驱动。
const docsRoot = fileURLToPath(new URL('..', import.meta.url))
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))

interface NavComponent {
  name: string
  dir: string
  docs: string
  description: string
  examples: string[]
  status: string
}

interface DocsNav {
  package: string
  kind: 'ui' | 'ai'
  categories: Record<string, NavComponent[]>
}

function readNav(pkg: 'ui' | 'ai'): DocsNav {
  const file = join(repoRoot, 'packages', pkg, 'src', 'generated', 'docs-nav.json')
  return JSON.parse(readFileSync(file, 'utf-8')) as DocsNav
}

const uiNav = readNav('ui')
const aiNav = readNav('ai')

const categoryLabels: Record<string, string> = {
  basic: '基础',
  form: '表单',
  data: '数据展示',
  nav: '导航',
  feedback: '反馈',
}

interface SidebarItem {
  text: string
  link?: string
  items?: SidebarItem[]
}

// 组件分区侧边栏：只消费本包 docs-nav.json，保证基础 / AI 导航互斥。
function buildComponentSidebar(nav: DocsNav, section: 'components' | 'ai'): SidebarItem[] {
  const sidebar: SidebarItem[] = [
    {
      text: '开始',
      items: [
        { text: '总览', link: `/${section}/` },
        { text: '安装', link: `/${section}/installation` },
      ],
    },
  ]
  for (const [key, label] of Object.entries(categoryLabels)) {
    const entries = nav.categories[key] ?? []
    if (entries.length === 0) continue
    sidebar.push({
      text: label,
      items: entries.map((entry) => ({ text: entry.name, link: `/${entry.docs}` })),
    })
  }
  return sidebar
}

// 组件 md 由 C 系列 / A 系列任务补充；尚未落盘的导航链接加入死链容忍列表。
function collectPendingLinks(): string[] {
  const pending: string[] = []
  for (const nav of [uiNav, aiNav]) {
    for (const entries of Object.values(nav.categories)) {
      for (const entry of entries) {
        if (!existsSync(join(docsRoot, `${entry.docs}.md`))) {
          pending.push(`/${entry.docs}`)
        }
      }
    }
  }
  return pending
}

export default defineConfig({
  lang: 'zh-CN',
  title: 'FitUI 2.0',
  description: 'FitUI 2.0 组件库文档 — Vue Vapor / Vite 8 / 深海青设计系统',
  ignoreDeadLinks: collectPendingLinks(),
  vite: {
    server: {
      port: Number(process.env.FIT_DOCS_PORT ?? 5105),
      strictPort: true,
    },
    resolve: {
      alias: {
        // docs 包禁新增依赖（frozen lockfile），协议源以 alias 指向 shared 源码。
        '@fit-internal/shared': join(repoRoot, 'packages', 'shared', 'src', 'index.ts'),
      },
    },
  },
  themeConfig: {
    nav: [
      { text: '指南', link: '/guide/introduction', activeMatch: '/guide/' },
      { text: '基础组件', link: '/components/', activeMatch: '/components/' },
      { text: 'AI 组件', link: '/ai/', activeMatch: '/ai/' },
      { text: '主题设计', link: '/theme/colors', activeMatch: '/theme/' },
      // Playground 地址：构建期环境变量覆盖，缺省本地 Lead 端口。
      { text: 'Playground', link: process.env.FIT_PLAYGROUND_URL ?? 'http://localhost:5100' },
      { text: '更新日志', link: '/changelog/', activeMatch: '/changelog/' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: '指南',
          items: [
            { text: '简介', link: '/guide/introduction' },
            { text: '安装', link: '/guide/installation' },
            { text: '快速上手', link: '/guide/quick-start' },
            { text: '订单管理参考应用', link: '/guide/reference-app' },
            { text: 'Vapor 渲染', link: '/guide/vapor' },
            { text: '国际化', link: '/guide/i18n' },
            { text: '从 1.x 迁移', link: '/guide/migration' },
            { text: '迁移参考应用', link: '/guide/migration-example' },
            { text: '常见问题', link: '/guide/faq' },
            { text: '已知限制', link: '/guide/known-limitations' },
          ],
        },
      ],
      '/components/': buildComponentSidebar(uiNav, 'components'),
      '/ai/': [
        ...buildComponentSidebar(aiNav, 'ai'),
        {
          text: '参考应用',
          items: [{ text: 'AI 工作台参考应用', link: '/ai/workspace-example' }],
        },
      ],
      '/theme/': [
        {
          text: '主题设计',
          items: [
            { text: '色彩', link: '/theme/colors' },
            { text: '暗色模式', link: '/theme/dark-mode' },
            { text: '设计令牌', link: '/theme/tokens' },
            { text: '组件状态矩阵', link: '/theme/states' },
            { text: '主题编辑器', link: '/theme/editor' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/geniusmanyxh/fit-ui' }],
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一页', next: '下一页' },
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除查询条件',
            backButtonTitle: '返回',
            noResultsText: '无法找到相关结果',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
        miniSearch: {
          searchOptions: {
            // 分区搜索隔离：组件页只搜本分区。函数经序列化还原，必须自包含（禁闭包引用）。
            filter: (result: { id: string }) => {
              if (typeof window === 'undefined') return true
              const path = window.location.pathname
              if (path.startsWith('/components/')) return result.id.startsWith('/components/')
              if (path.startsWith('/ai/')) return result.id.startsWith('/ai/')
              return true
            },
          },
        },
      },
    },
  },
})
