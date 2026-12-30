import type { FitAiAttachment } from '@geniusmanyxh/fit-ai/attachments'
import type { FitAiSource } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai/suggestion'
import type { MockAnswerPlan } from '../api/mock-stream'
import { splitAnswerChunks } from '../utils/format'

/** 本地模拟回答模板类别。 */
export type AnswerKind = 'architecture' | 'aiStyle' | 'vapor' | 'release'

/** 四类确定性回答 Markdown（含标题 / 列表 / 加粗 / 行内代码 / 围栏代码块）。 */
export const ANSWER_TEMPLATES: Record<AnswerKind, string> = {
  architecture: `## 组件架构

**FitUI 2.0** 采用 Vue Vapor 运行时与分层架构：核心组件按子路径提供，AI 组件独立成包，样式随入口按需加载。

- 核心组件：表单、数据展示与反馈组件只消费公开子路径入口
- AI 组件：会话、气泡、输入与消息辅助组件保持受控，不发起模型请求
- 共享层：主题令牌与语言字典统一由 \`FitConfigProvider\` 注入

下面是一个最小 Vite 配置示例：

\`\`\`ts
// vite.config.ts
export default defineConfig({
  plugins: [vue()],
})
\`\`\`

应用层负责模型请求、鉴权与持久化；组件只渲染状态并抛出交互事件。`,
  aiStyle: `## AI 组件按需样式

**按需加载**的关键是组件子路径入口：每个入口只引入自身与依赖样式，未使用的组件不会进入产物。

- 值导入一律走子路径，例如 \`@geniusmanyxh/fit-ai/sender\`
- 根入口仅用于类型导入，例如 \`FitAiMessage\` 等消息类型
- 全量样式入口 \`@geniusmanyxh/fit-ai/style\` 仅用于原型验证

\`\`\`ts
import { FitAiSender } from '@geniusmanyxh/fit-ai/sender'
import type { FitAiMessage } from '@geniusmanyxh/fit-ai'

const draft: FitAiMessage = { id: 'm-1', role: 'assistant', content: '' }
\`\`\`

样式只引用设计令牌与语义变量，明暗主题自动切换。`,
  vapor: `## Vapor 与虚拟 DOM 对比

**Vue Vapor** 直接生成细粒度 DOM 更新，不经过虚拟 DOM 树，适合高频流式文本场景。

- 更新粒度：Vapor 直接绑定节点，流式增量只更新变化的内容块
- 内存占用：无需维护 VNode 树与 Diff 临时对象
- 编写方式：应用使用 \`createVaporApp()\`，组件使用 \`<script setup lang="ts" vapor>\`

\`\`\`ts
import { createVaporApp } from 'vue'
import App from './app.vue'

createVaporApp(App).mount('#app')
\`\`\`

迁移时注意：组件内避免 \`h()\`、JSX 与实例逃逸写法，双向绑定使用 \`defineModel()\`。`,
  release: `## 发布前检查清单

**发布检查**按门禁顺序执行，任何一步失败都应停止发布并回滚候选版本。

- 静态检查：\`pnpm lint\`、\`pnpm format:check\` 与 \`pnpm typecheck\`
- 构建与消费：\`pnpm build:ui\`、\`pnpm build:ai\`、\`pnpm test:consumer\`
- 浏览器验收：定向 e2e、视觉基准与无障碍用例全部通过
- 文档同步：\`pnpm docs:build\` 与 \`pnpm --filter @fit-apps/docs check:api\`

\`\`\`bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm ai-workspace-example:build
\`\`\`

清单完成后归档门禁日志与交付报告。`,
}

/** 各模板对应的来源引用（含安全外链与本地无链接来源）。 */
export const ANSWER_SOURCES: Record<AnswerKind, FitAiSource[]> = {
  architecture: [
    {
      id: 'src-arch',
      title: 'FitUI 2.0 组件架构指南',
      url: 'https://fitui.example.com/guide/architecture',
      snippet: 'Vapor 运行时、按需样式与受控组件设计',
      site: 'fitui.example.com',
    },
    {
      id: 'src-vite',
      title: 'Vite 配置参考',
      url: 'https://fitui.example.com/guide/vite',
      snippet: '冻结工具链与插件配置示例',
      site: 'fitui.example.com',
    },
    {
      id: 'src-local',
      title: '本地知识库：组件命名约定',
      snippet: '核心组件 Fit* / AI 组件 FitAi* 的命名与目录约定',
      site: '本地知识库',
    },
    {
      id: 'src-release',
      title: '发布前检查清单',
      url: 'https://fitui.example.com/guide/release',
      snippet: '门禁、视觉与无障碍验收清单',
      site: 'fitui.example.com',
    },
  ],
  aiStyle: [
    {
      id: 'src-style',
      title: 'AI 组件按需样式说明',
      url: 'https://fitui.example.com/ai/installation',
      snippet: '子路径入口自动加载主题与依赖样式',
      site: 'fitui.example.com',
    },
    {
      id: 'src-vite',
      title: 'Vite 配置参考',
      url: 'https://fitui.example.com/guide/vite',
      snippet: '冻结工具链与插件配置示例',
      site: 'fitui.example.com',
    },
    {
      id: 'src-local-style',
      title: '本地知识库：样式令牌清单',
      snippet: '组件只引用设计令牌与语义变量',
      site: '本地知识库',
    },
  ],
  vapor: [
    {
      id: 'src-vapor',
      title: 'Vue Vapor 渲染指南',
      url: 'https://fitui.example.com/guide/vapor',
      snippet: '细粒度 DOM 更新与编写约束',
      site: 'fitui.example.com',
    },
    {
      id: 'src-local-vapor',
      title: '本地知识库：Vapor 强制规范',
      snippet: 'createVaporApp、script setup vapor 与清理要求',
      site: '本地知识库',
    },
  ],
  release: [
    {
      id: 'src-release',
      title: '发布前检查清单',
      url: 'https://fitui.example.com/guide/release',
      snippet: '门禁、视觉与无障碍验收清单',
      site: 'fitui.example.com',
    },
    {
      id: 'src-local-release',
      title: '本地知识库：门禁流程',
      snippet: 'verify 与 verify-release 串行步骤说明',
      site: '本地知识库',
    },
  ],
}

