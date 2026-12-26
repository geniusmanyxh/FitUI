<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitPagination from '../pagination.vue'
import type { FitPaginationExpose } from '../types'

// 测试宿主：经模板 ref 驱动 FitPagination 的 defineExpose 方法集
const pager = ref<FitPaginationExpose | null>(null)
const currentPage = ref(3)
</script>

<template>
  <FitPagination ref="pager" v-model:current-page="currentPage" :total="100" />
  <button class="prev" @click="pager?.handlePrev()">prev</button>
  <button class="next" @click="pager?.handleNext()">next</button>
  <span class="page">{{ currentPage }}</span>
</template>
