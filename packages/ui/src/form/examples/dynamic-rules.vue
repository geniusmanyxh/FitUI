<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitInput } from '../../input'
import { FitSwitch } from '../../switch'
import { FitForm, FitFormItem, type FitFormRuleSource } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: () => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({ notify: false, contact: '', code: '' })
const rules: Record<string, FitFormRuleSource> = {
  contact: (current) =>
    current.notify
      ? [
          { required: true, message: '开启通知后请填写联系方式', trigger: 'change' },
          { type: 'email', message: '邮箱格式不正确', trigger: 'change' },
        ]
      : [],
  code: (current) =>
    current.notify
      ? { required: true, message: '开启通知后请填写验证码', trigger: 'change' }
      : { len: 4, message: '验证码需为 4 位', trigger: 'change' },
}

async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '校验失败'
}
function reset() {
  formRef.value?.resetFields()
  result.value = ''
}
</script>

<template>
  <FitForm
    ref="formRef"
    :model="model"
    :rules="rules"
    label-width="90px"
    data-testid="form-dynamic-rules"
  >
    <FitFormItem label="开启通知" prop="notify">
      <FitSwitch v-model="model.notify" aria-label="开启通知" data-testid="form-dynamic-notify" />
    </FitFormItem>
    <FitFormItem label="联系方式" prop="contact">
      <FitInput
        v-model="model.contact"
        label="联系方式"
        placeholder="邮箱地址"
        data-testid="form-dynamic-contact"
      />
    </FitFormItem>
    <FitFormItem label="验证码" prop="code">
      <FitInput
        v-model="model.code"
        label="验证码"
        placeholder="4 位验证码"
        data-testid="form-dynamic-code"
      />
    </FitFormItem>
    <FitFormItem>
      <div class="form-example__actions">
        <button type="button" data-testid="form-dynamic-submit" @click="submit">校验</button>
        <button type="button" data-testid="form-dynamic-reset" @click="reset">重置</button>
        <span data-testid="form-dynamic-result">{{ result }}</span>
      </div>
    </FitFormItem>
  </FitForm>
</template>

<style>
.form-example__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
</style>
