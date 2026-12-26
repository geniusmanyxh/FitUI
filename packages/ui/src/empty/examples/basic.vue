<script setup lang="ts" vapor>
import { FitEmpty } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const { description = '暂无数据', imageSize = 96 } = defineProps<{
  description?: string
  imageSize?: number
}>()
</script>

<template>
  <FitEmpty :description="description" :image-size="imageSize" />
</template>
