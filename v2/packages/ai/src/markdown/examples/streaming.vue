<script setup lang="ts" vapor>
// 流式增量演示：内联自包含 timer 模拟模型逐字返回（业务侧真实场景由模型请求驱动）。
import { onScopeDispose, ref } from 'vue'
import { FitAiMarkdown } from '../index'

const FULL = `流式输出中，段落会随内容追加增量渲染。

第一段完成后追加第二段，既有块 DOM 不重建。

\`\`\`js
const answer = 42 // 代码块随流式补全后异步高亮
\`\`\`

输出完成。`

const content = ref('')
const running = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
onScopeDispose(() => clearInterval(timer))

function start(): void {
  clearInterval(timer)
  content.value = ''
  running.value = true
  let cursor = 0
  timer = setInterval(() => {
    cursor += 4
    content.value = FULL.slice(0, cursor)
    if (cursor >= FULL.length) {
      clearInterval(timer)
      running.value = false
    }
  }, 50)
}
</script>

<template>
  <div class="markdown-streaming-example">
    <button
      type="button"
      class="markdown-streaming-example__btn"
      data-testid="markdown-streaming-start"
      :disabled="running"
      @click="start"
    >
      {{ running ? '生成中…' : '开始流式演示' }}
    </button>
    <FitAiMarkdown :content="content" data-testid="markdown-streaming" />
  </div>
</template>

<style>
.markdown-streaming-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.markdown-streaming-example__btn {
  justify-self: start;
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-font-size-body);
  cursor: pointer;
}
.markdown-streaming-example__btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
