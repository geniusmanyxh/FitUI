<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAlert } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  type = 'info',
  title = '提示标题',
  description = '这是一条提示描述，支持较长的文本内容。',
  closable = true,
  showIcon = true,
} = defineProps<{
  type?: 'success' | 'warning' | 'danger' | 'info'
  title?: string
  description?: string
  closable?: boolean
  showIcon?: boolean
}>()

const closeCount = ref(0)
const types = ['success', 'warning', 'danger', 'info'] as const
</script>

<template>
  <div class="alert-example">
    <FitAlert
      :type="type"
      :title="title"
      :description="description"
      :closable="closable"
      :show-icon="showIcon"
      data-testid="alert-main"
      @close="closeCount++"
    />
    <p class="alert-example__state" data-testid="alert-close-count">关闭次数：{{ closeCount }}</p>
    <FitAlert
      v-for="t in types"
      :key="t"
      :type="t"
      :title="`${t} 提示`"
      show-icon
      :data-testid="`alert-type-${t}`"
    />
  </div>
</template>

<style>
.alert-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 480px;
}
.alert-example__state {
  margin: 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
</style>
