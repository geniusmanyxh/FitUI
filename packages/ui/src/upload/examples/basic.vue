<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitUpload, type FitUploadFile, type FitUploadRequest } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  size = 'md',
  disabled = false,
  readonly = false,
  status = '',
} = defineProps<{
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  readonly?: boolean
  status?: 'error' | 'success' | 'warning' | ''
}>()

const files = ref<FitUploadFile[]>([])

// 模拟上传：分步回报进度，支持 AbortSignal 取消
const upload: FitUploadRequest = (file, signal, onProgress) => {
  return new Promise((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent += 25
      onProgress(percent)
      if (percent >= 100) {
        clearInterval(timer)
        resolve({ url: `https://example.com/files/${encodeURIComponent(file.name)}` })
      }
    }, 150)
    signal.addEventListener(
      'abort',
      () => {
        clearInterval(timer)
        reject(new DOMException('Upload aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function stateText(list: FitUploadFile[]): string {
  if (list.length === 0) return '空'
  return list.map((file) => `${file.name}:${file.status}`).join(', ')
}
</script>

<template>
  <FitConfigProvider>
    <div class="upload-example" data-testid="upload-basic-example">
      <FitUpload
        v-model="files"
        :upload="upload"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :status="status || undefined"
        tip="选择文件后自动上传，可取消或移除"
        data-testid="upload-basic"
      />
      <span class="upload-example__state" data-testid="upload-basic-state">
        {{ stateText(files) }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.upload-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 520px;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.upload-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
