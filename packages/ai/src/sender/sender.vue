<script setup lang="ts" vapor>
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../locale'
import type { FitAiSenderProps } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉回退）
const {
  modelValue = '',
  placeholder = undefined,
  disabled: disabledProp = undefined,
  loading = false,
  size: sizeProp = undefined,
  autosize = true,
  maxlength = undefined,
  label = undefined,
  id = undefined,
  error = undefined,
} = defineProps<FitAiSenderProps>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: [value: string]
  stop: []
}>()

const config = useConfig()
const { messages } = useFitAiLocale()

// 生效值优先级：显式 props > ConfigProvider（仅 size）> 组件默认
const size = computed(() => sizeProp ?? config.size.value)
const resolvedLabel = computed(() => label ?? messages.value.sender.label)
const disabled = computed(() => disabledProp ?? false)

// 模块级计数器生成稳定 id（禁实例 UID）；显式 id 响应式优先（O-2）
const fallbackId = `fit-ai-sender-${++senderSeed}`
const inputId = computed(() => id ?? fallbackId)
const errorId = computed(() => `${inputId.value}-error`)
const statusId = computed(() => `${inputId.value}-status`)

const textareaRef = useTemplateRef<HTMLTextAreaElement>('textarea')
const isComposing = ref(false)
// 取消播报：点击停止后置位，重新进入生成态清除
const justStopped = ref(false)
const autosizeHeight = ref<string>()
const autosizeOverflow = ref<'hidden' | 'auto'>('hidden')

const hasError = computed(() => Boolean(error))
const canSubmit = computed(() => !disabled.value && !loading && modelValue.trim() !== '')
const statusText = computed(() =>
  loading
    ? messages.value.sender.generating
    : justStopped.value
      ? messages.value.sender.stopped
      : '',
)
const rows = computed(() =>
  autosize ? (typeof autosize === 'object' ? (autosize.minRows ?? 1) : 1) : 2,
)

const rootClass = computed(() => [
  'fit-ai-sender',
  `fit-ai-sender--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-loading': loading,
    'is-error': hasError.value,
  },
])

const textareaStyle = computed(() =>
  autosize ? { height: autosizeHeight.value, overflowY: autosizeOverflow.value } : undefined,
)

/** 按内容与 minRows/maxRows 重算高度；超出 maxRows 固定高度并出现纵向滚动。 */
function resizeTextarea() {
  if (!autosize) return
  const ta = textareaRef.value
  if (!ta) return
  ta.style.height = 'auto'
  // jsdom 等环境行高解析失败时回退 20
  const lineHeight = Number.parseFloat(getComputedStyle(ta).lineHeight) || 20
  const range = typeof autosize === 'object' ? autosize : {}
  const minHeight = (range.minRows ?? 1) * lineHeight
  const maxHeight = (range.maxRows ?? 6) * lineHeight
  let height = Math.max(ta.scrollHeight, minHeight)
  let overflow: 'hidden' | 'auto' = 'hidden'
  if (height > maxHeight) {
    height = maxHeight
    overflow = 'auto'
  }
  autosizeHeight.value = `${height}px`
  autosizeOverflow.value = overflow
  // 同步落 DOM：高度未变化时响应式 style 不会重写，避免残留 'auto'
  ta.style.height = autosizeHeight.value
  ta.style.overflowY = overflow
}

watch(
  () => modelValue,
  () => {
    if (autosize) nextTick(resizeTextarea)
  },
)
watch(
  () => loading,
  (value) => {
    if (value) justStopped.value = false
  },
)
onMounted(() => {
  if (autosize) nextTick(resizeTextarea)
})

function handleInput(event: Event) {
  // IME 组合期间不更新 model，compositionend 一次性提交（C04/C05 先例）
  if (isComposing.value) return
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}

function handleCompositionEnd(event: CompositionEvent) {
  isComposing.value = false
  handleInput(event)
}

function handleSubmit() {
  if (!canSubmit.value) return
  justStopped.value = false
  emit('submit', modelValue.trim())
}

function handleStop() {
  if (disabled.value) return
  justStopped.value = true
  emit('stop')
}

function handleKeydown(event: KeyboardEvent) {
  // Enter 发送 / Shift+Enter 换行；IME 双守卫（组合期 ref + 事件 isComposing）禁误发送
  if (event.key !== 'Enter' || event.shiftKey) return
  if (isComposing.value || event.isComposing) return
  event.preventDefault()
  handleSubmit()
}

defineExpose({
  /** 聚焦内部原生 textarea。 */
  focus: () => textareaRef.value?.focus(),
  /** 失焦内部原生 textarea。 */
  blur: () => textareaRef.value?.blur(),
})
</script>

<script lang="ts">
// 模块级计数器：为每个输入框生成唯一稳定 id
let senderSeed = 0
</script>

<template>
  <div :class="rootClass">
    <label class="fit-ai-sender__label" :for="inputId">{{ resolvedLabel }}</label>
    <div class="fit-ai-sender__body">
      <textarea
        ref="textarea"
        class="fit-ai-sender__inner"
        :id="inputId"
        :value="modelValue"
        :rows="rows"
        :disabled="disabled"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :style="textareaStyle"
        :aria-invalid="hasError ? 'true' : undefined"
        :aria-describedby="hasError ? errorId : undefined"
        @input="handleInput"
        @keydown="handleKeydown"
        @compositionstart="isComposing = true"
        @compositionend="handleCompositionEnd"
      />
      <div class="fit-ai-sender__actions">
        <button
          v-if="loading"
          type="button"
          class="fit-ai-sender__action fit-ai-sender__action--stop"
          :aria-label="messages.sender.stop"
          :disabled="disabled"
          @click="handleStop"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
          </svg>
        </button>
        <button
          v-else
          type="button"
          class="fit-ai-sender__action fit-ai-sender__action--send"
          :aria-label="messages.sender.send"
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 19V5m0 0-6 6m6-6 6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
    <p v-if="hasError" :id="errorId" class="fit-ai-sender__error" role="alert">{{ error }}</p>
    <span :id="statusId" class="fit-ai-sender__status" role="status">{{ statusText }}</span>
  </div>
</template>
