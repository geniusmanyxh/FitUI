<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitButton } from '../../../../packages/ui/src/button/index'
import { FitForm, FitFormItem } from '../../../../packages/ui/src/form/index'
import { FitInput } from '../../../../packages/ui/src/input/index'
import {
  FORM_FIELD_COUNT,
  formModel,
  formResult,
  formRules,
  notifyFormValidationDone,
} from '../scenarios/form-state'

interface FormHandle {
  validate: () => Promise<boolean>
}

const formRef = ref<FormHandle | null>(null)
const fields = Array.from({ length: FORM_FIELD_COUNT }, (_, i) => ({
  key: `field${i}`,
  label: `字段 ${i + 1}`,
  id: `bench-form-field-${i}`,
}))

async function submit(): Promise<void> {
  const ok = (await formRef.value?.validate()) ?? false
  formResult.value = ok ? 'valid' : 'invalid'
  notifyFormValidationDone()
}
</script>

<template>
  <FitForm ref="formRef" :model="formModel" :rules="formRules" label-width="80px">
    <FitFormItem
      v-for="field in fields"
      :key="field.key"
      :label="field.label"
      :prop="field.key"
      :for="field.id"
    >
      <FitInput
        :id="field.id"
        :model-value="formModel[field.key]"
        @update:model-value="formModel[field.key] = $event"
      />
    </FitFormItem>
    <FitButton data-bench-submit @click="submit">校验</FitButton>
    <span data-bench-result>{{ formResult }}</span>
  </FitForm>
</template>
