<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitUpload from '../upload.vue'
import type { FitUploadFile } from '../types'

// 测试宿主：trigger 插槽与 file 作用域插槽（file/remove/retry/cancel）
const files = ref<FitUploadFile[]>([
  { id: 'slot-1', name: 'slot.txt', size: 10, status: 'error', progress: 0 },
])
</script>

<template>
  <FitUpload v-model="files" data-testid="upload-slot">
    <template #trigger>
      <span class="custom-trigger">自定义触发</span>
    </template>
    <template #file="{ file, remove, retry, cancel }">
      <span class="custom-file">{{ file.name }}</span>
      <button class="custom-retry" type="button" @click="retry()">retry</button>
      <button class="custom-cancel" type="button" @click="cancel()">cancel</button>
      <button class="custom-remove" type="button" @click="remove()">remove</button>
    </template>
  </FitUpload>
  <span class="host-count">{{ files.length }}</span>
</template>
