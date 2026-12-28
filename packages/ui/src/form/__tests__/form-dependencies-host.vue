<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRuleSource } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface DependenciesModel {
  [key: string]: unknown
  password: string
  confirm: string
  email: string
  tags: string[]
  user: { password: string; confirm: string }
}

interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
  resetFields: (props?: string | string[]) => void
}

const { model, rules = undefined } = defineProps<{
  model: DependenciesModel
  rules?: Record<string, FitFormRuleSource>
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const result = ref('')
const contextLog = ref('')

async function runValidate() {
  result.value = String(await formRef.value?.validate())
}
async function runValidateField(prop: string) {
  result.value = String(await formRef.value?.validateField(prop))
}
function logContext(value: string) {
  contextLog.value = value
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    @validate="(ok, fields) => emit('validate', ok, fields)"
  >
    <FitFormItem label="密码" prop="password">
      <input v-model="model.password" class="password-input" />
    </FitFormItem>
    <FitFormItem label="确认密码" prop="confirm">
      <input v-model="model.confirm" class="confirm-input" />
    </FitFormItem>
    <FitFormItem label="邮箱" prop="email">
      <input v-model="model.email" class="email-input" />
    </FitFormItem>
    <FitFormItem label="标签" prop="tags">
      <input class="tags-input" />
    </FitFormItem>
    <FitFormItem label="嵌套密码" prop="user.password">
      <input v-model="model.user.password" class="user-password-input" />
    </FitFormItem>
    <FitFormItem label="嵌套确认" prop="user.confirm">
      <input v-model="model.user.confirm" class="user-confirm-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="validate-confirm-trigger" type="button" @click="runValidateField('confirm')">
    validate confirm
  </button>
  <button class="validate-email-trigger" type="button" @click="runValidateField('email')">
    validate email
  </button>
  <button
    class="validate-user-confirm-trigger"
    type="button"
    @click="runValidateField('user.confirm')"
  >
    validate user confirm
  </button>
  <p class="result">{{ result }}</p>
  <p class="context-log">{{ contextLog }}</p>
</template>
