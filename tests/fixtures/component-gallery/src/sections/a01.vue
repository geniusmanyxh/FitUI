<script setup lang="ts" vapor>
// A01 分片：AiBubble 角色 × 状态矩阵 + AiMarkdown 排版/代码高亮 × 明暗。
// 主题由外层 app.vue 驱动；全部为静态摆拍（固定消息、无计时器），保证视觉基准稳定。
// gallery 宿主未声明 fit-ai 依赖（依赖冻结），参照 C01 图标先例经相对路径引源码入口。
import { FitAiBubble } from '../../../../../packages/ai/src/bubble/index'
import { FitAiMarkdown } from '../../../../../packages/ai/src/markdown/index'
import type { FitAiMessage } from '../../../../../packages/ai/src/types'

const messages: FitAiMessage[] = [
  { id: 'g1', role: 'system', content: '会话已开始', status: 'completed' },
  { id: 'g2', role: 'user', content: '帮我介绍一下 **FitUI**', status: 'completed' },
  {
    id: 'g3',
    role: 'assistant',
    content: 'FitUI 是 Vapor 组件库：\n\n- 语义 tokens 明暗自适应\n- [文档](https://example.com)',
    status: 'completed',
  },
]

const statusMessages: FitAiMessage[] = [
  { id: 'g4', role: 'assistant', content: '', status: 'pending' },
  { id: 'g5', role: 'assistant', content: '正在逐步输出内容', status: 'streaming' },
  { id: 'g6', role: 'assistant', content: '网络中断', status: 'error' },
  { id: 'g7', role: 'assistant', content: '已输出的部分回答', status: 'cancelled' },
]

const markdownText = `# 回答标题

**加粗** 与 *斜体*，行内代码 \`npm run dev\`，[外部链接](https://example.com)。

- 要点一
- 要点二

> 引用块：软换行开启，
同段换行渲染为换行符。

| 参数 | 说明 |
| ---- | ---- |
| content | Markdown 原文 |
`

const codeText = `支持代码块高亮（shiki 按需异步加载）：

\`\`\`js
// 计算斐波那契数列
function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}
\`\`\`

\`\`\`plaintext
纯文本代码块不触发高亮加载
const x = 1
\`\`\`
`
</script>

<template>
  <div data-testid="gallery-a01">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">AiBubble 角色 × 状态</h2>
      <ul class="a01-bubble-list" data-testid="gallery-a01-roles">
        <li v-for="message in messages" :key="message.id">
          <FitAiBubble :message="message" />
        </li>
      </ul>
      <ul class="a01-bubble-list" data-testid="gallery-a01-status">
        <li v-for="message in statusMessages" :key="message.id">
          <FitAiBubble :message="message" />
        </li>
      </ul>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">AiMarkdown 排版与代码高亮</h2>
      <div class="fit-gallery__row a01-md-row">
        <div class="a01-md-cell">
          <FitAiMarkdown :content="markdownText" data-testid="gallery-a01-markdown" />
        </div>
        <div class="a01-md-cell">
          <FitAiMarkdown :content="codeText" data-testid="gallery-a01-code" />
        </div>
      </div>
    </section>
  </div>
</template>

<style>
.a01-bubble-list {
  display: grid;
  gap: var(--fit-space-16);
  max-width: 560px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.a01-bubble-list + .a01-bubble-list {
  margin-top: var(--fit-space-16);
}
.a01-md-row {
  align-items: flex-start;
}
.a01-md-cell {
  flex: 1 1 320px;
  max-width: 480px;
}
</style>
