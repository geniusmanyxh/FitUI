<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitAiSender from '../sender.vue'

// 测试宿主：经模板 ref 驱动 FitAiSender 的 defineExpose（focus/blur）
const target = ref<{ focus: () => void; blur: () => void } | null>(null)
</script>

<template>
  <FitAiSender ref="target" model-value="内容" />
  <button class="focus-trigger" @click="target?.focus()">focus</button>
  <button class="blur-trigger" @click="target?.blur()">blur</button>
</template>
