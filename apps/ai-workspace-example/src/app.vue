<script setup lang="ts" vapor>
import { onUnmounted, ref, watch } from 'vue'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitMessageHost } from '@geniusmanyxh/fit-ui/message'
import AnswerInspector from './components/answer-inspector.vue'
import AppHeader from './components/app-header.vue'
import ChatPanel from './components/chat-panel.vue'
import ComposerPanel from './components/composer-panel.vue'
import ConversationSidebar from './components/conversation-sidebar.vue'
import SimulationPanel from './components/simulation-panel.vue'
import { workspaceStore } from './store'

const store = workspaceStore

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

onUnmounted(() => {
  store.dispose()
})
</script>

<template>
  <FitConfigProvider :theme="theme" locale="zh-CN">
    <div class="aiw-app" data-testid="aiw-app">
      <AppHeader :theme="theme" @toggle-theme="toggleTheme" />
      <div class="aiw-layout">
        <div class="aiw-layout__sidebar">
          <ConversationSidebar />
        </div>
        <main class="aiw-layout__main" data-testid="aiw-main">
          <ChatPanel />
          <ComposerPanel />
        </main>
        <aside
          class="aiw-layout__inspector"
          data-testid="aiw-inspector"
          aria-label="回答检查器与模拟控制"
        >
          <AnswerInspector />
          <SimulationPanel />
        </aside>
      </div>
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>
