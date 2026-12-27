<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import { useLocale } from '../locale'
import type { FitEmptyProps } from './types'

const { image, description = undefined, imageSize } = defineProps<FitEmptyProps>()
const { messages } = useLocale()
const resolvedDescription = computed(() => description ?? messages.value.empty.description)
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

const imageStyle = computed(() =>
  imageSize ? { width: `${imageSize}px`, height: `${imageSize}px` } : undefined,
)

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <div class="fit-empty" @click="onClick">
    <div class="fit-empty__image" :style="imageStyle">
      <slot name="image">
        <img v-if="image" :src="image" alt="" />
        <svg
          v-else
          class="fit-empty__illustration"
          viewBox="0 0 64 41"
          aria-hidden="true"
          focusable="false"
        >
          <g
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M8 16 L16 5 h32 l8 11 v18 a2 2 0 0 1 -2 2 H10 a2 2 0 0 1 -2 -2 Z" />
            <path d="M8 16 h16 l3 6 h10 l3 -6 h16" />
          </g>
        </svg>
      </slot>
    </div>
    <div class="fit-empty__description">
      <slot name="description">
        <p>{{ resolvedDescription }}</p>
      </slot>
    </div>
    <div v-if="slots.default" class="fit-empty__default">
      <slot />
    </div>
  </div>
</template>
