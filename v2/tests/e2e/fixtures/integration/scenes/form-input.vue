<script setup lang="ts" vapor>
// 场景 2+3（跨组件组合）：Form × FitInput（IME 组合输入）× InputNumber × Switch
// 校验触发 / 失败汇总 / resetFields 初始快照 / Form disabled 传导。
// Select 部分留待 C11 合并后补充（见 Q01 报告接线点）。
import { reactive, ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitForm, FitFormItem, type FitFormRule } from '../../../../../packages/ui/src/form/index'
import { FitInput } from '../../../../../packages/ui/src/input/index'
import { FitInputNumber } from '../../../../../packages/ui/src/input-number/index'
import { FitSwitch } from '../../../../../packages/ui/src/switch/index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: () => void
  clearValidate: (props?: string | string[]) => void
}

const formRef = ref<FormHandle | null>(null)
const result = ref('')
const formDisabled = ref(false)

// 初始值即重置快照：resetFields 恢复这些值
const model = reactive({ name: '张三', age: 28, subscribe: true })
const rules: Record<string, FitFormRule[]> = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'change' },
    { min: 2, message: '姓名至少 2 个字符', trigger: 'change' },
  ],
  age: [{ type: 'number', min: 18, message: '年龄须为不小于 18 的数字' }],
}

async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '校验失败'
}
</script>

<template>
  <div class="ig-form">
    <FitForm
      ref="formRef"
      :model="model"
      :rules="rules"
      :disabled="formDisabled"
      label-width="90px"
      data-testid="ig-form"
    >
      <FitFormItem label="姓名" prop="name" for="ig-form-name">
        <FitInput id="ig-form-name" v-model="model.name" data-testid="ig-form-name" />
      </FitFormItem>
      <FitFormItem label="年龄" prop="age" for="ig-form-age">
        <FitInputNumber
          id="ig-form-age"
          v-model="model.age"
          :min="1"
          :max="99"
          data-testid="ig-form-age"
        />
      </FitFormItem>
      <FitFormItem label="订阅通知" prop="subscribe">
        <FitSwitch
          v-model="model.subscribe"
          aria-label="订阅通知"
          data-testid="ig-form-subscribe"
        />
      </FitFormItem>
      <FitFormItem>
        <div class="ig-form__actions">
          <FitButton color="primary" variant="solid" data-testid="ig-form-submit" @click="submit">
            校验
          </FitButton>
          <FitButton
            data-testid="ig-form-reset"
            @click="
              formRef?.resetFields();
              result = ''
            "
          >
            重置
          </FitButton>
          <FitButton
            data-testid="ig-form-clear"
            @click="
              formRef?.clearValidate();
              result = ''
            "
          >
            清空错误
          </FitButton>
        </div>
      </FitFormItem>
    </FitForm>
    <FitButton data-testid="ig-form-toggle-disabled" @click="formDisabled = !formDisabled">
      切换表单禁用
    </FitButton>
    <span data-testid="ig-form-result">{{ result }}</span>
    <span data-testid="ig-form-state"
      >{{ model.name }} / {{ model.age }} / {{ model.subscribe }}</span
    >
  </div>
</template>

<style>
.ig-form {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
.ig-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
