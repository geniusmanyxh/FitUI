<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitInput from '../input.vue'

// 测试宿主：经模板 ref 驱动 FitInput 的 defineExpose（focus/blur/select/clear）
const target = ref<{
  focus: () => void
  blur: () => void
  select: () => void
  clear: () => void
} | null>(null)
const text = ref('abc')
const { disabled = undefined, readonly = undefined } = defineProps<{
  disabled?: boolean
  readonly?: boolean
}>()
</script>

<template>
  <FitInput ref="target" v-model="text" label="目标" :disabled="disabled" :readonly="readonly" />
  <button class="focus-trigger" @click="target?.focus()">focus</button>
  <button class="blur-trigger" @click="target?.blur()">blur</button>
  <button class="select-trigger" @click="target?.select()">select</button>
  <button class="clear-trigger" @click="target?.clear()">clear</button>
  <span class="host-value">{{ text }}</span>
</template>
