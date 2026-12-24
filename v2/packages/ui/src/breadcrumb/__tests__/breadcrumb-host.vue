<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitBreadcrumb from '../breadcrumb.vue'
import FitBreadcrumbItem from '../breadcrumb-item.vue'
import type { FitBreadcrumbItemData, FitBreadcrumbRouter } from '../types'

// 测试宿主：数据模式 item 作用域插槽、组件模式注册/注销（v-if）、separator 插槽、router 注入
const items: FitBreadcrumbItemData[] = [
  { label: '首页', to: '/' },
  { label: '用户管理', to: '/users' },
  { label: '用户列表' },
]
const clicks = ref<string[]>([])
const pushed = ref<string[]>([])
const showLast = ref(true)
const router: FitBreadcrumbRouter = {
  push: (to) => pushed.value.push(JSON.stringify(to)),
  replace: (to) => pushed.value.push(JSON.stringify(to)),
}
function onClick(item: FitBreadcrumbItemData, index: number) {
  clicks.value.push(`${item.label}:${index}`)
}
</script>

<template>
  <FitBreadcrumb :items="items" data-testid="host-breadcrumb" @click="onClick">
    <template #item="{ item }"><span class="custom">{{ item.label }}</span></template>
    <template #separator><i class="sep-data">›</i></template>
  </FitBreadcrumb>
  <FitBreadcrumb class="comp-mode" :router="router" @click="onClick">
    <template #separator><i class="sep-icon">→</i></template>
    <FitBreadcrumbItem label="首页" to="/" />
    <FitBreadcrumbItem label="用户" :to="{ path: '/users' }" />
    <FitBreadcrumbItem v-if="showLast" label="当前" />
  </FitBreadcrumb>
  <button class="toggle-last" type="button" @click="showLast = !showLast">toggle</button>
  <span class="clicks-state">{{ clicks.join(',') }}</span>
  <span class="pushed-state">{{ pushed.join(',') }}</span>
</template>
