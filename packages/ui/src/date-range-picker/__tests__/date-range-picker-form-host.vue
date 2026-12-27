<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitDateRangePicker, type FitDateRangeValue } from '../index'

// 测试宿主：FitForm + FitFormItem + FitDateRangePicker 表单校验/重置/禁用传导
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
  initial?: FitDateRangeValue
}>()
const emit = defineEmits<{
  change: [value: FitDateRangeValue]
}>()

const model = reactive<{ range: FitDateRangeValue }>({ range: initial })
const form = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitForm ref="form" :model="model" :rules="rules" :disabled="disabled" label-width="72px">
    <FitFormItem label="日期范围" prop="range" for="drp-form-range">
      <FitDateRangePicker
        id="drp-form-range"
        v-model="model.range"
        label="日期范围"
        clearable
        data-testid="drp-form-range"
        @change="(value) => emit('change', value)"
      />
    </FitFormItem>
  </FitForm>
  <button class="validate-trigger" type="button" @click="runValidate">validate</button>
  <button class="reset-trigger" type="button" @click="form?.resetFields()">reset</button>
  <button class="clear-validate-trigger" type="button" @click="form?.clearValidate()">clear</button>
  <span class="form-result">{{ result }}</span>
  <span class="form-value">{{ model.range ? `${model.range[0]} ~ ${model.range[1]}` : '空' }}</span>
</template>
