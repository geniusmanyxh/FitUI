<script setup lang="ts" vapor>
import { onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitMessageHost } from '@geniusmanyxh/fit-ui/message'
import AnswerInspector from './components/answer-inspector.vue'
import AppHeader from './components/app-header.vue'
import ChatPanel from './components/chat-panel.vue'
import ComposerPanel from './components/composer-panel.vue'
import ConversationSidebar from './components/conversation-sidebar.vue'
import SimulationPanel from './components/simulation-panel.vue'
import { createResponsiveLayout } from './composables/responsive-layout'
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

// N03 响应式布局：断点状态经 matchMedia 同步（与 styles.css 媒体查询一致）；
// 抽屉开启时面板聚焦并循环 Tab，关闭后焦点恢复到触发元素。
const sessionPanelRef = useTemplateRef<HTMLElement>('sessionPanel')
const inspectorPanelRef = useTemplateRef<HTMLElement>('inspectorPanel')
const sessionTriggerRef = ref<HTMLElement | null>(null)
const inspectorTriggerRef = ref<HTMLElement | null>(null)

const layout = createResponsiveLayout({
  resolve: (query) => window.matchMedia(query),
  sessions: { panel: sessionPanelRef, trigger: sessionTriggerRef },
  inspector: { panel: inspectorPanelRef, trigger: inspectorTriggerRef },
})

function onToggleSessions(trigger: HTMLElement | null): void {
  sessionTriggerRef.value = trigger
  layout.sessions.toggleDrawer()
}

function onToggleInspector(trigger: HTMLElement | null): void {
  inspectorTriggerRef.value = trigger
  layout.inspector.toggleDrawer()
}

// 移动端在会话列表中切换/新建会话后自动收起抽屉（≥768 会话列常驻，无需收起）
function onSessionSelected(): void {
  if (layout.isMobile.value) layout.sessions.closeDrawer()
}

onUnmounted(() => {
  layout.dispose()
  store.dispose()
})
</script>

<template>
  <FitConfigProvider :theme="theme" locale="zh-CN">
    <div class="aiw-app" data-testid="aiw-app">
      <AppHeader :theme="theme" @toggle-theme="toggleTheme" />
      <div
        class="aiw-layout"
        :class="{
          'is-sidebar-open': layout.sessions.open.value,
          'is-inspector-open': layout.inspector.open.value,
        }"
        data-testid="aiw-layout"
      >
        <div
          ref="sessionPanel"
          class="aiw-layout__sidebar"
          data-testid="aiw-sidebar"
          tabindex="-1"
          :role="layout.sessions.active.value ? 'dialog' : undefined"
          :aria-modal="layout.sessions.active.value ? 'true' : undefined"
          :aria-label="layout.sessions.active.value ? '会话列表' : undefined"
          @keydown="layout.onPanelKeydown"
        >
          <ConversationSidebar @selected="onSessionSelected" />
        </div>
        <main class="aiw-layout__main" data-testid="aiw-main">
          <ChatPanel @toggle-sessions="onToggleSessions" @toggle-inspector="onToggleInspector" />
          <ComposerPanel />
        </main>
        <aside
          ref="inspectorPanel"
          class="aiw-layout__inspector"
          data-testid="aiw-inspector"
          tabindex="-1"
          aria-label="回答检查器与模拟控制"
          :role="layout.inspector.active.value ? 'dialog' : undefined"
          :aria-modal="layout.inspector.active.value ? 'true' : undefined"
          @keydown="layout.onPanelKeydown"
        >
          <AnswerInspector />
          <SimulationPanel />
        </aside>
        <div
          v-show="layout.sessions.open.value || layout.inspector.open.value"
          class="aiw-layout__mask"
          data-testid="aiw-layout-mask"
          @click="layout.closeAllDrawers()"
        ></div>
      </div>
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>
