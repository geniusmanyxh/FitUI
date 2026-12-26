<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRule, FitFormRuleTrigger } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

// 测试宿主：经模板 ref 驱动 FitForm/FitFormItem 的 defineExpose，结果写入 DOM 供断言
interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  resetFields: () => void
  clearValidate: (props?: string | string[]) => void
}
interface ItemExpose {
  validate: (trigger?: FitFormRuleTrigger) => Promise<boolean>
  resetField: () => void
  clearValidate: () => void
}

const {
  model = undefined,
  rules = undefined,
  showEmail = true,
} = defineProps<{
  model?: Record<string, unknown>
  rules?: Record<string, FitFormRule | FitFormRule[]>
  showEmail?: boolean
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const nameItem = ref<ItemExpose | null>(null)
const formResult = ref('')
const itemResult = ref('')

function onValidate(ok: boolean, invalidFields: Record<string, string>) {
  emit('validate', ok, invalidFields)
}
async function runValidate() {
  formResult.value = String(await formRef.value?.validate())
}
async function runValidateName() {
  formResult.value = String(await formRef.value?.validateField('name'))
}
async function runValidateEmail() {
  formResult.value = String(await formRef.value?.validateField('email'))
}
async function runValidateMany() {
  formResult.value = String(await formRef.value?.validateField(['name', 'age']))
}
async function runItemValidate() {
  itemResult.value = String(await nameItem.value?.validate())
}
async function runItemChange() {
  itemResult.value = String(await nameItem.value?.validate('change'))
}
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules" @validate="onValidate">
    <FitFormItem ref="nameItem" label="姓名" prop="name">
      <input class="name-input" />
    </FitFormItem>
    <FitFormItem label="年龄" prop="age">
      <input class="age-input" />
    </FitFormItem>
    <FitFormItem v-if="showEmail" label="邮箱" prop="email">
      <input class="email-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" @click="runValidate">validate</button>
  <button class="validate-name-trigger" @click="runValidateName">validateField name</button>
  <button class="validate-email-trigger" @click="runValidateEmail">validateField email</button>
  <button class="validate-many-trigger" @click="runValidateMany">validateField many</button>
  <button class="reset-trigger" @click="formRef?.resetFields()">resetFields</button>
  <button class="clear-trigger" @click="formRef?.clearValidate()">clearValidate</button>
  <button class="item-validate-trigger" @click="runItemValidate">item validate</button>
  <button class="item-change-trigger" @click="runItemChange">item change</button>
  <button class="item-reset-trigger" @click="nameItem?.resetField()">item reset</button>
  <button class="item-clear-trigger" @click="nameItem?.clearValidate()">item clear</button>
  <p class="form-result">{{ formResult }}</p>
  <p class="item-result">{{ itemResult }}</p>
</template>
