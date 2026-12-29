<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitInput } from '../../input'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: () => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({ password: '', confirm: '' })
const rules: Record<string, FitFormRule[]> = {
  password: [{ required: true, message: '请输入密码', trigger: 'change' }],
  confirm: [
    { required: true, message: '请再次输入密码', trigger: 'change' },
    {
      validator: (_rule, value, callback, context) => {
        if (value === context.model.password) callback()
        else callback('两次输入的密码不一致')
      },
      dependencies: ['password'],
      message: '两次输入的密码不一致',
      trigger: 'change',
    },
  ],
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
    data-testid="form-dependencies"
  >
    <FitFormItem label="密码" prop="password">
      <FitInput
        v-model="model.password"
        label="密码"
        type="password"
        placeholder="请输入密码"
        data-testid="form-dependencies-password"
      />
    </FitFormItem>
    <FitFormItem label="确认密码" prop="confirm">
      <FitInput
        v-model="model.confirm"
        label="确认密码"
        type="password"
        placeholder="再次输入密码"
        data-testid="form-dependencies-confirm"
      />
    </FitFormItem>
    <FitFormItem>
      <div class="form-example__actions">
        <button type="button" data-testid="form-dependencies-submit" @click="submit">校验</button>
        <button type="button" data-testid="form-dependencies-reset" @click="reset">重置</button>
        <span data-testid="form-dependencies-result">{{ result }}</span>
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
