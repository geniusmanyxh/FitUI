<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRuleSource } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface DynamicModel {
  [key: string]: unknown
  notify: boolean
  contact: string
  code: string
}

interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
  resetFields: (props?: string | string[]) => void
}

const {
  model,
  rules = undefined,
  itemRules = undefined,
} = defineProps<{
  model: DynamicModel
  rules?: Record<string, FitFormRuleSource>
  itemRules?: FitFormRuleSource
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await formRef.value?.validate())
}
async function runValidateField(prop: string) {
  result.value = String(await formRef.value?.validateField(prop))
}
function toggleNotify() {
  model.notify = !model.notify
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    @validate="(ok, fields) => emit('validate', ok, fields)"
  >
    <FitFormItem label="通知" prop="notify">
      <input v-model="model.notify" class="notify-input" type="checkbox" />
    </FitFormItem>
    <FitFormItem label="联系方式" prop="contact" :rules="itemRules">
      <input v-model="model.contact" class="contact-input" />
    </FitFormItem>
    <FitFormItem label="验证码" prop="code">
      <input v-model="model.code" class="code-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="validate-contact-trigger" type="button" @click="runValidateField('contact')">
    validate contact
  </button>
  <button class="toggle-notify" type="button" @click="toggleNotify">toggle</button>
  <p class="result">{{ result }}</p>
</template>
