<script setup lang="ts" vapor>
import { computed, ref, watch } from 'vue'
import { FitIcon } from '../icon'
import type { FitAvatarProps } from './types'

const {
  src,
  srcSet,
  alt = '',
  size = 'md',
  shape = 'circle',
  icon,
  text,
  fit = 'cover',
} = defineProps<FitAvatarProps>()
const emit = defineEmits<{ click: [event: MouseEvent]; error: [event: Event] }>()

const hasError = ref(false)
// src 变化重置错误态，重新尝试加载新图片
watch(
  () => src,
  () => {
    hasError.value = false
  },
)

const showImage = computed(() => !!src && !hasError.value)
const isPreset = computed(() => typeof size !== 'number')

const rootClass = computed(() => [
  'fit-avatar',
  `fit-avatar--${shape}`,
  isPreset.value ? `fit-avatar--${size}` : undefined,
])

// 数字尺寸：宽高为像素值，文字随尺寸折半缩放
const rootStyle = computed(() =>
  typeof size === 'number'
    ? { width: `${size}px`, height: `${size}px`, fontSize: `${size / 2}px` }
    : undefined,
)

function onError(event: Event) {
  hasError.value = true
  emit('error', event)
}

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <span :class="rootClass" :style="rootStyle" @click="onClick">
    <img
      v-if="showImage"
      class="fit-avatar__img"
      :src="src"
      :srcset="srcSet"
      :alt="alt"
      :style="{ objectFit: fit }"
      @error="onError"
    />
    <span v-else-if="icon" class="fit-avatar__icon">
      <FitIcon :icon="icon" />
    </span>
    <span v-else-if="text" class="fit-avatar__text">{{ text }}</span>
    <slot v-else />
  </span>
</template>
