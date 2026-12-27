<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { sendDemoCommand } from '../demo-bridge'
import {
  BRAND_PRESETS,
  CONTROL_HEIGHTS,
  DEFAULT_STATE,
  EDITOR_DEMOS,
  STATE_PREVIEW_ITEMS,
  buildDemoProps,
  buildStatePreviewVars,
  clampRadius,
  serializeThemeCss,
  themeCssFileName,
  type ThemeEditorState,
} from './theme-model'
import './theme-editor.css'

// D05 在线主题编辑器：调整实时生成 CSS 变量集，经冻结协议下发五组件预览。
// demo:update-theme 仅承载明暗；变量集经 demo:update-props 的 style
// 由 attrs fallthrough 合并到演示根元素（协议未私改，见 D05 报告）。

const { isDark } = useData()

// 初始恒为 light 与 SSR 一致，onMounted 再同步站点明暗，避免水合不一致。
const state = reactive<ThemeEditorState>({ ...DEFAULT_STATE })

const rootRef = ref<HTMLElement | null>(null)
const copied = ref(false)
const copyFailed = ref(false)

let observer: MutationObserver | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null
let exportTimer: ReturnType<typeof setTimeout> | null = null
// 最近一次导出的 blob URL：卸载时同步 revoke，避免导出后 1s 内离开页面导致泄漏。
let pendingExportUrl: string | null = null

const cssPreview = computed(() => serializeThemeCss(state))
const statePreviewVars = computed(() => buildStatePreviewVars(state))
const sizeOptions = (Object.keys(CONTROL_HEIGHTS) as (keyof typeof CONTROL_HEIGHTS)[]).map(
  (size) => ({ value: size, label: `${size}（${CONTROL_HEIGHTS[size]}px）` }),
)

/** 向单个演示下发当前明暗 + 变量集（ready 前后均可调用，桥接窗口不可用时静默忽略）。 */
function applyToDemo(demoId: string) {
  sendDemoCommand(demoId, { type: 'demo:update-theme', theme: state.mode })
  sendDemoCommand(demoId, { type: 'demo:update-props', props: buildDemoProps(state, demoId) })
}

function applyAll() {
  for (const demo of EDITOR_DEMOS) applyToDemo(demo.id)
}

function setMode(mode: ThemeEditorState['mode']) {
  state.mode = mode
  applyAll()
}

function pickPreset(value: string) {
  state.brandColor = value
  applyAll()
}

function onRadiusInput(event: Event) {
  state.radius = clampRadius(Number((event.target as HTMLInputElement).value))
  applyAll()
}

function resetTheme() {
  // reset 恢复演示内部状态但不触发 data-status 变化，须显式补发默认明暗与变量。
  for (const demo of EDITOR_DEMOS) sendDemoCommand(demo.id, { type: 'demo:reset' })
  Object.assign(state, DEFAULT_STATE)
  applyAll()
}

function flashCopyResult(failed: boolean) {
  copied.value = !failed
  copyFailed.value = failed
  if (flashTimer !== null) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => {
    copied.value = false
    copyFailed.value = false
  }, 1500)
}

async function copyCss() {
  try {
    await navigator.clipboard.writeText(cssPreview.value)
    flashCopyResult(false)
  } catch {
    // clipboard 不可用或权限被拒：按钮短暂显示「复制失败」（D01 copySource 先例）
    flashCopyResult(true)
  }
}

function exportCss() {
  const blob = new Blob([cssPreview.value], { type: 'text/css;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = themeCssFileName(state.mode)
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  if (exportTimer !== null) clearTimeout(exportTimer)
  pendingExportUrl = url
  exportTimer = setTimeout(() => {
    URL.revokeObjectURL(url)
    pendingExportUrl = null
  }, 1000)
}

onMounted(() => {
  // 站点明暗切换同步编辑器（DemoFrame 自身也会发 update-theme，此处保证状态一致）
  state.mode = isDark.value ? 'dark' : 'light'
  applyAll()
  // playground ready 前下发的命令会丢：监听各 DemoFrame 的 data-status，
  // 变 ready 时对该演示补发全量状态。
  observer = new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target as HTMLElement
      if (el.dataset.status === 'ready' && el.dataset.demo) applyToDemo(el.dataset.demo)
    }
  })
  if (rootRef.value) {
    observer.observe(rootRef.value, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-status'],
    })
  }
})

// 站点明暗 → 编辑器状态（编辑器内切换不回写站点主题）
watch(isDark, (dark) => setMode(dark ? 'dark' : 'light'))

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  if (flashTimer !== null) clearTimeout(flashTimer)
  if (exportTimer !== null) clearTimeout(exportTimer)
  if (pendingExportUrl !== null) {
    URL.revokeObjectURL(pendingExportUrl)
    pendingExportUrl = null
  }
})
</script>

