<script setup lang="ts" vapor>
import { reactive } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitInput } from '../index'

const model = reactive({ name: '', email: '' })
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'change' }],
}
</script>

<template>
  <FitForm :model="model" :rules="rules" label-width="72px" data-testid="input-form">
    <FitFormItem label="姓名" prop="name" for="input-form-name">
      <FitInput
        id="input-form-name"
        v-model="model.name"
        placeholder="请输入姓名"
        data-testid="input-form-name"
      />
    </FitFormItem>
    <FitFormItem label="邮箱" prop="email" for="input-form-email">
      <FitInput
        id="input-form-email"
        v-model="model.email"
        type="email"
        placeholder="请输入邮箱"
        data-testid="input-form-email"
      />
    </FitFormItem>
  </FitForm>
</template>
