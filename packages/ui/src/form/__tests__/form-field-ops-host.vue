<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRule } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface OpsModel {
  [key: string]: unknown
  first: string
  second: string
  third: string
  nested: { value: string }
  disabled: string
  items: { name: string }[]
}

interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
  resetFields: (props?: string | string[]) => void
  scrollToField: (prop: string) => void
}

const {
  model,
  rules = undefined,
  revalidateOnInvalid = false,
} = defineProps<{
  model: OpsModel
  rules?: Record<string, FitFormRule | FitFormRule[]>
  revalidateOnInvalid?: boolean
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const result = ref('')

function onValidate(ok: boolean, fields: Record<string, string>) {
  emit('validate', ok, fields)
  if (!ok && revalidateOnInvalid) {
    model.first = 'ok'
    void formRef.value?.validate()
  }
}

async function runValidate() {
  result.value = String(await formRef.value?.validate())
}
async function runValidateField(prop: string | string[]) {
  result.value = String(await formRef.value?.validateField(prop))
}
function runClear(prop?: string | string[]) {
  formRef.value?.clearValidate(prop)
}
function runReset(prop?: string | string[]) {
  formRef.value?.resetFields(prop)
}
function runScroll(prop: string) {
  formRef.value?.scrollToField(prop)
}
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules" @validate="onValidate">
    <FitFormItem label="第一" prop="first">
      <input v-model="model.first" class="first-input" />
    </FitFormItem>
    <FitFormItem label="第二" prop="second">
      <input v-model="model.second" class="second-input" />
    </FitFormItem>
    <FitFormItem label="第三" prop="third">
      <input v-model="model.third" class="third-input" />
    </FitFormItem>
    <FitFormItem label="嵌套" prop="nested.value">
      <input v-model="model.nested.value" class="nested-input" />
    </FitFormItem>
    <FitFormItem label="禁用" prop="disabled">
      <input v-model="model.disabled" class="disabled-input" disabled />
    </FitFormItem>
    <FitFormItem label="数组项" prop="items[0].name">
      <input v-model="model.items[0]!.name" class="item-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="validate-first-trigger" type="button" @click="runValidateField('first')">
    validate first
  </button>
  <button
    class="validate-many-trigger"
    type="button"
    @click="runValidateField(['first', 'second'])"
  >
    validate many
  </button>
  <button class="validate-item-trigger" type="button" @click="runValidateField('items.0.name')">
    validate item
  </button>
  <button class="clear-first-trigger" type="button" @click="runClear('first')">clear first</button>
  <button class="clear-many-trigger" type="button" @click="runClear(['first', 'second'])">
    clear many
  </button>
  <button class="clear-all-trigger" type="button" @click="runClear()">clear all</button>
  <button class="reset-first-trigger" type="button" @click="runReset('first')">reset first</button>
  <button class="reset-many-trigger" type="button" @click="runReset(['second', 'third'])">
    reset many
  </button>
  <button class="reset-nested-trigger" type="button" @click="runReset('nested.value')">
    reset nested
  </button>
  <button class="reset-item-trigger" type="button" @click="runReset('items.0.name')">
    reset item
  </button>
  <button class="reset-all-trigger" type="button" @click="runReset()">reset all</button>
  <button class="scroll-second-trigger" type="button" @click="runScroll('second')">
    scroll second
  </button>
  <button class="scroll-nested-trigger" type="button" @click="runScroll('nested.value')">
    scroll nested
  </button>
  <button class="scroll-unknown-trigger" type="button" @click="runScroll('unknown')">
    scroll unknown
  </button>
  <p class="result">{{ result }}</p>
</template>
