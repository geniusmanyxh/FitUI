<script setup lang="ts" vapor>
import { computed, ref, useSlots } from 'vue'
import { FitIcon } from '../icon'
import type { FitIconData } from '../icon/types'
import { useLocale } from '../locale'
import { alertDangerIcon, alertInfoIcon, alertSuccessIcon, alertWarningIcon } from './icons'
import type { FitAlertProps } from './types'

const {
  type = 'info',
  title,
  description,
  closable = false,
  showIcon = false,
  icon,
} = defineProps<FitAlertProps>()
const emit = defineEmits<{ close: [] }>()
const slots = useSlots()
const { messages } = useLocale()

const typeIcons: Record<NonNullable<FitAlertProps['type']>, FitIconData> = {
  success: alertSuccessIcon,
  warning: alertWarningIcon,
  danger: alertDangerIcon,
  info: alertInfoIcon,
}
const iconData = computed(() => icon ?? typeIcons[type])
const hasIcon = computed(() => showIcon || !!slots.icon)
const hasTitle = computed(() => !!title || !!slots.title)
const hasDescription = computed(() => !!description || !!slots.default)

const rootClass = computed(() => [
  'fit-alert',
  `fit-alert--${type}`,
  { 'is-with-description': hasDescription.value },
])

// 关闭后自隐藏（组件内部状态，不暴露双向绑定）
const visible = ref(true)
function onClose() {
  visible.value = false
  emit('close')
}
</script>

<template>
  <div v-if="visible" :class="rootClass" role="alert">
    <span v-if="hasIcon" class="fit-alert__icon" aria-hidden="true">
      <slot name="icon">
        <FitIcon :icon="iconData" :size="16" />
      </slot>
    </span>
    <div class="fit-alert__body">
      <div v-if="hasTitle" class="fit-alert__title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div v-if="hasDescription" class="fit-alert__description">
        <slot>{{ description }}</slot>
      </div>
    </div>
    <button
      v-if="closable"
      class="fit-alert__close"
      type="button"
      :aria-label="messages.alert.close"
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
