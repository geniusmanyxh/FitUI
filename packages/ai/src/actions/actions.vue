<script setup lang="ts" vapor>
import { computed, onScopeDispose, ref } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../locale'
import type { FitAiActionItem, FitAiActionsProps, FitAiFeedback } from './types'

const {
  content = undefined,
  copyable = true,
  retryable = true,
  feedbackable = true,
  feedback = null,
  actions = undefined,
  disabled = false,
  size: sizeProp = undefined,
  label = undefined,
} = defineProps<FitAiActionsProps>()
const emit = defineEmits<{
  copy: [payload: { text: string; ok: boolean }]
  retry: []
  feedback: [value: FitAiFeedback | null]
  'update:feedback': [value: FitAiFeedback | null]
  action: [item: FitAiActionItem]
}>()

const config = useConfig()
const { messages } = useFitAiLocale()

const COPY_RESET_DELAY = 1800

const size = computed(() => sizeProp ?? config.size.value)
const resolvedLabel = computed(() => label ?? messages.value.actions.label)
const resolvedDisabled = computed(() => disabled)
const hasContent = computed(() => typeof content === 'string' && content.trim() !== '')
const showCopy = computed(() => copyable && hasContent.value)
const resolvedActions = computed<FitAiActionItem[]>(() => actions ?? [])

type CopyStatus = 'idle' | 'copied' | 'failed'
const copyStatus = ref<CopyStatus>('idle')
let copyTimer: ReturnType<typeof setTimeout> | undefined
let disposed = false

const copyStatusText = computed(() => {
  if (copyStatus.value === 'copied') return messages.value.actions.copied
  if (copyStatus.value === 'failed') return messages.value.actions.copyFailed
  return ''
})

function clearCopyTimer() {
  if (copyTimer !== undefined) {
    clearTimeout(copyTimer)
    copyTimer = undefined
  }
}

function setCopyStatus(next: CopyStatus) {
  clearCopyTimer()
  copyStatus.value = next
  if (next === 'idle') return
  copyTimer = setTimeout(() => {
    copyTimer = undefined
    if (!disposed) copyStatus.value = 'idle'
  }, COPY_RESET_DELAY)
}

onScopeDispose(() => {
  disposed = true
  clearCopyTimer()
})

async function handleCopy() {
  if (resolvedDisabled.value || !showCopy.value) return
  const text = content ?? ''
  let ok = false
  try {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (clipboard && typeof clipboard.writeText === 'function') {
      await clipboard.writeText(text)
      ok = true
    }
  } catch {
    ok = false
  }
  if (disposed) return
  emit('copy', { text, ok })
  setCopyStatus(ok ? 'copied' : 'failed')
}

function handleRetry() {
  if (resolvedDisabled.value) return
  emit('retry')
}

function handleFeedback(value: FitAiFeedback) {
  if (resolvedDisabled.value) return
  const current = feedback ?? null
  const next: FitAiFeedback | null = current === value ? null : value
  emit('update:feedback', next)
  emit('feedback', next)
}

function handleAction(item: FitAiActionItem) {
  if (resolvedDisabled.value || item.disabled) return
  emit('action', item)
}
</script>

<template>
  <div
    class="fit-ai-actions"
    :class="[`fit-ai-actions--${size}`, { 'is-disabled': resolvedDisabled }]"
    role="group"
    :aria-label="resolvedLabel"
  >
    <button
      v-if="showCopy"
      type="button"
      class="fit-ai-actions__button fit-ai-actions__button--copy"
      :class="{
        'is-copied': copyStatus === 'copied',
        'is-copy-failed': copyStatus === 'failed',
      }"
      :aria-label="messages.actions.copy"
      :disabled="resolvedDisabled"
      @click="handleCopy"
    >
      <svg v-if="copyStatus === 'copied'" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 12l5 5 9-11"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <rect
          x="9"
          y="9"
          width="11"
          height="11"
          rx="2"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
        <path
          d="M5 15V6a2 2 0 0 1 2-2h9"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </button>
    <button
      v-if="retryable"
      type="button"
      class="fit-ai-actions__button fit-ai-actions__button--retry"
      :aria-label="messages.actions.retry"
      :disabled="resolvedDisabled"
      @click="handleRetry"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <template v-if="feedbackable">
      <button
        type="button"
        class="fit-ai-actions__button fit-ai-actions__button--like"
        :class="{ 'is-active': feedback === 'up' }"
        :aria-label="messages.actions.like"
        :aria-pressed="feedback === 'up' ? 'true' : 'false'"
        :disabled="resolvedDisabled"
        @click="handleFeedback('up')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M7 10v10H4V10h3zm4 10a2 2 0 0 1-2-2V10l4-7a2 2 0 0 1 2 2v3h4.5a2 2 0 0 1 1.93 2.52l-1.5 6A2 2 0 0 1 18 18h-7z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        class="fit-ai-actions__button fit-ai-actions__button--dislike"
        :class="{ 'is-active': feedback === 'down' }"
        :aria-label="messages.actions.dislike"
        :aria-pressed="feedback === 'down' ? 'true' : 'false'"
        :disabled="resolvedDisabled"
        @click="handleFeedback('down')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M17 14V4h3v10h-3zm-4-10a2 2 0 0 1 2 2v8l-4 7a2 2 0 0 1-2-2v-3H4.5a2 2 0 0 1-1.93-2.52l1.5-6A2 2 0 0 1 6 6h7z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </template>
    <button
      v-for="item in resolvedActions"
      :key="item.id"
      type="button"
      class="fit-ai-actions__button fit-ai-actions__button--custom"
      :class="{ 'is-danger': item.danger, 'is-disabled': item.disabled }"
      :disabled="resolvedDisabled || item.disabled"
      @click="handleAction(item)"
    >
      {{ item.label }}
    </button>
    <slot :disabled="resolvedDisabled" :size="size" />
    <span class="fit-ai-actions__status" role="status" aria-live="polite">{{
      copyStatusText
    }}</span>
  </div>
</template>
