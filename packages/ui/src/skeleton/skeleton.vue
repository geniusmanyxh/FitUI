<script setup lang="ts" vapor>
import { computed, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import FitSkeletonItem from './skeleton-item.vue'
import type { FitSkeletonProps } from './types'

const {
  loading = true,
  rows = 3,
  animated = true,
  type = 'text',
  avatar = false,
  title = true,
  paragraph = true,
  active = true,
  throttle = 0,
} = defineProps<FitSkeletonProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

// throttle 防闪烁：loading 变 true 后延迟显示；期间取消则不再显示（单定时器）
const uiLoading = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => loading,
  (value) => {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
    if (!throttle) {
      uiLoading.value = value
      return
    }
    if (value) {
      timer = setTimeout(() => {
        timer = undefined
        uiLoading.value = true
      }, throttle)
    } else {
      uiLoading.value = false
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (timer !== undefined) clearTimeout(timer)
})

const rootClass = computed(() => [
  'fit-skeleton',
  `fit-skeleton--${type}`,
  {
    'fit-skeleton--animated': animated,
    'is-active': active,
  },
])

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <div v-if="uiLoading" :class="rootClass" aria-busy="true" @click="onClick">
    <slot v-if="slots.template" name="template" />
    <template v-else-if="type === 'image'">
      <div v-if="avatar" class="fit-skeleton__avatar">
        <FitSkeletonItem variant="circle" />
      </div>
      <div class="fit-skeleton__image-content">
        <FitSkeletonItem variant="image" class="fit-skeleton__image" />
      </div>
    </template>
    <div v-else-if="type === 'custom'" class="fit-skeleton__content">
      <slot />
    </div>
    <template v-else>
      <div v-if="title" class="fit-skeleton__title">
        <FitSkeletonItem variant="h3" width="40%" />
      </div>
      <div v-if="paragraph" class="fit-skeleton__paragraph">
        <FitSkeletonItem
          v-for="row in rows"
          :key="row"
          variant="p"
          class="fit-skeleton__paragraph-item"
        />
      </div>
    </template>
  </div>
  <div v-else-if="slots.default" class="fit-skeleton" aria-live="polite" @click="onClick">
    <slot />
  </div>
</template>
