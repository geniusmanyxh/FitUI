<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import { useFitAiLocale } from '../locale'
import type { FitAiWelcomeProps } from './types'

const { title = undefined, description = undefined } = defineProps<FitAiWelcomeProps>()
const slots = useSlots()
const { messages } = useFitAiLocale()

const resolvedTitle = computed(() => title ?? messages.value.welcome.title)
const resolvedDescription = computed(() => description ?? messages.value.welcome.description)
const showDescription = computed(
  () => resolvedDescription.value !== '' || Boolean(slots.description),
)
</script>

<template>
  <section class="fit-ai-welcome" :aria-label="resolvedTitle">
    <div class="fit-ai-welcome__icon">
      <slot name="icon">
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path
            d="M24 5l4.2 10.3L39 19.5l-10.8 4.2L24 34l-4.2-10.3L9 19.5l10.8-4.2L24 5z"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M38 30l1.8 4.2L44 36l-4.2 1.8L38 42l-1.8-4.2L32 36l4.2-1.8L38 30z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </slot>
    </div>
    <h2 class="fit-ai-welcome__title">
      <slot name="title">{{ resolvedTitle }}</slot>
    </h2>
    <p v-if="showDescription" class="fit-ai-welcome__description">
      <slot name="description">{{ resolvedDescription }}</slot>
    </p>
    <div v-if="slots.default" class="fit-ai-welcome__extra">
      <slot />
    </div>
  </section>
</template>
