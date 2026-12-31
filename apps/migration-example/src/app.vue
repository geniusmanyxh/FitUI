<script setup lang="ts" vapor>
import { onUnmounted, ref, watch } from 'vue'
import { FitConfigProvider, FitMessageHost } from '@geniusmanyxh/fit-ui'
import AppHeader from './components/app-header.vue'
import MemberDrawer from './components/member-drawer.vue'
import MigrationCompare from './components/migration-compare.vue'
import ProfileForm from './components/profile-form.vue'
import SimulationPanel from './components/simulation-panel.vue'
import TeamTable from './components/team-table.vue'
import { migrationStore } from './store'
import type { ThemeMode } from './types'
import { persistTheme, resolveInitialTheme, type ThemeStorage } from './utils/theme'

const store = migrationStore

function browserStorage(): ThemeStorage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const theme = ref<ThemeMode>(
  resolveInitialTheme(
    typeof window === 'undefined' ? '' : window.location.search,
    browserStorage(),
  ),
)

watch(
  theme,
  (value) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-fit-theme', value)
    }
    persistTheme(browserStorage(), value)
  },
  { immediate: true },
)

function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

onUnmounted(() => {
  store.dispose()
})
</script>

<template>
  <FitConfigProvider :theme="theme" locale="zh-CN" storage-key="fit-theme">
    <div class="mig-app" data-testid="mig-app">
      <AppHeader :theme="theme" @toggle-theme="toggleTheme" />
      <main class="mig-main" data-testid="mig-main">
        <section class="mig-hero" data-testid="mig-hero">
          <div class="mig-hero__text">
            <h2 class="mig-hero__title">用户资料与权限设置</h2>
            <p class="mig-hero__desc">
              把 1.x 常见表单页（FInput / FSelect / FCheckbox / FButton / FTable / FDialog /
              FMessage）迁移为 2.0 Fit*
              组件：表单校验、浅层响应式表格、抽屉与确认弹窗、宿主化消息与明暗主题。
            </p>
          </div>
          <div class="mig-hero__meta">
            <span class="mig-chip">Vue Vapor</span>
            <span class="mig-chip">Vite 8</span>
            <span class="mig-chip">按需子路径 + 自动导入插件</span>
          </div>
        </section>
        <div class="mig-layout">
          <div class="mig-layout__primary">
            <ProfileForm />
          </div>
          <div class="mig-layout__secondary">
            <SimulationPanel />
          </div>
        </div>
        <TeamTable />
        <MigrationCompare />
      </main>
      <MemberDrawer />
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>
