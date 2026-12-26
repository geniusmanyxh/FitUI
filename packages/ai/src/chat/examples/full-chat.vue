<script setup lang="ts" vapor>
// 组合聊天全链路演示（ADR-006 §4 内联自包含模拟流，禁 import playground 内部文件）：
// 发送 → pending → streaming 增量 → completed / 停止(cancelled) / 错误(内容保留)，
// abort-aware delay：句柄 + abort 监听 clearTimeout，卸载 abort 无悬空计时器（O-4 范式）。
import { computed, onUnmounted, reactive, ref } from 'vue'
import { FitAiChat } from '../index'
import type { FitAiMessage, FitAiPrompt } from '../../types'

const messages = ref<FitAiMessage[]>([
  {
    id: 'greeting',
    role: 'assistant',
    content: '你好，我是 Fit 助手，试试下方提示词或直接输入。',
    status: 'completed',
  },
])
const input = ref('')
const loading = ref(false)
const failNext = ref(false)
let controller: AbortController | null = null
let seed = 0

const prompts: FitAiPrompt[] = [
  { id: 'intro', label: '自我介绍', content: '请介绍一下你自己' },
  { id: 'plan', label: '制定计划', content: '帮我制定一份学习计划' },
]

const lastStatus = computed(() => messages.value[messages.value.length - 1]?.status ?? '')

/** abort-aware delay：abort 时 clearTimeout 并立即 resolve，不留悬空计时器。 */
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

/** 内联模拟流：pending 400ms → 每 60ms 一段增量。业务侧替换为真实模型请求（SSE / fetch 流）。 */
async function* mockReply(signal: AbortSignal, fail: boolean): AsyncGenerator<string> {
  await delay(400, signal)
  if (signal.aborted) return
  const chunks = ['你好', '，我是', ' Fit 助手', '。很高兴', '为你服务', '！']
  let index = 0
  for (const chunk of chunks) {
    if (fail && index === 3) throw new Error('模拟网络错误')
    yield chunk
    index += 1
    await delay(60, signal)
    if (signal.aborted) return
  }
}

async function send(text: string) {
  if (!text.trim() || loading.value) return
  const fail = failNext.value
  failNext.value = false
  messages.value.push({ id: `u-${++seed}`, role: 'user', content: text, status: 'completed' })
  const reply = reactive<FitAiMessage>({
    id: `a-${seed}`,
    role: 'assistant',
    content: '',
    status: 'pending',
  })
  messages.value.push(reply)
  input.value = ''
  loading.value = true
  controller = new AbortController()
  const signal = controller.signal
  try {
    for await (const chunk of mockReply(signal, fail)) {
      if (reply.status === 'pending') reply.status = 'streaming'
      reply.content += chunk
    }
    reply.status = signal.aborted ? 'cancelled' : 'completed'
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

function onPromptSelect(item: FitAiPrompt) {
  input.value = item.content
}

onUnmounted(() => controller?.abort()) // 卸载清理
</script>

<template>
  <div class="full-chat-example" data-testid="full-chat">
    <div class="full-chat-example__toolbar">
      <button
        type="button"
        class="full-chat-example__btn"
        :class="{ 'is-active': failNext }"
        :aria-pressed="failNext"
        data-testid="full-chat-fail-next"
        @click="failNext = !failNext"
      >
        下次回复模拟失败
      </button>
      <span class="full-chat-example__status">
        末条状态：<code data-testid="full-chat-status">{{ lastStatus }}</code>
      </span>
    </div>
    <FitAiChat
      v-model="input"
      class="full-chat-example__chat"
      :items="messages"
      :prompts="prompts"
      :loading="loading"
      label="模拟会话"
      @submit="send"
      @stop="stop"
      @prompt-select="onPromptSelect"
    />
  </div>
</template>

<style>
.full-chat-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 640px;
}
.full-chat-example__toolbar {
  display: flex;
  align-items: center;
  gap: var(--fit-space-12);
}
.full-chat-example__btn {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-font-size-body);
  cursor: pointer;
}
.full-chat-example__btn.is-active {
  border-color: var(--fit-color-danger);
  color: var(--fit-color-danger);
}
.full-chat-example__status {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
}
.full-chat-example__chat {
  height: 480px;
}
</style>
