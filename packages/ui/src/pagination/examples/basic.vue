<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitPagination } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  background = false,
  disabled = false,
  size = 'md',
} = defineProps<{
  background?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
}>()

const currentPage = shallowRef(1)
</script>

<template>
  <FitPagination
    v-model:current-page="currentPage"
    :total="100"
    :layout="['prev', 'pager', 'next']"
    :background="background"
    :disabled="disabled"
    :size="size"
    data-testid="pagination-basic"
  />
</template>
