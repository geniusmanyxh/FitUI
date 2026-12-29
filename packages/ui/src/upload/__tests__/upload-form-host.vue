<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitUpload } from '../index'
import type { FitUploadFile, FitUploadRequest } from '../types'

// 测试宿主：FitForm + FitFormItem + FitUpload 表单校验/重置/禁用传导/上传中提交
interface FormExpose {
  validate: () => Promise<boolean>
  resetFields: () => void
  clearValidate: () => void
}

const {
  rules = undefined,
  disabled = false,
  initial = undefined,
  upload = undefined,
  validateEvent = true,
} = defineProps<{
  rules?: Record<string, FitFormRule | FitFormRule[]>
  disabled?: boolean
  initial?: FitUploadFile[]
  upload?: FitUploadRequest
  validateEvent?: boolean
}>()
const emit = defineEmits<{
  change: [files: FitUploadFile[]]
}>()

const model = reactive<{ files: FitUploadFile[] }>({ files: initial ?? [] })
const form = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitForm ref="form" :model="model" :rules="rules" :disabled="disabled" label-width="72px">
    <FitFormItem label="文件" prop="files" for="upload-form-files">
      <FitUpload
        id="upload-form-files"
        v-model="model.files"
        :upload="upload"
        :validate-event="validateEvent"
        data-testid="upload-form-files"
        @change="(files) => emit('change', files)"
      />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="reset-trigger" type="button" @click="form?.resetFields()">reset</button>
  <button class="clear-validate-trigger" type="button" @click="form?.clearValidate()">clear</button>
  <button class="outside-trigger" type="button">outside</button>
  <span class="form-result">{{ result }}</span>
  <span class="form-value">{{ model.files.length }}</span>
</template>
