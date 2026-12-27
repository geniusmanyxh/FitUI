<script lang="ts">
// 模块级源码缓存：按演示 ID 缓存，跨组件实例复用，同一示例只加载一次。
const sourceCache = new Map<string, string>()
</script>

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

// 公开示例源码（ADR-007 §4）：构建期由 @fit-internal/generators 从 examples/*.vue 转换生成，
// 展示与复制共用同一份转换结果；按包懒加载，避免首屏打包全部示例源码。
interface PublicExamplesFile {
  package: string
  kind: 'ui' | 'ai'
  examples: Record<string, string>
}

const loadUiExamples = () =>
  import('../../../../packages/ui/src/generated/examples.json') as Promise<{
    default: PublicExamplesFile
  }>
const loadAiExamples = () =>
  import('../../../../packages/ai/src/generated/examples.json') as Promise<{
    default: PublicExamplesFile
  }>

let uiExamplesPromise: Promise<Record<string, string>> | null = null
let aiExamplesPromise: Promise<Record<string, string>> | null = null

function loadExamples(group: 'core' | 'ai'): Promise<Record<string, string>> {
  if (group === 'core') {
    uiExamplesPromise ??= loadUiExamples()
      .then((mod) => mod.default.examples)
      .catch((error: unknown) => {
        uiExamplesPromise = null
        throw error
      })
    return uiExamplesPromise
  }
  aiExamplesPromise ??= loadAiExamples()
    .then((mod) => mod.default.examples)
    .catch((error: unknown) => {
      aiExamplesPromise = null
      throw error
    })
  return aiExamplesPromise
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
const copyFailed = ref(false)
const sourceCode = ref('')
const sourceStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')

let bridge: DemoBridge | null = null
let readyTimer: ReturnType<typeof setTimeout> | null = null
let copiedTimer: ReturnType<typeof setTimeout> | null = null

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

// 按演示 ID 加载公开源码并缓存；返回 null 表示加载失败。
async function loadSource(): Promise<string | null> {
  const id = props.demo
  const cached = sourceCache.get(id)
  if (cached !== undefined) {
    sourceCode.value = cached
    sourceStatus.value = 'ready'
    return cached
  }
  const group = id.startsWith('core/') ? 'core' : id.startsWith('ai/') ? 'ai' : null
  if (!group) {
    sourceStatus.value = 'error'
    return null
  }
  sourceStatus.value = 'loading'
  try {
    const examples = await loadExamples(group)
    const code = examples[id]
    if (code === undefined) {
      if (props.demo === id) sourceStatus.value = 'error'
      return null
    }
    sourceCache.set(id, code)
    if (props.demo !== id) return code
    sourceCode.value = code
    sourceStatus.value = 'ready'
    return code
  } catch {
    if (props.demo === id) sourceStatus.value = 'error'
    return null
  }
}

function toggleSource() {
  showSource.value = !showSource.value
  if (showSource.value && sourceStatus.value !== 'ready') void loadSource()
}

function flashCopyResult(failed: boolean) {
  copied.value = !failed
  copyFailed.value = failed
  if (copiedTimer !== null) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
    copyFailed.value = false
  }, 1500)
}

async function copySource() {
  const code = sourceStatus.value === 'ready' ? sourceCode.value : await loadSource()
  if (code === null) {
    flashCopyResult(true)
    return
  }
  try {
    await navigator.clipboard.writeText(code)
    flashCopyResult(false)
  } catch {
    // clipboard 不可用或权限被拒：按钮短暂显示「复制失败」
    flashCopyResult(true)
  }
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
          {{ copied ? '已复制' : copyFailed ? '复制失败' : '复制' }}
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
    <template v-if="showSource">
      <div
        v-if="sourceStatus === 'loading'"
        class="fit-demo-frame__source-status"
        data-testid="demo-frame-source-loading"
      >
        源码加载中…
      </div>
      <div
        v-else-if="sourceStatus === 'error'"
        class="fit-demo-frame__source-status"
        data-testid="demo-frame-source-error"
      >
        源码加载失败
        <button
          type="button"
          class="fit-demo-frame__action"
          data-testid="demo-frame-source-retry"
          @click="loadSource"
        >
          重试
        </button>
      </div>
      <pre v-else-if="sourceStatus === 'ready'" class="fit-demo-frame__source"><code>{{
        sourceCode
      }}</code></pre>
    </template>
  </div>
</template>
