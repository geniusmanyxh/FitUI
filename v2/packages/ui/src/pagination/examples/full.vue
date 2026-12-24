<script setup lang="ts" vapor>
import { shallowRef } from 'vue'
import { FitPagination } from '../index'

const currentPage = shallowRef(3)
const pageSize = shallowRef(20)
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
    />
    <span data-testid="pagination-full-state"
      >第 {{ currentPage }} 页 / 每页 {{ pageSize }} 条</span
    >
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
