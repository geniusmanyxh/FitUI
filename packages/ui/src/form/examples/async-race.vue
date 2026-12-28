<script setup lang="ts" vapor>
import { onUnmounted, reactive, ref } from 'vue'
import { FitInput } from '../../input'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: () => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({ username: '' })
const timers = new Set<ReturnType<typeof setTimeout>>()
onUnmounted(() => {
  for (const timer of timers) clearTimeout(timer)
  timers.clear()
})

/** 模拟服务端查重：taken 慢返回失败、free 快返回成功，用于演示竞态保护。 */
function checkUsername(_rule: FitFormRule, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const name = String(value)
    const delay = name === 'taken' ? 400 : name === 'free' ? 60 : 200
    const timer = setTimeout(() => {
      timers.delete(timer)
      if (name === 'taken') reject(new Error('用户名已被占用'))
      else resolve()
    }, delay)
    timers.add(timer)
  })
}

const rules: Record<string, FitFormRule[]> = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'change' },
    { validator: checkUsername, trigger: 'change' },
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
    data-testid="form-async-race"
  >
    <FitFormItem label="用户名" prop="username">
      <FitInput
        v-model="model.username"
        label="用户名"
        placeholder="taken 慢校验 / free 快校验"
        data-testid="form-async-race-username"
      />
    </FitFormItem>
    <FitFormItem>
      <div class="form-example__actions">
        <button type="button" data-testid="form-async-race-submit" @click="submit">校验</button>
        <button type="button" data-testid="form-async-race-reset" @click="reset">重置</button>
        <span data-testid="form-async-race-result">{{ result }}</span>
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
