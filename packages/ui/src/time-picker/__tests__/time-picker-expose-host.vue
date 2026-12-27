<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTimePicker from '../time-picker.vue'
import type { FitTimeValue } from '../types'

// 测试宿主：经模板 ref 驱动 FitTimePicker 的 defineExpose（focus/blur/clear/open/close）
interface TimePickerExpose {
  focus: () => void
  blur: () => void
  clear: () => void
  open: () => void
  close: () => void
}

const {
  modelValue = null,
  disabled = false,
  readonly = false,
} = defineProps<{
  modelValue?: FitTimeValue
  disabled?: boolean
  readonly?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [value: FitTimeValue]
  change: [value: FitTimeValue]
  clear: []
}>()

const picker = ref<TimePickerExpose | null>(null)
const value = ref<FitTimeValue>(modelValue)
const open = ref(false)

function onUpdate(next: FitTimeValue) {
  value.value = next
  emit('update:modelValue', next)
}
</script>

<template>
  <FitTimePicker
    ref="picker"
    :model-value="value"
    :disabled="disabled"
    :readonly="readonly"
    v-model:open="open"
    label="目标时间"
    @update:model-value="onUpdate"
    @change="(v) => emit('change', v)"
    @clear="emit('clear')"
  />
  <button class="focus-trigger" type="button" @click="picker?.focus()">focus</button>
  <button class="blur-trigger" type="button" @click="picker?.blur()">blur</button>
  <button class="clear-trigger" type="button" @click="picker?.clear()">clear</button>
  <button class="open-trigger" type="button" @click="picker?.open()">open</button>
  <button class="close-trigger" type="button" @click="picker?.close()">close</button>
  <span class="host-value">{{ value ?? '空' }}</span>
  <span class="host-open">{{ open ? '开' : '关' }}</span>
</template>
