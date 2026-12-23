<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitCheckbox from '../checkbox.vue'

// 测试宿主：经模板 ref 驱动 FitCheckbox 的 defineExpose（focus/blur）
const target = ref<{ focus: () => void; blur: () => void } | null>(null)
</script>

<template>
  <FitCheckbox ref="target" label="目标" />
  <button class="focus-trigger" @click="target?.focus()">focus</button>
  <button class="blur-trigger" @click="target?.blur()">blur</button>
</template>
