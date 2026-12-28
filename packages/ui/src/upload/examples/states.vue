<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitUpload, type FitUploadFile, type FitUploadRequest } from '../index'

const oneFile: FitUploadFile[] = [
  {
    id: 'state-sample',
    name: '示例文件.pdf',
    size: 1024 * 120,
    status: 'success',
    progress: 100,
    url: 'https://example.com/files/sample.pdf',
  },
]

const staticFiles: FitUploadFile[] = [
  { id: 'state-ready', name: '待上传.pdf', size: 1024 * 120, status: 'ready', progress: 0 },
  {
    id: 'state-uploading',
    name: '上传中.png',
    size: 1024 * 860,
    status: 'uploading',
    progress: 45,
  },
  {
    id: 'state-success',
    name: '已完成.pdf',
    size: 1024 * 240,
    status: 'success',
    progress: 100,
    url: 'https://example.com/files/done.pdf',
  },
  { id: 'state-error', name: '失败.txt', size: 1024 * 64, status: 'error', progress: 30 },
  {
    id: 'state-cancelled',
    name: '已取消.png',
    size: 1024 * 512,
    status: 'cancelled',
    progress: 20,
  },
]

const demoUpload: FitUploadRequest = (file, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => resolve({ url: `https://example.com/files/${encodeURIComponent(file.name)}` }),
      300,
    )
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Upload aborted', 'AbortError'))
      },
      { once: true },
    )
  })

const model = reactive<{ files: FitUploadFile[] }>({ files: [] })
const rules: Record<string, FitFormRule[]> = {
  files: [
    { required: true, message: '请上传文件', trigger: 'change' },
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        const files = Array.isArray(value) ? (value as FitUploadFile[]) : []
        if (files.some((file) => file.status === 'uploading')) {
          callback('文件正在上传，请稍候')
        } else if (files.some((file) => file.status === 'error')) {
          callback('存在上传失败的文件，请重试或移除')
        } else {
          callback()
        }
      },
    },
  ],
}

const formUpload: FitUploadRequest = (file, signal, onProgress) => {
  return new Promise((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent += 20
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

const disabledModel = reactive<{ files: FitUploadFile[] }>({ files: [] })
const form = ref<{ validate: () => Promise<boolean> } | null>(null)
const result = ref('')

async function submitForm() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitConfigProvider>
    <div class="upload-states" data-testid="upload-states">
      <section class="upload-states__section">
        <h3 class="upload-states__title">尺寸</h3>
        <div class="upload-states__row">
          <FitUpload :model-value="oneFile" size="sm" tip="小尺寸" data-testid="upload-sm" />
          <FitUpload :model-value="oneFile" size="md" tip="中尺寸" data-testid="upload-md" />
          <FitUpload :model-value="oneFile" size="lg" tip="大尺寸" data-testid="upload-lg" />
        </div>
      </section>
      <section class="upload-states__section">
        <h3 class="upload-states__title">状态</h3>
        <div class="upload-states__row">
          <FitUpload :model-value="oneFile" disabled tip="禁用" data-testid="upload-disabled" />
          <FitUpload :model-value="oneFile" readonly tip="只读" data-testid="upload-readonly" />
          <FitUpload :model-value="oneFile" status="error" tip="错误" data-testid="upload-error" />
          <FitUpload
            :model-value="oneFile"
            status="success"
            tip="成功"
            data-testid="upload-success"
          />
          <FitUpload
            :model-value="oneFile"
            status="warning"
            tip="警告"
            data-testid="upload-warning"
          />
        </div>
      </section>
      <section class="upload-states__section">
        <h3 class="upload-states__title">文件状态</h3>
        <FitUpload
          :model-value="staticFiles"
          :upload="demoUpload"
          tip="待上传 / 上传中 / 上传成功 / 上传失败 / 已取消"
          data-testid="upload-states-files"
        />
      </section>
      <section class="upload-states__section">
        <h3 class="upload-states__title">表单校验</h3>
        <FitForm
          ref="form"
          :model="model"
          :rules="rules"
          label-width="72px"
          data-testid="upload-form"
        >
          <FitFormItem label="附件" prop="files" for="upload-form-files">
            <FitUpload
              id="upload-form-files"
              v-model="model.files"
              :upload="formUpload"
              tip="必填；上传中提交将提示稍候，上传完成后自动清除错误"
              data-testid="upload-form-files"
            />
          </FitFormItem>
        </FitForm>
        <div class="upload-states__row">
          <button
            type="button"
            class="upload-states__button"
            data-testid="upload-form-submit"
            @click="submitForm"
          >
            提交表单
          </button>
          <span class="upload-states__state" data-testid="upload-form-result">
            {{ result }}
          </span>
        </div>
        <FitForm
          :model="disabledModel"
          disabled
          label-width="72px"
          data-testid="upload-form-disabled"
        >
          <FitFormItem label="禁用表单" prop="files" for="upload-form-disabled-files">
            <FitUpload
              id="upload-form-disabled-files"
              v-model="disabledModel.files"
              tip="表单禁用传导"
              data-testid="upload-form-disabled-files"
            />
          </FitFormItem>
        </FitForm>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.upload-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.upload-states__section {
  display: grid;
  gap: var(--fit-space-12);
}
.upload-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.upload-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
.upload-states__row > .fit-upload {
  width: 240px;
}
.upload-states__button {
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
.upload-states__button:hover {
  background: var(--fit-color-primary-hover);
}
.upload-states__button:active {
  background: var(--fit-color-primary-active);
}
.upload-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
