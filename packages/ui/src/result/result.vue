<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import { FitIcon } from '../icon'
import type { FitIconData } from '../icon/types'
import { resultDangerIcon, resultInfoIcon, resultSuccessIcon, resultWarningIcon } from './icons'
import type { FitResultProps } from './types'

const { status = 'info', title, subTitle, icon } = defineProps<FitResultProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

const statusIcons: Record<NonNullable<FitResultProps['status']>, FitIconData> = {
  success: resultSuccessIcon,
  warning: resultWarningIcon,
  danger: resultDangerIcon,
  info: resultInfoIcon,
}
const iconData = computed(() => icon ?? statusIcons[status])
const hasTitle = computed(() => !!title || !!slots.title)
const hasSubtitle = computed(() => !!subTitle || !!slots.subTitle)

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <div class="fit-result" :class="`fit-result--${status}`" @click="onClick">
    <div class="fit-result__icon">
      <slot name="icon">
        <FitIcon :icon="iconData" :size="24" />
      </slot>
    </div>
    <div v-if="hasTitle" class="fit-result__title">
      <slot name="title">{{ title }}</slot>
    </div>
    <div v-if="hasSubtitle" class="fit-result__subtitle">
      <slot name="subTitle">{{ subTitle }}</slot>
    </div>
    <div v-if="slots.extra" class="fit-result__extra">
      <slot name="extra" />
    </div>
    <div v-if="slots.default" class="fit-result__content">
      <slot />
    </div>
  </div>
</template>
