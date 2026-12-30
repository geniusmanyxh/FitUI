<script setup lang="ts" vapor>
import { computed, ref, useSlots } from 'vue'
import { useFitAiLocale } from '../locale'
import type { FitAiThinkingProps, FitAiThinkingStatus, FitAiThinkingStep } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉默认展开策略）
const {
  title = undefined,
  content = undefined,
  steps = undefined,
  status: statusProp = undefined,
  open: openProp = undefined,
  duration = undefined,
} = defineProps<FitAiThinkingProps>()
const emit = defineEmits<{
  'update:open': [open: boolean]
  toggle: [open: boolean]
}>()

const slots = useSlots()
const { messages } = useFitAiLocale()

// 模块级计数器生成稳定 id（禁实例 UID）
const panelId = `fit-ai-thinking-${++thinkingSeed}`

const resolvedTitle = computed(() => title ?? messages.value.thinking.title)
const resolvedStatus = computed<FitAiThinkingStatus>(() => statusProp ?? 'done')
const resolvedSteps = computed<FitAiThinkingStep[]>(() => steps ?? [])
const statusText = computed(() => messages.value.thinking.status[resolvedStatus.value])
const hasContent = computed(() => typeof content === 'string' && content.trim() !== '')
const hasBody = computed(
  () => hasContent.value || resolvedSteps.value.length > 0 || Boolean(slots.default),
)
const durationText = computed(() => {
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0) return ''
  return messages.value.thinking.duration(duration)
})

// 未受控时用户点击后由内部状态接管；未交互时 running 默认展开、其余默认收起
const innerOpen = ref<boolean | undefined>(undefined)
const expanded = computed(() =>
  openProp !== undefined ? openProp : (innerOpen.value ?? resolvedStatus.value === 'running'),
)

function stepStatus(step: FitAiThinkingStep): FitAiThinkingStatus {
  return step.status ?? resolvedStatus.value
}

function stepStatusText(step: FitAiThinkingStep): string {
  return messages.value.thinking.status[stepStatus(step)]
}

function handleToggle() {
  if (!hasBody.value) return
  const next = !expanded.value
  if (openProp === undefined) innerOpen.value = next
  emit('update:open', next)
  emit('toggle', next)
}
</script>

<script lang="ts">
// 模块级计数器：为每个思考过程生成唯一稳定面板 id
let thinkingSeed = 0
</script>

<template>
  <section
    class="fit-ai-thinking"
    :class="[`is-${resolvedStatus}`, { 'is-open': expanded }]"
    :aria-label="resolvedTitle"
  >
    <div class="fit-ai-thinking__header">
      <span class="fit-ai-thinking__indicator" aria-hidden="true">
        <svg v-if="resolvedStatus === 'pending'" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
        <svg
          v-else-if="resolvedStatus === 'running'"
          class="fit-ai-thinking__spinner"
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
        <svg v-else-if="resolvedStatus === 'done'" viewBox="0 0 24 24">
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
      </span>
      <button
        v-if="hasBody"
        type="button"
        class="fit-ai-thinking__toggle"
        :aria-expanded="expanded ? 'true' : 'false'"
        :aria-controls="panelId"
        @click="handleToggle"
      >
        <span class="fit-ai-thinking__title">
          <slot name="title" :title="resolvedTitle" :status="resolvedStatus" :open="expanded">{{
            resolvedTitle
          }}</slot>
        </span>
        <span v-if="durationText" class="fit-ai-thinking__duration">{{ durationText }}</span>
        <svg class="fit-ai-thinking__chevron" viewBox="0 0 24 24" aria-hidden="true">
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
      <div v-else class="fit-ai-thinking__toggle fit-ai-thinking__toggle--static">
        <span class="fit-ai-thinking__title">
          <slot name="title" :title="resolvedTitle" :status="resolvedStatus" :open="expanded">{{
            resolvedTitle
          }}</slot>
        </span>
        <span v-if="durationText" class="fit-ai-thinking__duration">{{ durationText }}</span>
      </div>
      <span
        class="fit-ai-thinking__status"
        :class="`fit-ai-thinking__status--${resolvedStatus}`"
        role="status"
        aria-live="polite"
      >
        <slot name="status" :status="resolvedStatus">{{ statusText }}</slot>
      </span>
    </div>
    <div v-if="hasBody" :id="panelId" class="fit-ai-thinking__panel" :hidden="!expanded">
      <slot name="default" :content="content" :steps="resolvedSteps" :status="resolvedStatus">
        <p v-if="hasContent" class="fit-ai-thinking__content">{{ content }}</p>
        <ol v-if="resolvedSteps.length > 0" class="fit-ai-thinking__steps">
          <li
            v-for="step in resolvedSteps"
            :key="step.id"
            class="fit-ai-thinking__step"
            :class="`is-${stepStatus(step)}`"
          >
            <span class="fit-ai-thinking__step-icon" aria-hidden="true">
              <svg v-if="stepStatus(step) === 'pending'" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="12" cy="12" r="2.5" fill="currentColor" />
              </svg>
              <svg
                v-else-if="stepStatus(step) === 'running'"
                class="fit-ai-thinking__spinner"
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
              <svg v-else-if="stepStatus(step) === 'done'" viewBox="0 0 24 24">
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
            </span>
            <span class="fit-ai-thinking__step-label">{{ step.label }}</span>
            <span class="fit-ai-thinking__step-status">{{ stepStatusText(step) }}</span>
          </li>
        </ol>
      </slot>
    </div>
  </section>
</template>
