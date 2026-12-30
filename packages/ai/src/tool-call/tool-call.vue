<script setup lang="ts" vapor>
import { computed, ref, useSlots } from 'vue'
import { useFitAiLocale } from '../locale'
import type { FitAiToolCallProps, FitAiToolCallStatus } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉默认展开策略）
const {
  name,
  title = undefined,
  status: statusProp = undefined,
  arguments: args = undefined,
  result = undefined,
  error = undefined,
  open: openProp = undefined,
} = defineProps<FitAiToolCallProps>()
const emit = defineEmits<{
  'update:open': [open: boolean]
  toggle: [open: boolean]
  retry: []
}>()

const slots = useSlots()
const { messages } = useFitAiLocale()

// 模块级计数器生成稳定 id（禁实例 UID）
const panelId = `fit-ai-tool-call-${++toolCallSeed}`

const resolvedStatus = computed<FitAiToolCallStatus>(() => statusProp ?? 'pending')
const resolvedLabel = computed(() => messages.value.toolCall.label(name))
const displayTitle = computed(() => title ?? name)
const showName = computed(() => Boolean(title) && title !== name)
const statusText = computed(() => messages.value.toolCall.status[resolvedStatus.value])
const hasArguments = computed(() => typeof args === 'string' && args.trim() !== '')
const hasResult = computed(() => typeof result === 'string' && result.trim() !== '')
const hasError = computed(() => typeof error === 'string' && error.trim() !== '')
const showArguments = computed(() => hasArguments.value || Boolean(slots.arguments))
const showResult = computed(() => hasResult.value || Boolean(slots.result))
const hasBody = computed(() => showArguments.value || showResult.value || hasError.value)
const showRetry = computed(() => resolvedStatus.value === 'error')
const hasActions = computed(() => showRetry.value || Boolean(slots.actions))

// 未受控时用户点击后由内部状态接管；未交互时 error 默认展开、其余默认收起
const innerOpen = ref<boolean | undefined>(undefined)
const expanded = computed(() =>
  openProp !== undefined ? openProp : (innerOpen.value ?? resolvedStatus.value === 'error'),
)

function handleToggle() {
  if (!hasBody.value) return
  const next = !expanded.value
  if (openProp === undefined) innerOpen.value = next
  emit('update:open', next)
  emit('toggle', next)
}

function handleRetry() {
  if (resolvedStatus.value !== 'error') return
  emit('retry')
}
</script>

<script lang="ts">
// 模块级计数器：为每个工具调用生成唯一稳定面板 id
let toolCallSeed = 0
</script>

<template>
  <section
    class="fit-ai-tool-call"
    :class="[`is-${resolvedStatus}`, { 'is-open': expanded }]"
    :aria-label="resolvedLabel"
  >
    <div class="fit-ai-tool-call__header">
      <span class="fit-ai-tool-call__icon" aria-hidden="true">
        <slot name="icon" :status="resolvedStatus" :tool-name="name">
          <svg v-if="resolvedStatus === 'pending'" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" />
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          </svg>
          <svg
            v-else-if="resolvedStatus === 'running'"
            class="fit-ai-tool-call__spinner"
            viewBox="0 0 24 24"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-opacity="0.25"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
            />
          </svg>
          <svg v-else-if="resolvedStatus === 'success'" viewBox="0 0 24 24">
            <path
              d="M5 12l5 5 9-11"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <svg v-else viewBox="0 0 24 24">
            <path
              d="M6 6l12 12M18 6L6 18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </slot>
      </span>
      <button
        v-if="hasBody"
        type="button"
        class="fit-ai-tool-call__toggle"
        :aria-expanded="expanded ? 'true' : 'false'"
        :aria-controls="panelId"
        @click="handleToggle"
      >
        <span class="fit-ai-tool-call__title">{{ displayTitle }}</span>
        <span v-if="showName" class="fit-ai-tool-call__name" :title="name">{{ name }}</span>
        <svg class="fit-ai-tool-call__chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M9 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <div v-else class="fit-ai-tool-call__toggle fit-ai-tool-call__toggle--static">
        <span class="fit-ai-tool-call__title">{{ displayTitle }}</span>
        <span v-if="showName" class="fit-ai-tool-call__name" :title="name">{{ name }}</span>
      </div>
      <span
        class="fit-ai-tool-call__status"
        :class="`fit-ai-tool-call__status--${resolvedStatus}`"
        role="status"
        aria-live="polite"
        >{{ statusText }}</span
      >
      <div v-if="hasActions" class="fit-ai-tool-call__actions">
        <button v-if="showRetry" type="button" class="fit-ai-tool-call__retry" @click="handleRetry">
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
          {{ messages.toolCall.retry }}
        </button>
        <slot name="actions" :status="resolvedStatus" :tool-name="name" :retry="handleRetry" />
      </div>
    </div>
    <div v-if="hasBody" :id="panelId" class="fit-ai-tool-call__panel" :hidden="!expanded">
      <div v-if="showArguments" class="fit-ai-tool-call__section">
        <span class="fit-ai-tool-call__section-label">{{ messages.toolCall.arguments }}</span>
        <slot name="arguments" :arguments="args" :tool-name="name">
          <pre class="fit-ai-tool-call__code" tabindex="0"><code>{{ args }}</code></pre>
        </slot>
      </div>
      <div v-if="showResult" class="fit-ai-tool-call__section">
        <span class="fit-ai-tool-call__section-label">{{ messages.toolCall.result }}</span>
        <slot name="result" :result="result" :status="resolvedStatus" :tool-name="name">
          <pre class="fit-ai-tool-call__code" tabindex="0"><code>{{ result }}</code></pre>
        </slot>
      </div>
      <div v-if="hasError" class="fit-ai-tool-call__section fit-ai-tool-call__section--error">
        <span class="fit-ai-tool-call__section-label">{{ messages.toolCall.error }}</span>
        <pre class="fit-ai-tool-call__code fit-ai-tool-call__code--error" tabindex="0"><code>{{
          error
        }}</code></pre>
      </div>
    </div>
  </section>
</template>
