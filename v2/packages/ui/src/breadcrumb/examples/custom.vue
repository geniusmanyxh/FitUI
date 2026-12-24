<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitBreadcrumb, FitBreadcrumbItem } from '../index'
import type { FitBreadcrumbItemData, FitBreadcrumbRouter } from '../types'

const items: FitBreadcrumbItemData[] = [
  { label: '首页', to: '/' },
  { label: '组件', to: '/components' },
  { label: '面包屑' },
]

// 路由集成经可选注入 prop（禁全局 Router 访问）
const pushed = ref('')
function display(to: string | Record<string, unknown>): string {
  if (typeof to === 'string') return to
  return typeof to.path === 'string' ? to.path : JSON.stringify(to)
}
const router: FitBreadcrumbRouter = {
  push: (to) => {
    pushed.value = display(to)
  },
  replace: (to) => {
    pushed.value = display(to)
  },
}
const routed: FitBreadcrumbItemData[] = [
  { label: '首页', to: { path: '/' } },
  { label: '指南', to: { path: '/guide' }, replace: true },
  { label: '当前页' },
]
</script>

<template>
  <div class="breadcrumb-custom-example">
    <FitBreadcrumb :items="items" separator=">" data-testid="breadcrumb-custom" />
    <FitBreadcrumb data-testid="breadcrumb-custom-slot">
      <template #separator><span class="bc-sep-arrow">→</span></template>
      <FitBreadcrumbItem href="/">首页</FitBreadcrumbItem>
      <FitBreadcrumbItem href="/docs">文档</FitBreadcrumbItem>
      <FitBreadcrumbItem>快速上手</FitBreadcrumbItem>
    </FitBreadcrumb>
    <FitBreadcrumb :items="routed" :router="router" data-testid="breadcrumb-custom-router" />
    <span data-testid="breadcrumb-custom-router-state">{{ pushed }}</span>
  </div>
</template>

<style>
.breadcrumb-custom-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
.bc-sep-arrow {
  color: var(--fit-color-primary);
}
</style>
