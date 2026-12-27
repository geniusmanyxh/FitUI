<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitTimePicker, type FitTimeValue } from '../index'

// 测试宿主：FitForm + FitFormItem + FitTimePicker 表单校验/重置/禁用传导
interface FormExpose {
  validate: () => Promise<boolean>
  resetFields: () => void
  clearValidate: () => void
}

const {
  rules = undefined,
  disabled = false,
  initial = null,
} = defineProps<{
  rules?: Record<string, FitFormRule | FitFormRule[]>
  disabled?: boolean
  initial?: FitTimeValue
}>()
const emit = defineEmits<{
  change: [value: FitTimeValue]
}>()

const model = reactive<{ time: FitTimeValue }>({ time: initial })
const form = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitForm ref="form" :model="model" :rules="rules" :disabled="disabled" label-width="72px">
    <FitFormItem label="时间" prop="time" for="tp-form-time">
      <FitTimePicker
        id="tp-form-time"
        v-model="model.time"
        label="时间"
        clearable
        data-testid="tp-form-time"
        @change="(value) => emit('change', value)"
      />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="reset-trigger" type="button" @click="form?.resetFields()">reset</button>
  <button class="clear-validate-trigger" type="button" @click="form?.clearValidate()">clear</button>
  <span class="form-result">{{ result }}</span>
  <span class="form-value">{{ model.time ?? '空' }}</span>
</template>
