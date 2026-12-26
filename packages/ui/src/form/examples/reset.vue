<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitSwitch } from '../../switch'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: () => void
  clearValidate: (props?: string | string[]) => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')

// 初始值即重置快照：resetFields 恢复这些值（不再删除 model 键）
const model = reactive({ name: '张三', age: 28, subscribe: true })
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名' }],
  age: [{ type: 'number', min: 18, message: '年龄须为不小于 18 的数字' }],
}

async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '校验失败'
}
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules" label-width="90px" data-testid="form-reset">
    <FitFormItem label="姓名" prop="name" for="form-reset-name">
      <input
        id="form-reset-name"
        v-model="model.name"
        class="form-example__input"
        data-testid="form-reset-name"
      />
    </FitFormItem>
    <FitFormItem label="年龄" prop="age" for="form-reset-age">
      <input
        id="form-reset-age"
        v-model.number="model.age"
        type="number"
        class="form-example__input"
        data-testid="form-reset-age"
      />
    </FitFormItem>
    <FitFormItem label="订阅通知" prop="subscribe">
      <FitSwitch
        v-model="model.subscribe"
        aria-label="订阅通知"
        data-testid="form-reset-subscribe"
      />
    </FitFormItem>
    <FitFormItem>
      <button type="button" data-testid="form-reset-submit" @click="submit">校验</button>
      <button
        type="button"
        data-testid="form-reset-reset"
        @click="
          formRef?.resetFields();
          result = ''
        "
      >
        重置
      </button>
      <button
        type="button"
        data-testid="form-reset-clear"
        @click="
          formRef?.clearValidate();
          result = ''
        "
      >
        清空错误
      </button>
      <span data-testid="form-reset-result">{{ result }}</span>
      <span data-testid="form-reset-state"
        >{{ model.name }} / {{ model.age }} / {{ model.subscribe }}</span
      >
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
