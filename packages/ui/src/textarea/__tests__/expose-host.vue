<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTextarea from '../textarea.vue'

// 测试宿主：经模板 ref 驱动 FitTextarea 的 defineExpose（focus/blur/select/resizeTextarea）
const target = ref<{
  focus: () => void
  blur: () => void
  select: () => void
  resizeTextarea: () => void
} | null>(null)
</script>

<template>
  <FitTextarea ref="target" model-value="abc" autosize label="目标" />
  <button class="focus-trigger" @click="target?.focus()">focus</button>
  <button class="blur-trigger" @click="target?.blur()">blur</button>
  <button class="select-trigger" @click="target?.select()">select</button>
  <button class="resize-trigger" @click="target?.resizeTextarea()">resize</button>
</template>
