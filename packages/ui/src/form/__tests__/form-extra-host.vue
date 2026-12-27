<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRule } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'
import FormContextProbe from './form-context-probe.vue'

// 测试宿主：驱动 clearValidate/validateField 分支与无 prop 字段
interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
  resetFields: () => void
}
interface ItemExpose {
  validate: () => Promise<boolean>
  resetField: () => void
  clearValidate: () => void
}

const { model = {}, rules = undefined } = defineProps<{
  model?: Record<string, unknown>
  rules?: Record<string, FitFormRule | FitFormRule[]>
}>()

const formRef = ref<FormExpose | null>(null)
const plainItem = ref<ItemExpose | null>(null)
const result = ref('')
const plainResult = ref('')

function clearName() {
  formRef.value?.clearValidate('name')
}
function clearMany() {
  formRef.value?.clearValidate(['name', 'age'])
}
async function validateUnknown() {
  result.value = String(await formRef.value?.validateField('unknown'))
}
async function validateMany() {
  result.value = String(await formRef.value?.validateField(['name', 'age']))
}
async function validateAll() {
  result.value = String(await formRef.value?.validate())
}
async function validatePlain() {
  plainResult.value = String(await plainItem.value?.validate())
}
function resetPlain() {
  plainItem.value?.resetField()
}
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules" label-position="top" inline>
    <FitFormItem label="姓名" prop="name">
      <input class="name-input" />
    </FitFormItem>
    <FitFormItem label="年龄" prop="age">
      <input class="age-input" />
    </FitFormItem>
    <FitFormItem ref="plainItem" label="无字段">
      <input class="plain-input" />
    </FitFormItem>
    <FormContextProbe />
  </FitForm>
  <button class="clear-name" type="button" @click="clearName">clearName</button>
  <button class="clear-many" type="button" @click="clearMany">clearMany</button>
  <button class="validate-unknown" type="button" @click="validateUnknown">validateUnknown</button>
  <button class="validate-many" type="button" @click="validateMany">validateMany</button>
  <button class="validate-all" type="button" @click="validateAll">validateAll</button>
  <button class="validate-plain" type="button" @click="validatePlain">validatePlain</button>
  <button class="reset-plain" type="button" @click="resetPlain">resetPlain</button>
  <p class="result">{{ result }}</p>
  <p class="plain-result">{{ plainResult }}</p>
</template>
