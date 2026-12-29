<script setup lang="ts" vapor>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitMessageHost } from '@geniusmanyxh/fit-ui/message'
import { FitTabs, type FitTabItem, type FitTabName } from '@geniusmanyxh/fit-ui/tabs'
import AppHeader from './components/app-header.vue'
import DebugView from './components/debug-view.vue'
import OrderDrawer from './components/order-drawer.vue'
import OrdersView from './components/orders-view.vue'
import { adminStore } from './store'
import type { AdminView } from './types'

const store = adminStore

function initialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  const param = new URLSearchParams(window.location.search).get('theme')
  if (param === 'light' || param === 'dark') return param
  try {
    const stored = window.localStorage.getItem('fit-theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // 存储不可用时回落亮色
  }
  return 'light'
}

const theme = ref<'light' | 'dark'>(initialTheme())

watch(
  theme,
  (value) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-fit-theme', value)
    }
    try {
      window.localStorage.setItem('fit-theme', value)
    } catch {
      // 忽略存储不可用
    }
  },
  { immediate: true },
)

function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

const viewTabs: FitTabItem[] = [
  { name: 'orders', label: '订单列表' },
  { name: 'debug', label: '模拟与日志' },
]

function onViewChange(name: FitTabName): void {
  const next: AdminView = name === 'debug' ? 'debug' : 'orders'
  store.setView(next)
}

onMounted(() => {
  void store.loadOrders()
})

onUnmounted(() => {
  store.dispose()
})
</script>

<template>
  <FitConfigProvider :theme="theme" locale="zh-CN">
    <div class="admin-app" data-testid="admin-app">
      <AppHeader :theme="theme" @toggle-theme="toggleTheme" />
      <main class="admin-main">
        <FitTabs
          :model-value="store.view"
          :tabs="viewTabs"
          data-testid="admin-view-tabs"
          @update:model-value="onViewChange"
        >
          <template #orders>
            <OrdersView />
          </template>
          <template #debug>
            <DebugView />
          </template>
        </FitTabs>
      </main>
      <OrderDrawer />
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>
