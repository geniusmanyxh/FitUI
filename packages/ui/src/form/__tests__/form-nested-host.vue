<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormRule } from '../types'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

interface NestedModel {
  [key: string]: unknown
  user: { address: { city: string; zip: string } }
  items: { id: number; name: string }[]
  tags: string[]
}

interface FormExpose {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
  resetFields: (props?: string | string[]) => void
  scrollToField: (prop: string) => void
}

const { model, rules = undefined } = defineProps<{
  model: NestedModel
  rules?: Record<string, FitFormRule | FitFormRule[]>
}>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const formRef = ref<FormExpose | null>(null)
const result = ref('')
const itemRules: FitFormRule[] = [{ required: true, message: '请输入项目名称' }]
const arrayRules: FitFormRule[] = [
  { type: 'array', min: 1, max: 3, message: '项目数量需为 1-3 个' },
]

function addItem() {
  model.items.push({ id: Date.now(), name: '' })
}
function removeItem(index: number) {
  model.items.splice(index, 1)
}
async function runValidate() {
  result.value = String(await formRef.value?.validate())
}
async function runValidateField(prop: string) {
  result.value = String(await formRef.value?.validateField(prop))
}
function runClear(prop?: string) {
  formRef.value?.clearValidate(prop)
}
function runReset(prop?: string) {
  formRef.value?.resetFields(prop)
}
function runScroll(prop: string) {
  formRef.value?.scrollToField(prop)
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    label-width="80px"
    @validate="(ok, fields) => emit('validate', ok, fields)"
  >
    <FitFormItem label="城市" prop="user.address.city">
      <input v-model="model.user.address.city" class="city-input" />
    </FitFormItem>
    <FitFormItem label="邮编" prop="user.address.zip">
      <input v-model="model.user.address.zip" class="zip-input" />
    </FitFormItem>
    <FitFormItem label="项目" prop="items" :rules="arrayRules">
      <div class="items-list">
        <FitFormItem
          v-for="(item, index) in model.items"
          :key="item.id"
          :prop="`items.${index}.name`"
          :rules="itemRules"
        >
          <input v-model="item.name" class="item-input" :data-index="index" />
          <button class="remove-item" type="button" @click="removeItem(index)">remove</button>
        </FitFormItem>
      </div>
      <button class="add-item" type="button" @click="addItem">add</button>
    </FitFormItem>
    <FitFormItem label="标签" prop="tags[0]">
      <input v-model="model.tags[0]" class="tag-input" />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button
    class="validate-city-trigger"
    type="button"
    @click="runValidateField('user.address.city')"
  >
    validate city
  </button>
  <button class="validate-items-trigger" type="button" @click="runValidateField('items')">
    validate items
  </button>
  <button
    class="validate-item0-dot-trigger"
    type="button"
    @click="runValidateField('items.0.name')"
  >
    validate item0 dot
  </button>
  <button
    class="validate-item0-bracket-trigger"
    type="button"
    @click="runValidateField('items[0].name')"
  >
    validate item0 bracket
  </button>
  <button class="clear-city-trigger" type="button" @click="runClear('user.address.city')">
    clear city
  </button>
  <button class="clear-items-trigger" type="button" @click="runClear('items')">clear items</button>
  <button class="clear-item0-trigger" type="button" @click="runClear('items[0].name')">
    clear item0
  </button>
  <button class="reset-city-trigger" type="button" @click="runReset('user.address.city')">
    reset city
  </button>
  <button class="reset-item0-trigger" type="button" @click="runReset('items[0].name')">
    reset item0
  </button>
  <button class="reset-all-trigger" type="button" @click="runReset()">reset all</button>
  <button class="scroll-city-trigger" type="button" @click="runScroll('user.address.city')">
    scroll city
  </button>
  <p class="result">{{ result }}</p>
</template>
