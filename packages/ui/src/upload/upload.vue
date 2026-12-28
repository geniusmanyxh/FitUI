<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import type {
  FitUploadFile,
  FitUploadProgressHandler,
  FitUploadProps,
  FitUploadRejectedFile,
  FitUploadRequest,
} from './types'

interface UploadTask {
  controller: AbortController
  seq: number
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  accept = undefined,
  multiple = false,
  maxCount = undefined,
  maxSize = undefined,
  drag = false,
  upload = undefined,
  autoUpload = true,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  tip = undefined,
  name = undefined,
  id = undefined,
  label = undefined,
  required = false,
  describedBy = undefined,
  validateEvent = true,
} = defineProps<FitUploadProps>()
const value = defineModel<FitUploadFile[]>('modelValue', { default: () => [] })
const emit = defineEmits<{
  change: [files: FitUploadFile[]]
  reject: [rejected: FitUploadRejectedFile[]]
  progress: [file: FitUploadFile]
  success: [file: FitUploadFile]
  error: [file: FitUploadFile, error: unknown]
  cancel: [file: FitUploadFile]
  retry: [file: FitUploadFile]
  remove: [file: FitUploadFile]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = useConfig()
const { messages } = useLocale()

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
const locked = computed(() => disabled.value || readonly.value)

const fallbackId = nextUploadId('fit-upload')
const inputId = computed(() => id ?? fallbackId)
const rootRef = useTemplateRef<HTMLElement>('root')
const triggerRef = useTemplateRef<HTMLButtonElement>('trigger')
const inputRef = useTemplateRef<HTMLInputElement>('input')

const uploadMessages = computed(() => messages.value.upload)
const resolvedAriaLabel = computed(() => label ?? uploadMessages.value.ariaLabel)
const describedByValue = computed(
  () => [describedBy, formItem?.describedBy.value].filter(Boolean).join(' ') || undefined,
)

// 本地当前值：Vapor defineModel 赋值后同步读回旧 prop，用本地变量承载下一值保证连续操作一致
const currentFiles = ref<FitUploadFile[]>(value.value)
watch(
  value,
  (next) => {
    currentFiles.value = next
  },
  { flush: 'sync' },
)

const dragging = ref(false)
let dragDepth = 0

// 上传任务表：key 为文件 id；seq 用于丢弃取消/重试/移除后的迟到响应
const tasks = new Map<string, UploadTask>()
let taskSeq = 0
let unmounted = false

// 外部受控更新移除文件或改变状态时，中止对应孤儿任务（避免无效请求继续占用）
watch(
  currentFiles,
  (list) => {
    for (const [fileId, task] of tasks) {
      const file = list.find((item) => item.id === fileId)
      if (!file || file.status !== 'uploading') {
        tasks.delete(fileId)
        task.controller.abort()
      }
    }
  },
  { flush: 'sync' },
)

const rootClass = computed(() => [
  'fit-upload',
  `fit-upload--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-dragging': dragging.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const hiddenValue = computed(() =>
  currentFiles.value
    .filter((file) => file.status === 'success')
    .map((file) => file.url ?? file.name)
    .join(','),
)

function replaceFile(list: FitUploadFile[], file: FitUploadFile): FitUploadFile[] {
  return list.map((item) => (item.id === file.id ? file : item))
}

function reportValidate(trigger: FitFormRuleTrigger): void {
  if (validateEvent) formItem?.validate(trigger)
}

function commitFiles(next: FitUploadFile[]): void {
  currentFiles.value = next
  value.value = next
  emit('change', next)
  reportValidate('change')
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < SIZE_UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  const rounded = unitIndex === 0 ? Math.round(value) : Math.round(value * 10) / 10
  return `${rounded} ${SIZE_UNITS[unitIndex] ?? 'B'}`
}

function matchesAccept(file: File, acceptValue: string): boolean {
  const tokens = acceptValue
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
  if (tokens.length === 0) return true
  const fileName = file.name.toLowerCase()
  const fileType = (file.type || '').toLowerCase()
  return tokens.some((token) => {
    if (token === '*' || token === '*/*') return true
    if (token.startsWith('.')) return fileName.endsWith(token)
    if (token.endsWith('/*')) return fileType.startsWith(token.slice(0, -1))
    return fileType === token
  })
}

function statusText(file: FitUploadFile): string {
  const m = uploadMessages.value
  if (file.status === 'uploading') return `${m.uploading} ${file.progress}%`
  return m[file.status]
}

function itemClass(file: FitUploadFile): string[] {
  return ['fit-upload__item', `is-${file.status}`]
}

function progressStyle(file: FitUploadFile): Record<string, string> {
  return { width: `${file.progress}%` }
}

// ---------- 文件选择与校验 ----------

function handleFiles(input: FileList | File[] | null | undefined): void {
  if (locked.value || !input) return
  const incoming = Array.from(input)
  if (incoming.length === 0) return
  const existing = currentFiles.value
  const accepted: FitUploadFile[] = []
  const rejected: FitUploadRejectedFile[] = []
  const seen = new Set(existing.map((file) => `${file.name}:${file.size}`))
  const limit = maxCount !== undefined && maxCount > 0 ? maxCount : Number.POSITIVE_INFINITY
  let total = existing.length
  for (const raw of incoming) {
    if (!multiple && accepted.length >= 1) {
      rejected.push({ name: raw.name, size: raw.size, reason: 'count' })
      continue
    }
    if (accept && !matchesAccept(raw, accept)) {
      rejected.push({ name: raw.name, size: raw.size, reason: 'type' })
      continue
    }
    if (maxSize !== undefined && maxSize > 0 && raw.size > maxSize) {
      rejected.push({ name: raw.name, size: raw.size, reason: 'size' })
      continue
    }
    const key = `${raw.name}:${raw.size}`
    if (seen.has(key)) {
      rejected.push({ name: raw.name, size: raw.size, reason: 'duplicate' })
      continue
    }
    if (total >= limit) {
      rejected.push({ name: raw.name, size: raw.size, reason: 'count' })
      continue
    }
    seen.add(key)
    total += 1
    accepted.push({
      id: nextUploadId('fit-upload-file'),
      name: raw.name,
      size: raw.size,
      status: 'ready',
      progress: 0,
      raw,
    })
  }
  if (rejected.length > 0) emit('reject', rejected)
  if (accepted.length === 0) return
  commitFiles([...existing, ...accepted])
  if (autoUpload && upload) {
    const uploadFn = upload
    for (const file of accepted) void runUpload(file, uploadFn)
  }
}

function onInputChange(event: Event): void {
  const input = event.target as HTMLInputElement
  handleFiles(input.files)
  input.value = ''
}

function openPicker(): void {
  if (locked.value) return
  inputRef.value?.click()
}

// ---------- 上传生命周期（AbortSignal / 迟到响应 / 卸载清理） ----------

async function runUpload(file: FitUploadFile, uploadFn: FitUploadRequest): Promise<void> {
  const fileId = file.id
  const controller = new AbortController()
  const seq = ++taskSeq
  tasks.set(fileId, { controller, seq })
  const started: FitUploadFile = { ...file, status: 'uploading', progress: 0, url: undefined }
  commitFiles(replaceFile(currentFiles.value, started))
  const onProgress: FitUploadProgressHandler = (percent) => {
    if (unmounted || !Number.isFinite(percent)) return
    const task = tasks.get(fileId)
    if (controller.signal.aborted || !task || task.seq !== seq) return
    const latest = currentFiles.value.find((item) => item.id === fileId)
    if (!latest) return
    const nextProgress = Math.round(Math.min(100, Math.max(0, percent)))
    if (nextProgress === latest.progress) return
    const updated: FitUploadFile = { ...latest, progress: nextProgress }
    const next = replaceFile(currentFiles.value, updated)
    currentFiles.value = next
    value.value = next
    emit('progress', updated)
  }
  try {
    const result = await uploadFn({ ...started }, controller.signal, onProgress)
    if (unmounted) return
    const task = tasks.get(fileId)
    if (controller.signal.aborted || !task || task.seq !== seq) return
    tasks.delete(fileId)
    const latest = currentFiles.value.find((item) => item.id === fileId)
    if (!latest) return
    const url = result && typeof result === 'object' ? result.url : undefined
    const done: FitUploadFile = { ...latest, status: 'success', progress: 100, url }
    commitFiles(replaceFile(currentFiles.value, done))
    emit('success', done)
  } catch (error) {
    if (unmounted) return
    const task = tasks.get(fileId)
    if (controller.signal.aborted || !task || task.seq !== seq) return
    tasks.delete(fileId)
    const latest = currentFiles.value.find((item) => item.id === fileId)
    if (!latest) return
    const failed: FitUploadFile = { ...latest, status: 'error' }
    commitFiles(replaceFile(currentFiles.value, failed))
    emit('error', failed, error)
  }
}

function submit(): void {
  const uploadFn = upload
  if (locked.value || !uploadFn) return
  const ready = currentFiles.value.filter((file) => file.status === 'ready')
  for (const file of ready) void runUpload(file, uploadFn)
}

function cancel(id?: string): void {
  if (locked.value) return
  const targets = currentFiles.value.filter(
    (file) => file.status === 'uploading' && (id === undefined || file.id === id),
  )
  if (targets.length === 0) return
  let next = currentFiles.value
  const cancelled: FitUploadFile[] = []
  for (const target of targets) {
    const task = tasks.get(target.id)
    if (task) {
      tasks.delete(target.id)
      task.controller.abort()
    }
    const updated: FitUploadFile = { ...target, status: 'cancelled' }
    next = replaceFile(next, updated)
    cancelled.push(updated)
  }
  commitFiles(next)
  for (const file of cancelled) emit('cancel', file)
}

function retry(id: string): void {
  const uploadFn = upload
  if (locked.value || !uploadFn) return
  const file = currentFiles.value.find((item) => item.id === id)
  if (!file) return
  if (file.status !== 'error' && file.status !== 'cancelled') return
  emit('retry', file)
  void runUpload(file, uploadFn)
}

function remove(id: string): void {
  if (locked.value) return
  const file = currentFiles.value.find((item) => item.id === id)
  if (!file) return
  const task = tasks.get(id)
  if (task) {
    tasks.delete(id)
    task.controller.abort()
  }
  commitFiles(currentFiles.value.filter((item) => item.id !== id))
  emit('remove', file)
}

function clear(): void {
  if (locked.value) return
  if (currentFiles.value.length === 0) return
  for (const task of tasks.values()) task.controller.abort()
  tasks.clear()
  commitFiles([])
}

function focus(): void {
  triggerRef.value?.focus()
}

// ---------- 拖拽与焦点 ----------

function onDragEnter(event: DragEvent): void {
  event.preventDefault()
  if (locked.value) return
  dragDepth += 1
  dragging.value = true
}

function onDragOver(event: DragEvent): void {
  event.preventDefault()
  if (locked.value) return
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  dragging.value = true
}

function onDragLeave(event: DragEvent): void {
  event.preventDefault()
  if (locked.value) return
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragging.value = false
}

function onDrop(event: DragEvent): void {
  event.preventDefault()
  dragDepth = 0
  dragging.value = false
  if (locked.value) return
  handleFiles(event.dataTransfer?.files)
}

function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget
  if (next instanceof Node && rootRef.value?.contains(next)) return
  reportValidate('blur')
}

onUnmounted(() => {
  unmounted = true
  for (const task of tasks.values()) task.controller.abort()
  tasks.clear()
})

defineExpose({
  /** 上传全部 ready 状态文件（需提供 upload；禁用/只读时忽略）。 */
  submit,
  /** 取消指定 id 的上传中文件；缺省取消全部上传中文件（禁用/只读时忽略）。 */
  cancel,
  /** 重试指定 id 的失败/已取消文件（需提供 upload；禁用/只读时忽略）。 */
  retry,
  /** 移除指定 id 的文件（上传中会中止请求；禁用/只读时忽略）。 */
  remove,
  /** 中止全部上传并清空文件列表（禁用/只读时忽略）。 */
  clear,
  /** 聚焦触发按钮。 */
  focus,
})
</script>

<script lang="ts">
// 模块级计数器：为组件与文件条目生成唯一稳定 id（禁实例 UID）
let uploadSeed = 0

function nextUploadId(prefix: string): string {
  uploadSeed += 1
  return `${prefix}-${uploadSeed}`
}
</script>

<template>
  <div
    ref="root"
    :class="rootClass"
    role="group"
    :aria-label="resolvedAriaLabel"
    @dragenter="onDragEnter"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
    @focusout="onFocusOut"
  >
    <input
      ref="input"
      class="fit-upload__input"
      type="file"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      tabindex="-1"
      aria-hidden="true"
      @change="onInputChange"
    />
    <button
      ref="trigger"
      type="button"
      class="fit-upload__trigger"
      :id="inputId"
      :class="{ 'fit-upload__dropzone': drag, 'is-dragging': dragging }"
      :disabled="locked"
      :aria-required="required ? 'true' : undefined"
      :aria-invalid="status === 'error' ? 'true' : undefined"
      :aria-describedby="describedByValue"
      @click="openPicker"
    >
      <span class="fit-upload__trigger-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 16V4m0 0L7 9m5-5 5 5"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="fit-upload__trigger-content">
        <slot name="trigger">
          <span class="fit-upload__trigger-text">
            {{ drag ? uploadMessages.dropText : uploadMessages.selectFile }}
          </span>
          <span v-if="drag" class="fit-upload__trigger-hint">
            {{ uploadMessages.dropHint }}
          </span>
        </slot>
      </span>
    </button>
    <p v-if="tip" class="fit-upload__tip">{{ tip }}</p>
    <input v-if="name" type="hidden" :name="name" :value="hiddenValue" />
    <ul v-if="currentFiles.length > 0" class="fit-upload__list">
      <li v-for="file in currentFiles" :key="file.id" :class="itemClass(file)">
        <slot
          name="file"
          :file="file"
          :remove="() => remove(file.id)"
          :retry="() => retry(file.id)"
          :cancel="() => cancel(file.id)"
        >
          <span class="fit-upload__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"
                stroke="currentColor"
                stroke-width="2"
                stroke-linejoin="round"
              />
              <path d="M14 3v5h5" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="fit-upload__info">
            <span class="fit-upload__name-row">
              <a
                v-if="file.status === 'success' && file.url"
                class="fit-upload__name fit-upload__link"
                :href="file.url"
                target="_blank"
                rel="noopener noreferrer"
                >{{ file.name }}</a
              >
              <span v-else class="fit-upload__name" :title="file.name">{{ file.name }}</span>
              <span class="fit-upload__size">{{ formatFileSize(file.size) }}</span>
            </span>
            <span class="fit-upload__meta">
              <span class="fit-upload__status">{{ statusText(file) }}</span>
              <span
                v-if="file.status === 'uploading'"
                class="fit-upload__progress"
                role="progressbar"
                :aria-label="uploadMessages.progressLabel(file.name)"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="file.progress"
              >
                <span class="fit-upload__progress-bar" :style="progressStyle(file)"></span>
              </span>
            </span>
          </span>
          <span v-if="!locked" class="fit-upload__actions">
            <button
              v-if="file.status === 'uploading'"
              type="button"
              class="fit-upload__action fit-upload__action--cancel"
              :aria-label="uploadMessages.cancel(file.name)"
              :title="uploadMessages.cancel(file.name)"
              @click="cancel(file.id)"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
            <button
              v-if="upload && (file.status === 'error' || file.status === 'cancelled')"
              type="button"
              class="fit-upload__action fit-upload__action--retry"
              :aria-label="uploadMessages.retry(file.name)"
              :title="uploadMessages.retry(file.name)"
              @click="retry(file.id)"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 12a8 8 0 1 0 2.34-5.66M4 4v4h4"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              class="fit-upload__action fit-upload__action--remove"
              :aria-label="uploadMessages.remove(file.name)"
              :title="uploadMessages.remove(file.name)"
              @click="remove(file.id)"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </span>
        </slot>
      </li>
    </ul>
  </div>
</template>
