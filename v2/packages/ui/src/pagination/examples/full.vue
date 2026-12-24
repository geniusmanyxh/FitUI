<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitPagination } from '../index'

const currentPage = shallowRef(3)
const pageSize = shallowRef(20)
// current-change 计数：供 e2e 断言 jumper 单次 Enter 只 emit 一次（不双发）
const currentChangeCount = shallowRef(0)
</script>

<template>
  <div class="pagination-full-example">
    <FitPagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :total="402"
      :layout="['total', 'sizes', 'prev', 'pager', 'next', 'jumper']"
      background
      data-testid="pagination-full"
      @current-change="currentChangeCount++"
    />
    <span data-testid="pagination-full-state"
      >第 {{ currentPage }} 页 / 每页 {{ pageSize }} 条</span
    >
    <span data-testid="pagination-full-cc-count">current-change ×{{ currentChangeCount }}</span>
  </div>
</template>

<style>
.pagination-full-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
</style>
