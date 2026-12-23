<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  createDemoBridge,
  registerDemoBridge,
  unregisterDemoBridge,
  type DemoBridge,
} from './demo-bridge'

declare global {
  interface Window {
    /** 测试 / 部署环境可注入 Playground 基址 */
    __FIT_DEMO_BASE__?: string
  }
}

const props = defineProps<{
  /** 演示 ID：基础 core/<dir>/<name>，AI ai/<dir>/<name> */
  demo: string
  title?: string
  /** Playground 基址，优先级：prop > window.__FIT_DEMO_BASE__ > 默认本地端口 */
  base?: string
}>()

// 示例源码 raw 导入（构建期内联，供查看源码 / 复制）。
const uiSources = import.meta.glob('../../../../packages/ui/src/*/examples/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const aiSources = import.meta.glob('../../../../packages/ai/src/*/examples/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const sources: Record<string, string> = {}
for (const [path, code] of Object.entries(uiSources)) {
  const match = path.match(/packages\/ui\/src\/([^/]+)\/examples\/([^/]+)\.vue$/)
  if (match) sources[`core/${match[1]}/${match[2]}`] = code
}
for (const [path, code] of Object.entries(aiSources)) {
  const match = path.match(/packages\/ai\/src\/([^/]+)\/examples\/([^/]+)\.vue$/)
  if (match) sources[`ai/${match[1]}/${match[2]}`] = code
}

const READY_TIMEOUT = 10_000
const DEFAULT_HEIGHT = 160

const { isDark } = useData()

const mounted = ref(false)
const frameRef = ref<HTMLIFrameElement | null>(null)
const frameKey = ref(0)
const src = ref('')
const status = ref<'loading' | 'ready' | 'error'>('loading')
const height = ref(DEFAULT_HEIGHT)
const errorMessage = ref('')
const showSource = ref(false)
const copied = ref(false)

let bridge: DemoBridge | null = null
let readyTimer: ReturnType<typeof setTimeout> | null = null
let copiedTimer: ReturnType<typeof setTimeout> | null = null

const sourceCode = computed(() => sources[props.demo] ?? '')
const frameTitle = computed(() => props.title ?? props.demo)

function resolveBase(): string {
  if (props.base) return props.base
  if (typeof window !== 'undefined' && window.__FIT_DEMO_BASE__) return window.__FIT_DEMO_BASE__
  return 'http://localhost:5100'
}

function clearReadyTimer() {
  if (readyTimer !== null) {
    clearTimeout(readyTimer)
    readyTimer = null
  }
}

// 加载 / 重试：重建 iframe（frameKey 递增）并重启 ready 超时计时。
function startLoad() {
  const base = resolveBase()
  const params = new URLSearchParams({
    parentOrigin: window.location.origin,
    theme: isDark.value ? 'dark' : 'light',
  })
  src.value = `${base}/demo/${props.demo}?${params.toString()}`
  status.value = 'loading'
  errorMessage.value = ''
  height.value = DEFAULT_HEIGHT
  frameKey.value += 1
  clearReadyTimer()
  readyTimer = setTimeout(() => {
    if (status.value === 'loading') {
      status.value = 'error'
      errorMessage.value = '演示加载超时：Playground 未响应，请确认服务已启动。'
    }
  }, READY_TIMEOUT)
}

function retry() {
  startLoad()
}

function toggleSource() {
  showSource.value = !showSource.value
}

async function copySource() {
  await navigator.clipboard.writeText(sourceCode.value)
  copied.value = true
  if (copiedTimer !== null) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
  }, 1500)
}

onMounted(() => {
  mounted.value = true
  bridge = createDemoBridge({
    demo: props.demo,
    origin: new URL(resolveBase()).origin,
    getFrameWindow: () => frameRef.value?.contentWindow ?? null,
    onReady: (nextHeight) => {
      clearReadyTimer()
      status.value = 'ready'
      height.value = nextHeight
    },
    onResize: (nextHeight) => {
      height.value = nextHeight
    },
    onError: (message) => {
      clearReadyTimer()
      status.value = 'error'
      errorMessage.value = message
    },
  })
  registerDemoBridge(props.demo, bridge)
  startLoad()
})

// 主题联动只发命令，不重建 src（避免 iframe 重载丢失演示状态）。
watch(isDark, (dark) => {
  bridge?.send({ type: 'demo:update-theme', theme: dark ? 'dark' : 'light' })
})

onBeforeUnmount(() => {
  clearReadyTimer()
  if (copiedTimer !== null) clearTimeout(copiedTimer)
  if (bridge) {
    unregisterDemoBridge(props.demo, bridge)
    bridge.dispose()
    bridge = null
  }
})
</script>

<template>
  <div class="fit-demo-frame" :data-demo="demo" :data-status="status">
    <div class="fit-demo-frame__toolbar">
      <span class="fit-demo-frame__title">{{ frameTitle }}</span>
      <div class="fit-demo-frame__actions">
        <button type="button" class="fit-demo-frame__action" @click="toggleSource">
          {{ showSource ? '收起源码' : '查看源码' }}
        </button>
        <button type="button" class="fit-demo-frame__action" @click="copySource">
          {{ copied ? '已复制' : '复制' }}
        </button>
        <a
          class="fit-demo-frame__action"
          :href="src || undefined"
          target="_blank"
          rel="noopener noreferrer"
        >
          独立打开
        </a>
      </div>
    </div>
    <div class="fit-demo-frame__body">
      <iframe
        v-if="mounted && status !== 'error'"
        :key="frameKey"
        ref="frameRef"
        class="fit-demo-frame__iframe"
        data-testid="demo-frame-iframe"
        :src="src"
        :title="frameTitle"
        :style="{ height: `${height}px` }"
        frameborder="0"
      />
      <div
        v-if="status === 'loading'"
        class="fit-demo-frame__loading"
        data-testid="demo-frame-loading"
      >
        演示加载中…
      </div>
      <div
        v-else-if="status === 'error'"
        class="fit-demo-frame__error"
        data-testid="demo-frame-error"
      >
        <p class="fit-demo-frame__error-message">{{ errorMessage }}</p>
        <button
          type="button"
          class="fit-demo-frame__retry"
          data-testid="demo-frame-retry"
          @click="retry"
        >
          重试
        </button>
      </div>
    </div>
    <pre v-if="showSource" class="fit-demo-frame__source"><code>{{ sourceCode }}</code></pre>
  </div>
</template>
