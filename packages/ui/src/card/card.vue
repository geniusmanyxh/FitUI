<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import type { FitCardProps } from './types'

const {
  header,
  shadow = 'always',
  bodyStyle,
  bodyClass,
  hoverable = false,
} = defineProps<FitCardProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

// 标题属性 / header 插槽 / extra 插槽任一存在即渲染 header 区域
const hasHeader = computed(() => !!header || !!slots.header || !!slots.extra)
const rootClass = computed(() => ['fit-card', `fit-card--${shadow}`, { 'is-hoverable': hoverable }])
const bodyClasses = computed(() => ['fit-card__body', bodyClass])

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <div :class="rootClass" @click="onClick">
    <div v-if="slots.cover" class="fit-card__cover">
      <slot name="cover" />
    </div>
    <header v-if="hasHeader" class="fit-card__header">
      <div class="fit-card__title">
        <slot name="header">{{ header }}</slot>
      </div>
      <div v-if="slots.extra" class="fit-card__extra">
        <slot name="extra" />
      </div>
    </header>
    <div :class="bodyClasses" :style="bodyStyle">
      <slot />
    </div>
    <footer v-if="slots.footer" class="fit-card__footer">
      <slot name="footer" />
    </footer>
  </div>
</template>
