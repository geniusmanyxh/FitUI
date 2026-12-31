<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../locale'
import type { FitAiSuggestionItem, FitAiSuggestionProps } from './types'

const { items, label = undefined, size: sizeProp = undefined } = defineProps<FitAiSuggestionProps>()
const emit = defineEmits<{
  select: [item: FitAiSuggestionItem]
}>()

const config = useConfig()
const slots = useSlots()
const { messages } = useFitAiLocale()

// 生效值优先级：显式 props > ConfigProvider（仅 size）> 组件默认
const size = computed(() => sizeProp ?? config.size.value)
const resolvedLabel = computed(() => label ?? messages.value.suggestion.label)
const showRoot = computed(() => items.length > 0 || Boolean(slots.empty))

function isDisabled(item: FitAiSuggestionItem): boolean {
  return Boolean(item.disabled)
}

function onSelect(item: FitAiSuggestionItem) {
  if (item.disabled) return
  emit('select', item)
}
</script>

<template>
  <div
    v-if="showRoot"
    class="fit-ai-suggestion"
    :class="`fit-ai-suggestion--${size}`"
    role="group"
    :aria-label="resolvedLabel"
  >
    <ul v-if="items.length > 0" class="fit-ai-suggestion__list">
      <li v-for="(item, index) in items" :key="item.id" class="fit-ai-suggestion__entry">
        <button
          type="button"
          class="fit-ai-suggestion__item"
          :class="{ 'is-disabled': item.disabled }"
          :disabled="isDisabled(item)"
          @click="onSelect(item)"
        >
          <slot name="item" :item="item" :index="index" :disabled="isDisabled(item)">
            <span class="fit-ai-suggestion__item-label">{{ item.label }}</span>
            <span v-if="item.description" class="fit-ai-suggestion__item-desc">{{
              item.description
            }}</span>
          </slot>
        </button>
      </li>
    </ul>
    <div v-else class="fit-ai-suggestion__empty">
      <slot name="empty" />
    </div>
  </div>
</template>
