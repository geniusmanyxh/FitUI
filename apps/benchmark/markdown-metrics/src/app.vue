<script setup lang="ts" vapor>
import { onMounted, ref } from 'vue'
import { FitAiMarkdown } from '../../../../packages/ai/src/markdown/index'

declare global {
  interface Window {
    __FIT_METRICS__?: { showCode: () => void }
    __FIT_METRICS_READY__?: boolean
  }
}

const PLAIN = `# 纯文本回答

这是一段不含代码块的纯文本 Markdown 内容，用于验证无代码块时零高亮请求。

- 要点一：动态加载高亮库
- 要点二：未包含代码块时不加载高亮依赖
`

const WITH_CODE = `# 代码高亮回答

下面是一个 JavaScript 代码块：

\`\`\`js
function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}
\`\`\`

结束。
`

const content = ref(PLAIN)

onMounted(() => {
  window.__FIT_METRICS__ = {
    showCode: () => {
      content.value = WITH_CODE
    },
  }
  window.__FIT_METRICS_READY__ = true
})
</script>

<template>
  <div class="markdown-metrics-app">
    <FitAiMarkdown :content="content" />
  </div>
</template>
