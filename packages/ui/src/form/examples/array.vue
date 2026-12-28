<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitInput } from '../../input'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  validateField: (props: string | string[]) => Promise<boolean>
  resetFields: (props?: string | string[]) => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({ items: [{ name: '需求调研' }, { name: '方案设计' }] })
const arrayRules: FitFormRule[] = [
  { type: 'array', min: 1, max: 3, message: '项目数量需为 1-3 个' },
]
const itemRules: FitFormRule[] = [{ required: true, message: '请输入项目名称', trigger: 'change' }]

function addItem() {
  if (model.items.length < 3) model.items.push({ name: '' })
}
function removeItem(index: number) {
  model.items.splice(index, 1)
}
async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '校验失败'
}
async function validateFirst() {
  result.value = (await formRef.value?.validateField('items[0].name'))
    ? '第 1 项通过'
    : '第 1 项未通过'
}
function reset() {
  formRef.value?.resetFields()
  result.value = ''
}
</script>

<template>
  <FitForm ref="formRef" :model="model" label-width="90px" data-testid="form-array">
    <FitFormItem label="项目列表" prop="items" :rules="arrayRules">
      <div class="form-array__list">
        <FitFormItem
          v-for="(item, index) in model.items"
          :key="index"
          :prop="`items.${index}.name`"
          :rules="itemRules"
        >
          <div class="form-array__row">
            <FitInput
              v-model="item.name"
              :label="`项目 ${index + 1}`"
              :placeholder="`项目 ${index + 1}`"
              :data-testid="`form-array-item-${index}`"
            />
            <button
              type="button"
              :data-testid="`form-array-remove-${index}`"
              @click="removeItem(index)"
            >
              删除
            </button>
          </div>
        </FitFormItem>
        <button type="button" data-testid="form-array-add" @click="addItem">添加项目</button>
      </div>
    </FitFormItem>
    <FitFormItem>
      <div class="form-example__actions">
        <button type="button" data-testid="form-array-submit" @click="submit">校验</button>
        <button type="button" data-testid="form-array-validate-first" @click="validateFirst">
          校验第 1 项
        </button>
        <button type="button" data-testid="form-array-reset" @click="reset">重置</button>
        <span data-testid="form-array-result">{{ result }}</span>
      </div>
    </FitFormItem>
  </FitForm>
</template>

<style>
.form-array__list {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  width: 100%;
}
.form-array__row {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  width: 100%;
}
.form-array__row button {
  flex: none;
  white-space: nowrap;
}
.form-example__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
</style>
