<script setup lang="ts" vapor>
import { FitCard } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  header = '卡片标题',
  shadow = 'always',
  hoverable = false,
} = defineProps<{
  header?: string
  shadow?: 'always' | 'hover' | 'never'
  hoverable?: boolean
}>()
</script>

<template>
  <div class="card-example">
    <FitCard :header="header" :shadow="shadow" :hoverable="hoverable">
      卡片内容区域：颜色与间距全部走语义 tokens，明暗主题自动适配。
    </FitCard>
  </div>
</template>

<style>
.card-example {
  max-width: 360px;
}
</style>
