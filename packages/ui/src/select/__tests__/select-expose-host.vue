<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitSelect from '../select.vue'
import type { FitSelectOption } from '../types'

// 测试宿主：驱动 FitSelect defineExpose（focus/blur/clear）并转发事件
interface SelectExpose {
  focus: () => void
  blur: () => void
  clear: () => void
}

const {
  modelValue = '',
  options = [],
  filterable = false,
  readonly = undefined,
  disabled = undefined,
} = defineProps<{
  modelValue?: string | number | (string | number)[]
  options?: FitSelectOption[]
  filterable?: boolean
  readonly?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string | number | (string | number)[]]
  clear: []
}>()

const select = ref<SelectExpose | null>(null)
</script>

<template>
  <FitSelect
    ref="select"
    :model-value="modelValue"
    :options="options"
    :filterable="filterable"
    :readonly="readonly"
    :disabled="disabled"
    @update:model-value="(value) => emit('update:modelValue', value)"
    @clear="emit('clear')"
  />
  <button class="focus-trigger" type="button" @click="select?.focus()">focus</button>
  <button class="blur-trigger" type="button" @click="select?.blur()">blur</button>
  <button class="clear-trigger" type="button" @click="select?.clear()">clear</button>
</template>
