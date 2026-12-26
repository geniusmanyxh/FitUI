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
const usernameItem = ref<ItemHandle | null>(null)
const result = ref('')

const model = reactive({ username: '' })

/** 模拟服务端查重：300ms 延迟，admin 视为已占用（reject 携带错误文案）。 */
function checkUsername(_rule: FitFormRule, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (value === 'admin') reject(new Error('用户名已被占用'))
      else resolve()
    }, 300)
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
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules" label-width="90px" data-testid="form-async">
    <FitFormItem ref="usernameItem" label="用户名" prop="username" for="form-async-username">
      <input
        id="form-async-username"
        v-model="model.username"
        class="form-example__input"
        data-testid="form-async-username"
        @change="usernameItem?.validate('change')"
      />
    </FitFormItem>
    <FitFormItem>
      <button type="button" data-testid="form-async-submit" @click="submit">校验</button>
      <button
        type="button"
        data-testid="form-async-clear"
        @click="
          formRef?.clearValidate();
          result = ''
        "
      >
        清空错误
      </button>
      <span data-testid="form-async-result">{{ result }}</span>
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
