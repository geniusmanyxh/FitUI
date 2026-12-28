<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import {
  FitUpload,
  type FitUploadFile,
  type FitUploadRejectedFile,
  type FitUploadRequest,
} from '../index'

const dragFiles = ref<FitUploadFile[]>([])
const manualFiles = ref<FitUploadFile[]>([])
const rejected = ref<FitUploadRejectedFile[]>([])
const manualRef = ref<{ submit: () => void } | null>(null)

// 慢速模拟上传：便于演示进度、取消与重试
const slowUpload: FitUploadRequest = (file, signal, onProgress) => {
  return new Promise((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent += 10
      onProgress(percent)
      if (percent >= 100) {
        clearInterval(timer)
        resolve({ url: `https://example.com/files/${encodeURIComponent(file.name)}` })
      }
    }, 120)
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

const instantUpload: FitUploadRequest = (file) =>
  Promise.resolve({ url: `https://example.com/files/${encodeURIComponent(file.name)}` })

function onReject(list: FitUploadRejectedFile[]) {
  rejected.value = list
}

function reasonText(reason: FitUploadRejectedFile['reason']): string {
  if (reason === 'type') return '类型不符'
  if (reason === 'size') return '超出大小'
  if (reason === 'count') return '超出数量'
  return '重复文件'
}

function stateText(list: FitUploadFile[]): string {
  if (list.length === 0) return '空'
  return list.map((file) => `${file.name}:${file.status}`).join(', ')
}
</script>

<template>
  <FitConfigProvider>
    <div class="upload-features" data-testid="upload-features">
      <section class="upload-features__section">
        <h3 class="upload-features__title">拖拽 / 多选 / 限制 / 类型过滤</h3>
        <FitUpload
          v-model="dragFiles"
          drag
          multiple
          accept="image/*,.pdf"
          :max-count="3"
          :max-size="1024 * 1024"
          :upload="slowUpload"
          tip="最多 3 个文件，单个不超过 1 MB，仅支持 image/* 与 .pdf"
          data-testid="upload-features-drag"
          @reject="onReject"
        />
        <span class="upload-features__state" data-testid="upload-features-drag-state">
          {{ stateText(dragFiles) }}
        </span>
        <span
          v-if="rejected.length > 0"
          class="upload-features__rejected"
          data-testid="upload-features-rejected"
        >
          已拒绝：{{
            rejected.map((item) => `${item.name}（${reasonText(item.reason)}）`).join('、')
          }}
        </span>
      </section>
      <section class="upload-features__section">
        <h3 class="upload-features__title">手动提交（autoUpload=false）</h3>
        <FitUpload
          ref="manualRef"
          v-model="manualFiles"
          multiple
          :upload="instantUpload"
          :auto-upload="false"
          tip="选择文件后点击「开始上传」调用 submit()"
          data-testid="upload-features-manual"
        />
        <div class="upload-features__row">
          <button
            type="button"
            class="upload-features__button"
            data-testid="upload-features-submit"
            @click="manualRef?.submit()"
          >
            开始上传
          </button>
          <span class="upload-features__state" data-testid="upload-features-manual-state">
            {{ stateText(manualFiles) }}
          </span>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.upload-features {
  display: grid;
  gap: var(--fit-space-20);
  max-width: 560px;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.upload-features__section {
  display: grid;
  gap: var(--fit-space-12);
}
.upload-features__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.upload-features__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.upload-features__button {
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: 0;
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  font-family: inherit;
  font-size: var(--fit-text-body-size);
  cursor: pointer;
}
.upload-features__button:hover {
  background: var(--fit-color-primary-hover);
}
.upload-features__button:active {
  background: var(--fit-color-primary-active);
}
.upload-features__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
.upload-features__rejected {
  color: var(--fit-color-danger);
  font-size: var(--fit-text-aux-size);
}
</style>
