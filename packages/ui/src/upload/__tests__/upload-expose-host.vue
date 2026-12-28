<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitUpload from '../upload.vue'
import type { FitUploadFile, FitUploadRequest } from '../types'

// 测试宿主：经模板 ref 驱动 FitUpload 的 defineExpose（submit/cancel/retry/remove/clear/focus）
interface UploadExpose {
  submit: () => void
  cancel: (id?: string) => void
  retry: (id: string) => void
  remove: (id: string) => void
  clear: () => void
  focus: () => void
}

const {
  modelValue = [],
  upload = undefined,
  disabled = false,
  readonly = false,
  multiple = false,
} = defineProps<{
  modelValue?: FitUploadFile[]
  upload?: FitUploadRequest
  disabled?: boolean
  readonly?: boolean
  multiple?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [files: FitUploadFile[]]
  change: [files: FitUploadFile[]]
}>()

const uploadRef = ref<UploadExpose | null>(null)
const files = ref<FitUploadFile[]>(modelValue)

function onUpdate(next: FitUploadFile[]) {
  files.value = next
  emit('update:modelValue', next)
}
</script>

<template>
  <FitUpload
    ref="uploadRef"
    :model-value="files"
    :upload="upload"
    :disabled="disabled"
    :readonly="readonly"
    :multiple="multiple"
    @update:model-value="onUpdate"
    @change="(next) => emit('change', next)"
  />
  <button class="submit-trigger" type="button" @click="uploadRef?.submit()">submit</button>
  <button class="cancel-trigger" type="button" @click="uploadRef?.cancel()">cancel</button>
  <button class="cancel-one-trigger" type="button" @click="uploadRef?.cancel(files[0]?.id)">
    cancel-one
  </button>
  <button class="retry-trigger" type="button" @click="uploadRef?.retry(files[0]?.id ?? '')">
    retry
  </button>
  <button class="remove-trigger" type="button" @click="uploadRef?.remove(files[0]?.id ?? '')">
    remove
  </button>
  <button class="clear-trigger" type="button" @click="uploadRef?.clear()">clear</button>
  <button class="focus-trigger" type="button" @click="uploadRef?.focus()">focus</button>
  <span class="host-count">{{ files.length }}</span>
  <span class="host-statuses">{{ files.map((file) => file.status).join(',') }}</span>
</template>
