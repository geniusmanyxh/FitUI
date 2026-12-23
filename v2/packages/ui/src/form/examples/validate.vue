<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitForm, FitFormItem, type FitFormRule, type FitFormRuleTrigger } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  clearValidate: (props?: string | string[]) => void
}
interface ItemHandle {
  validate: (trigger?: FitFormRuleTrigger) => Promise<boolean>
}

const formRef = ref<FormHandle | null>(null)
const nameItem = ref<ItemHandle | null>(null)
const emailItem = ref<ItemHandle | null>(null)
const result = ref('')

const model = reactive({ name: '', email: '' })
const rules: Record<string, FitFormRule[]> = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'change' },
    { min: 2, message: '姓名至少 2 个字符', trigger: 'change' },
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'change' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'change' },
  ],
}

async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '校验失败'
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    label-width="90px"
    data-testid="form-validate"
  >
    <FitFormItem ref="nameItem" label="姓名" prop="name" for="form-validate-name">
      <!-- v-model 原生组合输入保护：composition 期间不更新；change 才触发校验 -->
      <input
        id="form-validate-name"
        v-model="model.name"
        class="form-example__input"
        data-testid="form-validate-name"
        @change="nameItem?.validate('change')"
      />
    </FitFormItem>
    <FitFormItem ref="emailItem" label="邮箱" prop="email" for="form-validate-email">
      <input
        id="form-validate-email"
        v-model="model.email"
        class="form-example__input"
        data-testid="form-validate-email"
        @change="emailItem?.validate('change')"
      />
    </FitFormItem>
    <FitFormItem>
      <button type="button" data-testid="form-validate-submit" @click="submit">校验</button>
      <button
        type="button"
        data-testid="form-validate-clear"
        @click="
          formRef?.clearValidate();
          result = ''
        "
      >
        清空错误
      </button>
      <span data-testid="form-validate-result">{{ result }}</span>
    </FitFormItem>
  </FitForm>
</template>

<style>
.form-example__input {
  box-sizing: border-box;
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font: inherit;
}
.form-example__input:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
