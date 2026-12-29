<script setup lang="ts" vapor>
import { computed } from 'vue'
import { useFitAiLocale } from '../locale'
import { FitAiMarkdown } from '../markdown'
import type { FitAiMessageStatus } from '../types'
import type { FitAiBubbleProps } from './types'

const { message } = defineProps<FitAiBubbleProps>()
const { messages } = useFitAiLocale()

const status = computed<FitAiMessageStatus>(() => message.status ?? 'completed')
const roleLabel = computed(() => messages.value.bubble.role[message.role])
const avatarLabel = computed(() => messages.value.bubble.avatarLabel[message.role])
const avatarChar = computed(() => messages.value.bubble.avatarChar[message.role])
const statusText = computed(() => messages.value.bubble.status[status.value])
</script>

<template>
  <article class="fit-ai-bubble" :class="[`fit-ai-bubble--${message.role}`, `is-${status}`]">
    <div class="fit-ai-bubble__avatar">
      <slot name="avatar">
        <span class="fit-ai-bubble__avatar-default" role="img" :aria-label="avatarLabel">{{
          avatarChar
        }}</span>
      </slot>
    </div>
    <div class="fit-ai-bubble__main">
      <div class="fit-ai-bubble__name">
        <slot name="name">{{ roleLabel }}</slot>
      </div>
      <div class="fit-ai-bubble__content">
        <slot :message="message">
          <span v-if="status === 'pending'" class="fit-ai-bubble__placeholder" aria-hidden="true"
            ><span class="fit-ai-bubble__dot"></span><span class="fit-ai-bubble__dot"></span
            ><span class="fit-ai-bubble__dot"></span
          ></span>
          <FitAiMarkdown v-else :content="message.content" />
        </slot>
        <span v-if="status === 'streaming'" class="fit-ai-bubble__cursor" aria-hidden="true"></span>
      </div>
      <p
        class="fit-ai-bubble__status"
        :class="[`fit-ai-bubble__status--${status}`, { 'is-empty': !statusText }]"
        role="status"
      >
        {{ statusText }}
      </p>
    </div>
  </article>
</template>
