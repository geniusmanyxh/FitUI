<script setup lang="ts" vapor>
import { nextTick, provide, ref, shallowRef, watch, type Component } from 'vue'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
import { THEME_CONTEXT_KEY, THEME_STATE_KEY } from '../../../packages/composables/src/index'
import { demos, resolveDemo, type DemoEntry } from './demos'
import { navigate, route } from './router'
import { embedded, themeContext } from './theme'
import { notifyError, notifyReady, onDemoCommand, setDemoId } from './protocol'
import ThemeToggle from './theme-toggle.vue'

// 注入根主题状态：页面内所有 FitConfigProvider 复用同一份状态（单监听/单持久化）
provide(THEME_STATE_KEY, themeContext)
provide(THEME_CONTEXT_KEY, themeContext)

const groups: { key: string; title: string; items: DemoEntry[] }[] = [
  { key: 'core', title: 'core · 基础组件', items: demos.filter((d) => d.group === 'core') },
  { key: 'ai', title: 'ai · AI 组件', items: demos.filter((d) => d.group === 'ai') },
]

const demoComponent = shallowRef<Component | null>(null)
const loading = ref(false)
const loadError = ref('')
const overrides = ref<Record<string, unknown>>({})
const resetKey = ref(0)
// 异步加载令牌：路由快速切换时丢弃陈旧结果
let loadToken = 0

async function loadDemo(id: string): Promise<void> {
  const token = ++loadToken
  setDemoId(id)
  demoComponent.value = null
  loadError.value = ''
  overrides.value = {}
  const entry = resolveDemo(id)
  if (!entry) {
    loadError.value = `未找到示例：${id}`
    notifyError(loadError.value)
    return
  }
  loading.value = true
  try {
    const mod = await entry.load()
    if (token !== loadToken) return
    demoComponent.value = mod.default
    loading.value = false
    await nextTick()
    if (token !== loadToken) return
    notifyReady()
  } catch (error) {
    if (token !== loadToken) return
    loading.value = false
    loadError.value = error instanceof Error ? error.message : String(error)
    notifyError(loadError.value)
  }
}

watch(
  route,
  (current) => {
    if (current.name === 'demo') {
      void loadDemo(current.id)
    } else {
      loadToken++
      setDemoId('')
      demoComponent.value = null
      loading.value = false
      loadError.value = ''
    }
  },
  { immediate: true },
)

onDemoCommand((command) => {
  switch (command.type) {
    case 'demo:update-props':
      overrides.value = { ...overrides.value, ...command.props }
      break
    case 'demo:update-theme':
      themeContext.setTheme(command.theme)
      break
    case 'demo:reset':
      // 清空覆盖并强制重挂载示例，恢复初始内部状态
      overrides.value = {}
      resetKey.value++
      void nextTick().then(() => notifyReady())
      break
  }
})
</script>

<template>
  <header v-if="!embedded" class="playground-header">
    <h1 class="playground-header__title">FitUI 2.0 Vapor Playground</h1>
    <div class="playground-header__actions">
      <a v-if="route.name === 'demo'" href="/" @click.prevent="navigate('/')">返回首页</a>
      <ThemeToggle />
    </div>
  </header>
  <main class="playground-main">
    <template v-if="route.name === 'home'">
      <FitConfigProvider>
        <section v-for="group in groups" :key="group.key" class="demo-group">
          <h2>{{ group.title }}</h2>
          <p v-if="group.items.length === 0" class="demo-group__empty">暂无示例</p>
          <ul v-else class="demo-group__list">
            <li v-for="demo in group.items" :key="demo.id">
              <a :href="`/demo/${demo.id}`" @click.prevent="navigate(`/demo/${demo.id}`)">
                {{ demo.id }}
              </a>
            </li>
          </ul>
        </section>
      </FitConfigProvider>
    </template>
    <template v-else>
      <p v-if="loading" role="status">加载中…</p>
      <p v-else-if="loadError" role="alert">{{ loadError }}</p>
      <component :is="demoComponent" v-else-if="demoComponent" :key="resetKey" v-bind="overrides" />
    </template>
  </main>
</template>

<style>
body {
  margin: 0;
  background: var(--fit-color-bg-page, #fff);
  color: var(--fit-color-text-primary, #1f2329);
  font-family: var(--fit-font-family, system-ui, sans-serif);
}
a {
  color: var(--fit-color-primary, #2563eb);
}
</style>

<style scoped>
.playground-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 24px;
  border-bottom: var(--fit-border-width, 1px) solid var(--fit-color-border, #d0d0d0);
}
.playground-header__title {
  margin: 0;
  font-size: var(--fit-font-size-title, 20px);
  line-height: var(--fit-line-height-title, 1.4);
}
.playground-header__actions {
  display: flex;
  align-items: center;
  gap: 16px;
}
.playground-main {
  padding: 24px;
}
.demo-group__list {
  margin: 0;
  padding-left: 20px;
  line-height: 2;
}
.demo-group__empty {
  color: var(--fit-color-text-secondary, #646a73);
}
</style>
