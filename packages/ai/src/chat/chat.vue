<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import { FitAiBubbleList } from '../bubble-list'
import { useFitAiLocale } from '../locale'
import { FitAiPrompts } from '../prompts'
import { FitAiSender } from '../sender'
import type { FitAiPrompt } from '../types'
import type { FitAiChatProps } from './types'

const {
  items = undefined,
  prompts = undefined,
  modelValue = undefined,
  loading = false,
  label = undefined,
} = defineProps<FitAiChatProps>()
const { messages } = useFitAiLocale()
const resolvedLabel = computed(() => label ?? messages.value.chat.label)
const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: [value: string]
  stop: []
  'prompt-select': [item: FitAiPrompt]
}>()

const slots = useSlots()

function onPromptSelect(item: FitAiPrompt) {
  emit('prompt-select', item)
}
</script>

<template>
  <section class="fit-ai-chat" :aria-label="resolvedLabel">
    <!-- default 插槽：整体替换默认三区组合（自由组合用法，布局由业务负责） -->
    <slot v-if="slots.default" />
    <template v-else>
      <div class="fit-ai-chat__messages">
        <slot name="messages">
          <FitAiBubbleList :items="items ?? []" />
        </slot>
      </div>
      <div v-if="slots.prompts || (prompts && prompts.length > 0)" class="fit-ai-chat__prompts">
        <slot name="prompts">
          <FitAiPrompts :items="prompts" @select="onPromptSelect" />
        </slot>
      </div>
      <div class="fit-ai-chat__sender">
        <slot name="sender">
          <FitAiSender
            :model-value="modelValue"
            :loading="loading"
            @update:model-value="emit('update:modelValue', $event)"
            @submit="emit('submit', $event)"
            @stop="emit('stop')"
          />
        </slot>
      </div>
    </template>
  </section>
</template>
