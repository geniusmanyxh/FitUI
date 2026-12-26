<script setup lang="ts" vapor>
import { FitAiMarkdown } from '../index'

const content = `支持代码块高亮（shiki 按需异步加载，加载前等宽纯文本降级）：

\`\`\`js
// 计算斐波那契数列
function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}
\`\`\`

\`\`\`ts
interface User {
  name: string
  age: number
}
\`\`\`

\`\`\`plaintext
纯文本代码块不触发高亮加载
const x = 1
\`\`\`
`
</script>

<template>
  <div class="markdown-code-example">
    <FitAiMarkdown :content="content" data-testid="markdown-code" />
  </div>
</template>

<style>
.markdown-code-example {
  max-width: 560px;
}
</style>
