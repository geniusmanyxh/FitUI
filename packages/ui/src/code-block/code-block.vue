<script setup lang="ts" vapor>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useLocale } from '../locale'
import type { FitCodeToken } from './highlight'
import type { FitCodeBlockProps } from './types'

const {
  code = '',
  language = 'js',
  title = undefined,
  lineNumbers = false,
} = defineProps<FitCodeBlockProps>()
const { messages } = useLocale()
const resolvedTitle = computed(() => title ?? messages.value.codeBlock.title)

// ---------- 高亮异步按需（首屏不背高亮包；未加载完成前纯文本降级） ----------

const tokenLines = ref<FitCodeToken[][] | null>(null)
// 竞态保护：仅最后一次 code/language 变更的异步结果生效
let highlightSeq = 0

watch(
  () => [code, language] as const,
  ([codeValue, lang]) => {
    const seq = ++highlightSeq
    if (lang === 'plaintext' || !codeValue) {
      tokenLines.value = null
      return
    }
    import('./highlight')
      .then(({ highlight }) => {
        if (seq !== highlightSeq) return
        tokenLines.value = highlight(codeValue, lang)
      })
      .catch(() => {
        // chunk 加载失败优雅降级为纯文本（plainLines 兜底），不产生未处理 rejection
        if (seq === highlightSeq) tokenLines.value = null
      })
  },
  { immediate: true },
)

const plainLines = computed<FitCodeToken[][]>(() =>
  code.split('\n').map((text) => (text ? [{ text, type: 'plain' as const }] : [])),
)
// 空行以换行符占位，保持行高
const lines = computed<FitCodeToken[][]>(() =>
  (tokenLines.value ?? plainLines.value).map((line) =>
    line.length > 0 ? line : [{ text: '\n', type: 'plain' as const }],
  ),
)

// ---------- 复制（clipboard API 优先，降级 execCommand） ----------

const copied = ref<boolean | null>(null)
let feedbackTimer: ReturnType<typeof setTimeout> | undefined
onScopeDispose(() => clearTimeout(feedbackTimer))

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 权限拒绝等场景走降级路径
  }
  const textarea = document.createElement('textarea')
  try {
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

async function handleCopy(): Promise<void> {
  const ok = await writeClipboard(code)
  copied.value = ok
  clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => {
    copied.value = null
  }, 2000)
}

const feedbackText = computed(() =>
  copied.value === null
    ? ''
    : copied.value
      ? messages.value.codeBlock.copied
      : messages.value.codeBlock.copyFailed,
)
</script>

<template>
  <div class="fit-code-block">
    <div class="fit-code-block__header">
      <span class="fit-code-block__title">{{ resolvedTitle }}</span>
      <span class="fit-code-block__lang">{{ language }}</span>
      <span
        class="fit-code-block__feedback"
        :class="{ 'is-error': copied === false }"
        role="status"
        >{{ feedbackText }}</span
      >
      <button
        type="button"
        class="fit-code-block__copy"
        :aria-label="messages.codeBlock.copy"
        @click="handleCopy"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="2" />
          <path
            d="M5 15V6a2 2 0 0 1 2-2h9"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
    <pre
      class="fit-code-block__pre"
      tabindex="0"
      role="group"
      :aria-label="resolvedTitle"
    ><code class="fit-code-block__code"><span
        v-for="(line, index) in lines"
        :key="index"
        class="fit-code-block__line"
      ><span
          v-if="lineNumbers"
          class="fit-code-block__line-number"
          aria-hidden="true"
        >{{ index + 1 }}</span><span
          v-for="(token, tokenIndex) in line"
          :key="tokenIndex"
          class="fit-code-block__token"
          :class="`fit-code-block__token--${token.type}`"
        >{{ token.text }}</span></span></code></pre>
  </div>
</template>
