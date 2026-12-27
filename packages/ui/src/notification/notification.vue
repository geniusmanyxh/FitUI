<script setup lang="ts" vapor>
import { computed } from 'vue'
import { FitIcon } from '../icon'
import type { FitIconData } from '../icon/types'
import { useLocale } from '../locale'
import {
  notificationDangerIcon,
  notificationInfoIcon,
  notificationSuccessIcon,
  notificationWarningIcon,
} from './icons'
import type { FitNotificationProps } from './types'

const {
  type = 'info',
  title,
  content,
  showClose = true,
  count = 1,
} = defineProps<FitNotificationProps>()
// click 不声明 emit：单根 attrs 透传，由宿主绑定 onClick（live region 在宿主象限容器上）
const emit = defineEmits<{ close: [] }>()
const { messages } = useLocale()

const typeIcons: Record<NonNullable<FitNotificationProps['type']>, FitIconData> = {
  success: notificationSuccessIcon,
  warning: notificationWarningIcon,
  danger: notificationDangerIcon,
  info: notificationInfoIcon,
}
const iconData = computed(() => typeIcons[type])
const rootClass = computed(() => ['fit-notification', `fit-notification--${type}`])

function onClose() {
  emit('close')
}
</script>

<template>
  <div :class="rootClass">
    <FitIcon class="fit-notification__icon" :icon="iconData" :size="20" />
    <div class="fit-notification__body">
      <div v-if="title" class="fit-notification__title">{{ title }}</div>
      <div class="fit-notification__content"><slot>{{ content }}</slot></div>
      <span v-if="count > 1" class="fit-notification__count">{{ count }}</span>
    </div>
    <button
      v-if="showClose"
      class="fit-notification__close"
      type="button"
      :aria-label="messages.notification.close"
      @click.stop="onClose"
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
