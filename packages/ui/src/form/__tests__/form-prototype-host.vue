<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRule } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  resetFields: (props?: string | string[]) => void
  clearValidate: (props?: string | string[]) => void
}

const {
  model,
  prop = '__proto__.polluted',
  rules = undefined,
} = defineProps<{
  model: Record<string, unknown>
  prop?: string
  rules?: Record<string, FitFormRule | FitFormRule[]>
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await formRef.value?.validate())
}
async function runValidateField() {
  result.value = String(await formRef.value?.validateField(prop))
}
function runReset() {
  formRef.value?.resetFields()
}
function runClear() {
  formRef.value?.clearValidate()
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    @validate="(ok, fields) => emit('validate', ok, fields)"
  >
    <FitFormItem label="非法字段" :prop="prop">
      <input class="prototype-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="validate-field-trigger" type="button" @click="runValidateField">
    validateField
  </button>
  <button class="reset-trigger" type="button" @click="runReset">reset</button>
  <button class="clear-trigger" type="button" @click="runClear">clear</button>
  <p class="result">{{ result }}</p>
</template>