<template>
  <div ref="rootRef" class="fit-theme-editor">
    <div class="fit-theme-editor__controls">
      <div class="fit-theme-editor__control">
        <label class="fit-theme-editor__label" for="fit-theme-editor-color">品牌主色</label>
        <input
          id="fit-theme-editor-color"
          v-model="state.brandColor"
          data-testid="theme-editor-color"
          class="fit-theme-editor__color"
          type="color"
          @input="applyAll"
        />
        <div class="fit-theme-editor__presets" role="group" aria-label="品牌预设色">
          <button
            v-for="preset in BRAND_PRESETS"
            :key="preset.value"
            type="button"
            class="fit-theme-editor__preset"
            :class="{ 'is-active': state.brandColor === preset.value }"
            :data-testid="`theme-editor-preset-${preset.value.slice(1)}`"
            :style="{ background: preset.value }"
            :aria-label="`预设色：${preset.label}`"
            :aria-pressed="state.brandColor === preset.value"
            :title="preset.label"
            @click="pickPreset(preset.value)"
          />
        </div>
      </div>
      <div class="fit-theme-editor__control">
        <span id="fit-theme-editor-mode-label" class="fit-theme-editor__label">主题模式</span>
        <div
          class="fit-theme-editor__segment"
          role="group"
          aria-labelledby="fit-theme-editor-mode-label"
        >
          <button
            type="button"
            class="fit-theme-editor__segment-button"
            data-testid="theme-editor-mode-light"
            :aria-pressed="state.mode === 'light'"
            @click="setMode('light')"
          >
            Light
          </button>
          <button
            type="button"
            class="fit-theme-editor__segment-button"
            data-testid="theme-editor-mode-dark"
            :aria-pressed="state.mode === 'dark'"
            @click="setMode('dark')"
          >
            Dark
          </button>
        </div>
      </div>
      <div class="fit-theme-editor__control">
        <label class="fit-theme-editor__label" for="fit-theme-editor-size">控件尺寸</label>
        <select
          id="fit-theme-editor-size"
          v-model="state.size"
          data-testid="theme-editor-size"
          class="fit-theme-editor__select"
          @change="applyAll"
        >
          <option v-for="option in sizeOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>
      <div class="fit-theme-editor__control">
        <label class="fit-theme-editor__label" for="fit-theme-editor-radius">
          基础圆角 {{ state.radius }}px
        </label>
        <input
          id="fit-theme-editor-radius"
          data-testid="theme-editor-radius"
          class="fit-theme-editor__range"
          type="range"
          min="0"
          max="16"
          step="1"
          :value="state.radius"
          @input="onRadiusInput"
        />
      </div>
      <div class="fit-theme-editor__actions">
        <button
          type="button"
          class="fit-theme-editor__action"
          data-testid="theme-editor-reset"
          @click="resetTheme"
        >
          重置主题
        </button>
        <button
          type="button"
          class="fit-theme-editor__action"
          data-testid="theme-editor-copy"
          @click="copyCss"
        >
          {{ copied ? '已复制' : copyFailed ? '复制失败' : '复制 CSS Variables' }}
        </button>
        <button
          type="button"
          class="fit-theme-editor__action"
          data-testid="theme-editor-export"
          @click="exportCss"
        >
          导出主题 CSS
        </button>
      </div>
    </div>

    <div
      class="fit-theme-editor__state-preview"
      data-testid="theme-editor-state-preview"
      :style="statePreviewVars"
    >
      <span class="fit-theme-editor__state-preview-title">
        状态预览（随品牌色 / 明暗 / 圆角联动）
      </span>
      <div class="fit-theme-editor__state-preview-grid">
        <div
          v-for="item in STATE_PREVIEW_ITEMS"
          :key="item.state"
          class="fit-theme-editor__state-item"
          :data-testid="`theme-editor-state-${item.state}`"
        >
          <span class="fit-theme-editor__state-chip" :class="`is-${item.state}`">
            {{ item.label }}
          </span>
          <span class="fit-theme-editor__state-desc">{{ item.description }}</span>
        </div>
      </div>
    </div>

    <pre class="fit-theme-editor__css" data-testid="theme-editor-css"><code>{{
      cssPreview
    }}</code></pre>

    <p class="fit-theme-editor__note">
      Dialog 预览：点击演示内「打开对话框」按钮触发；自定义品牌色经 primaryColor prop
      同步到浮层。圆角 / 高度变量作用于演示根元素，Teleport 浮层仅继承品牌色。
    </p>

    <DemoFrame v-for="demo in EDITOR_DEMOS" :key="demo.id" :demo="demo.id" :title="demo.title" />
  </div>
</template>
