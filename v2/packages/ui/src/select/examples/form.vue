<script setup lang="ts" vapor>
import { reactive } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitSelect, type FitSelectOption } from '../index'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
]
const model = reactive({ city: '' })
const rules: Record<string, FitFormRule[]> = {
  city: [{ required: true, message: '请选择城市', trigger: 'change' }],
}
</script>

<template>
  <FitForm :model="model" :rules="rules" label-width="72px" data-testid="select-form">
    <FitFormItem label="城市" prop="city" for="select-form-city">
      <FitSelect
        id="select-form-city"
        v-model="model.city"
        :options="cities"
        name="city"
        clearable
        label="城市"
        placeholder="请选择城市"
        data-testid="select-form-city"
      />
    </FitFormItem>
  </FitForm>
</template>
