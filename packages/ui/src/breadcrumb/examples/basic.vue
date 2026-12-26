<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitBreadcrumb, FitBreadcrumbItem } from '../index'
import type { FitBreadcrumbItemData } from '../types'

const items: FitBreadcrumbItemData[] = [
  { label: '首页', to: '/' },
  { label: '用户管理', to: '/users' },
  { label: '用户列表' },
]
const last = ref('')
function onClick(item: FitBreadcrumbItemData) {
  last.value = item.label ?? ''
}
</script>

<template>
  <div class="breadcrumb-basic-example">
    <FitBreadcrumb :items="items" data-testid="breadcrumb-basic" @click="onClick" />
    <span data-testid="breadcrumb-basic-state">{{ last }}</span>

    <FitBreadcrumb data-testid="breadcrumb-basic-reg">
      <FitBreadcrumbItem href="/">首页</FitBreadcrumbItem>
      <FitBreadcrumbItem href="/users">用户管理</FitBreadcrumbItem>
      <FitBreadcrumbItem>用户列表</FitBreadcrumbItem>
    </FitBreadcrumb>
  </div>
</template>

<style>
.breadcrumb-basic-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
</style>