/** 各模板对应的后续问题（点击填入输入区）。 */
export const ANSWER_SUGGESTIONS: Record<AnswerKind, FitAiSuggestionItem[]> = {
  architecture: [
    { id: 'q-arch-1', label: '能否给出完整的最小示例？', description: '包含入口、样式与主题配置' },
    { id: 'q-arch-2', label: 'AI 组件如何做到按需加载样式？', description: '子路径入口与样式隔离' },
    {
      id: 'q-arch-3',
      label: '对比 Vue Vapor 与虚拟 DOM 的差异。',
      description: '流式场景下的更新粒度',
    },
  ],
  aiStyle: [
    { id: 'q-style-1', label: '生成一份发布前检查清单。', description: '门禁顺序与命令' },
    {
      id: 'q-style-2',
      label: '对比 Vue Vapor 与虚拟 DOM 的差异。',
      description: '流式场景下的更新粒度',
    },
  ],
  vapor: [
    {
      id: 'q-vapor-1',
      label: '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。',
      description: '分层架构与配置',
    },
    {
      id: 'q-vapor-2',
      label: 'AI 组件如何做到按需加载样式？',
      description: '子路径入口与样式隔离',
    },
  ],
  release: [
    {
      id: 'q-release-1',
      label: '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。',
      description: '分层架构与配置',
    },
    {
      id: 'q-release-2',
      label: 'AI 组件如何做到按需加载样式？',
      description: '子路径入口与样式隔离',
    },
  ],
}

/** 按提示词关键词选择回答模板（默认 architecture）。 */
export function selectAnswerKind(promptText: string): AnswerKind {
  const text = promptText.toLowerCase()
  if (text.includes('发布') || text.includes('检查清单')) return 'release'
  if (text.includes('样式') || text.includes('按需') || text.includes('ai 组件')) return 'aiStyle'
  if (text.includes('vapor') || text.includes('虚拟 dom')) return 'vapor'
  return 'architecture'
}

/** 构造一次本地模拟回答计划（分片 / 来源 / 后续问题 / 工具调用 / 思考步骤）。 */
export function buildAnswerPlan(
  promptText: string,
  attachments: FitAiAttachment[] = [],
): MockAnswerPlan {
  const kind = selectAnswerKind(promptText)
  const names = attachments.map((item) => item.name)
  const attachmentLine =
    names.length > 0
      ? `> 已结合附件：${names.map((name) => `\`${name}\``).join('、')} 进行分析。\n\n`
      : ''
  const markdown = `${attachmentLine}${ANSWER_TEMPLATES[kind]}`
  const query = promptText.trim().replace(/\s+/g, ' ').replaceAll('"', "'").slice(0, 40)
  const attachmentSuffix = names.length > 0 ? `，并结合附件：${names.join('、')}` : ''
  return {
    chunks: splitAnswerChunks(markdown, 36),
    sources: ANSWER_SOURCES[kind].map((source) => ({ ...source })),
    suggestions: ANSWER_SUGGESTIONS[kind].map((item) => ({ ...item })),
    toolCall: {
      name: 'search_docs',
      title: '检索本地知识库',
      arguments: `{"query":"${query}","scope":"local","kind":"${kind}","attachments":[${names.map((name) => `"${name}"`).join(',')}]}`,
      result: `命中 3 条本地资料（${kind}）${attachmentSuffix}`,
    },
    thinking: {
      content: '正在分析问题并检索本地知识库…',
      steps: [
        { id: 'analyze', label: '理解问题' },
        { id: 'retrieve', label: '检索本地知识库' },
        { id: 'compose', label: '组织回答' },
      ],
    },
  }
}
