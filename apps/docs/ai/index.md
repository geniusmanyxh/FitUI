---
outline: [2, 3]
---

<script setup>
import nav from '../../../packages/ai/src/generated/docs-nav.json'

const categoryLabels = {
  basic: '基础',
  form: '表单',
  data: '数据展示',
  nav: '导航',
  feedback: '反馈',
}
const categories = Object.entries(categoryLabels)
  .map(([key, label]) => ({ key, label, items: nav.categories[key] ?? [] }))
  .filter((category) => category.items.length > 0)
</script>

# AI 组件总览

`@geniusmanyxh/fit-ai` — 面向 AI 场景的独立组件库，与 [基础组件](/components/) 导航完全隔离，可单独安装使用。

安装方式见 [安装（AI 组件）](/ai/installation)；与基础组件库的关系、版本状态见
[常见问题](/guide/faq)，已知边界见[已知限制](/guide/known-limitations)，1.x 升级见
[从 1.x 迁移](/guide/migration)。

<div v-for="category in categories" :key="category.key">
  <h2>{{ category.label }}</h2>
  <ul>
    <li v-for="item in category.items" :key="item.dir">
      <a :href="`/${item.docs}`"><strong>{{ item.name }}</strong></a> — {{ item.description }}
    </li>
  </ul>
</div>

<p v-if="categories.length === 0">AI 组件文档建设中，组件清单发布后此处自动列出。</p>

## 首版组件规划

首版规划 6 个组件（ADR-006 §5），组件页由 A 系列任务交付；页面合并后上方清单自动列出并链接：

| 组件            | 职责       | 分类     | 文档路径         |
| --------------- | ---------- | -------- | ---------------- |
| FitAiChat       | 对话容器   | 导航     | `ai/chat`        |
| FitAiBubble     | 消息气泡   | 数据展示 | `ai/bubble`      |
| FitAiBubbleList | 消息列表   | 数据展示 | `ai/bubble-list` |
| FitAiSender     | 输入发送器 | 表单     | `ai/sender`      |
| FitAiMarkdown   | 流式渲染   | 数据展示 | `ai/markdown`    |
| FitAiPrompts    | 提示词集   | 导航     | `ai/prompts`     |

## 聊天示例框架

AI 组件全部**受控**：组件只负责渲染与交互事件，**模型请求由业务侧负责**。
组件文档示例统一采用「内联模拟流」范式（ADR-006 §4 冻结模式）：

- timer 逐段增量：内联 async generator + `setTimeout` 模拟流式返回，逐段追加 `content`；
- 停止 / 取消：`AbortController` 中断流，消息状态置 `cancelled`；
- 错误路径：`try/catch` 捕获后置 `error`，已产出内容保留；
- 状态流转：`FitAiMessage.status` 按 `pending → streaming → completed / cancelled / error` 推进；
- 卸载清理：`onUnmounted` 中 `abort()`，避免离开页面后继续写入。

> 模拟流工具 `createMockStream`（`apps/playground/src/ai-mock.ts`）仅供 Playground 与
> 质量任务内部消费，**禁止进入组件示例源码**；文档示例一律使用下方内联范式。

可复制的完整示例（Vapor SFC，组件 API 以各组件页为准）：

```vue
<script setup lang="ts" vapor>
import { onUnmounted, reactive, ref } from 'vue'
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
import { FitAiBubbleList } from '@geniusmanyxh/fit-ai/bubble-list'
import { FitAiSender } from '@geniusmanyxh/fit-ai/sender'
import type { FitAiMessage } from '@geniusmanyxh/fit-ai'

const messages = ref<FitAiMessage[]>([])
const input = ref('')
const loading = ref(false)
let controller: AbortController | null = null
let seed = 0

// abort-aware delay：abort 时 clearTimeout 并立即 resolve，不留悬空计时器
function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      resolve()
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

// 内联模拟流：timer 逐段增量。业务侧把这里替换为真实模型请求（SSE / fetch 流）。
async function* mockReply(signal: AbortSignal): AsyncGenerator<string> {
  for (const chunk of ['你好', '，我是', ' AI 助手', '，有什么可以帮你？']) {
    await delay(80, signal)
    if (signal.aborted) return
    yield chunk
  }
}

async function send(text: string) {
  if (!text.trim() || loading.value) return
  messages.value.push({ id: `u-${++seed}`, role: 'user', content: text, status: 'completed' })
  const reply = reactive<FitAiMessage>({
    id: `a-${++seed}`,
    role: 'assistant',
    content: '',
    status: 'pending',
  })
  messages.value.push(reply)
  input.value = ''
  loading.value = true
  controller = new AbortController()
  try {
    reply.status = 'streaming'
    for await (const chunk of mockReply(controller.signal)) {
      reply.content += chunk // 逐段增量，组件随 content 变化流式渲染
    }
    reply.status = controller.signal.aborted ? 'cancelled' : 'completed'
  } catch {
    reply.status = 'error' // 错误路径：已产出内容保留
  } finally {
    loading.value = false
    controller = null
  }
}

function stop() {
  controller?.abort()
}

onUnmounted(() => controller?.abort()) // 卸载清理
</script>

<template>
  <FitAiChat>
    <FitAiBubbleList :items="messages" />
    <button v-if="loading" type="button" @click="stop">停止生成</button>
    <FitAiSender v-model="input" :loading="loading" @submit="send" />
  </FitAiChat>
</template>
```
