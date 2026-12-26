<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitButton from '../button.vue'

// 测试宿主：经模板 ref 驱动 FitButton 的 defineExpose（focus/blur）
const btn = ref<{ focus: () => void; blur: () => void } | null>(null)
</script>

<template>
  <FitButton ref="btn">目标</FitButton>
  <button class="focus-trigger" @click="btn?.focus()">focus</button>
  <button class="blur-trigger" @click="btn?.blur()">blur</button>
</template>
