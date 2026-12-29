<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitForm from '../../form/form.vue'
import FitFormItem from '../../form/form-item.vue'
import type { FitFormRule } from '../../form/types'

const { model, rules } = defineProps<{
  model: Record<string, unknown>
  rules: Record<string, FitFormRule | FitFormRule[]>
}>()

interface FormExpose {
  validate: () => Promise<boolean>
}

const formRef = ref<FormExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await formRef.value?.validate())
}

defineExpose({ runValidate })
</script>

<template>
  <FitForm ref="formRef" :model="model" :rules="rules">
    <FitFormItem label="Name" prop="name">
      <input class="name-input" />
    </FitFormItem>
  </FitForm>
  <button type="button" class="validate-btn" @click="runValidate">validate</button>
  <p class="result">{{ result }}</p>
</template>
