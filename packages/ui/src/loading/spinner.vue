<script setup lang="ts" vapor>
import { computed } from 'vue'
import { useLocale } from '../locale'
import type { FitLoadingSize, FitLoadingType } from './types'

const {
  type = 'spin',
  size = 'md',
  text = undefined,
} = defineProps<{
  type?: FitLoadingType
  size?: FitLoadingSize
  text?: string
}>()
const { messages } = useLocale()

const indicatorClass = computed(() => [
  'fit-loading__indicator',
  `fit-loading__indicator--${type}`,
  `fit-loading__indicator--${size}`,
])
</script>

<template>
  <div
    class="fit-loading__spinner"
    role="status"
    aria-live="polite"
    :aria-label="text ? undefined : messages.loading.text"
  >
    <svg
      v-if="type === 'spin'"
      :class="indicatorClass"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-dasharray="42 18"
      />
    </svg>
    <span v-else-if="type === 'pulse'" :class="indicatorClass" aria-hidden="true" />
    <span v-else :class="indicatorClass" aria-hidden="true"><i /><i /><i /></span>
    <span v-if="text" class="fit-loading__text">{{ text }}</span>
  </div>
</template>
