<script setup lang="ts" vapor>
import { computed } from 'vue'
import { FitIcon } from '../icon'
import type { FitIconData } from '../icon/types'
import { useLocale } from '../locale'
import { messageDangerIcon, messageInfoIcon, messageSuccessIcon, messageWarningIcon } from './icons'
import type { FitMessageProps } from './types'

const { type = 'info', content, showClose = false, count = 1 } = defineProps<FitMessageProps>()
const emit = defineEmits<{ close: [] }>()
const { messages } = useLocale()

const typeIcons: Record<NonNullable<FitMessageProps['type']>, FitIconData> = {
  success: messageSuccessIcon,
  warning: messageWarningIcon,
  danger: messageDangerIcon,
  info: messageInfoIcon,
}
const iconData = computed(() => typeIcons[type])
const rootClass = computed(() => ['fit-message', `fit-message--${type}`])

function onClose() {
  emit('close')
}
</script>

<template>
  <div :class="rootClass" role="alert">
    <FitIcon class="fit-message__icon" :icon="iconData" :size="16" />
    <div class="fit-message__content"><slot>{{ content }}</slot></div>
    <span v-if="count > 1" class="fit-message__count">{{ count }}</span>
    <button
      v-if="showClose"
      class="fit-message__close"
      type="button"
      :aria-label="messages.message.close"
      @click="onClose"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M6 6l12 12M18 6L6 18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
</template>
