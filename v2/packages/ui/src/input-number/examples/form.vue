<script setup lang="ts" vapor>
import { reactive } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitInputNumber } from '../index'

const model = reactive<{ count: number | null }>({ count: 1 })
const rules: Record<string, FitFormRule[]> = {
  count: [
    { required: true, message: '请输入数量' },
    { type: 'integer', message: '数量应为整数' },
  ],
}
</script>

<template>
  <FitForm :model="model" :rules="rules" label-width="72px" data-testid="in-form">
    <FitFormItem label="数量" prop="count" for="in-form-count">
      <FitInputNumber
        id="in-form-count"
        v-model="model.count"
        :min="1"
        :max="99"
        value-on-clear="min"
        data-testid="in-form-count"
      />
    </FitFormItem>
  </FitForm>
</template>
