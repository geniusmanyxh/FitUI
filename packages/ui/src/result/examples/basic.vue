<script setup lang="ts" vapor>
import { FitResult } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  status = 'success',
  title = '操作成功',
  subTitle = '预计两小时内到账',
} = defineProps<{
  status?: 'success' | 'warning' | 'danger' | 'info'
  title?: string
  subTitle?: string
}>()
</script>

<template>
  <FitResult :status="status" :title="title" :sub-title="subTitle" />
</template>
