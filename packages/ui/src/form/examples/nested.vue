<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitInput } from '../../input'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: (props?: string | string[]) => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({
  user: {
    address: { city: '北京', zip: '100000' },
    profile: { email: 'zhang@example.com' },
  },
})
const rules: Record<string, FitFormRule[]> = {
  'user.address.city': [{ required: true, message: '请输入城市', trigger: 'change' }],
  'user.address.zip': [{ pattern: /^\d{6}$/, message: '邮编需为 6 位数字', trigger: 'change' }],
  'user.profile.email': [{ type: 'email', message: '邮箱格式不正确', trigger: 'change' }],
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
  <FitForm ref="formRef" :model="model" :rules="rules" label-width="90px" data-testid="form-nested">
    <FitFormItem label="城市" prop="user.address.city">
      <FitInput
        v-model="model.user.address.city"
        label="城市"
        placeholder="请输入城市"
        data-testid="form-nested-city"
      />
    </FitFormItem>
    <FitFormItem label="邮编" prop="user.address.zip">
      <FitInput
        v-model="model.user.address.zip"
        label="邮编"
        placeholder="6 位数字"
        data-testid="form-nested-zip"
      />
    </FitFormItem>
    <FitFormItem label="邮箱" prop="user.profile.email">
      <FitInput
        v-model="model.user.profile.email"
        label="邮箱"
        placeholder="name@example.com"
        data-testid="form-nested-email"
      />
    </FitFormItem>
    <FitFormItem>
      <div class="form-example__actions">
        <button type="button" data-testid="form-nested-submit" @click="submit">校验</button>
        <button type="button" data-testid="form-nested-reset" @click="reset">重置</button>
        <span data-testid="form-nested-result">{{ result }}</span>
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
