<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitForm, FitFormItem } from '../../form'
import { FitSwitch } from '../../switch'
import { FitSelect, type FitSelectOption } from '../index'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳' },
]
const readonly = ref(true)
const model = reactive({ city: 'sh' })
</script>

<template>
  <div class="select-readonly-example" data-testid="select-readonly-example">
    <div class="select-readonly-example__toolbar">
      <FitSwitch v-model="readonly" aria-label="只读模式" data-testid="select-readonly-toggle" />
      <span data-testid="select-readonly-state">{{ readonly ? '只读模式' : '可编辑模式' }}</span>
    </div>
    <FitSelect
      model-value="sh"
      :options="cities"
      readonly
      clearable
      label="只读单选"
      data-testid="select-readonly-single"
    />
    <FitSelect
      :model-value="['bj', 'sh']"
      :options="cities"
      multiple
      readonly
      label="只读多选"
      data-testid="select-readonly-multiple"
    />
    <FitForm
      :model="model"
      :readonly="readonly"
      label-width="72px"
      data-testid="select-readonly-form"
    >
      <FitFormItem label="城市" prop="city" for="select-readonly-form-city">
        <FitSelect
          id="select-readonly-form-city"
          v-model="model.city"
          :options="cities"
          clearable
          label="表单城市"
          data-testid="select-readonly-form-city"
        />
      </FitFormItem>
    </FitForm>
  </div>
</template>

<style>
.select-readonly-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: center;
}
.select-readonly-example__toolbar {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
</style>
