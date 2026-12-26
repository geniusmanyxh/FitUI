<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitFormItemProps, FitFormRuleTrigger } from '../types'
import FitFormItem from '../form-item.vue'

// 测试宿主：驱动独立 FitFormItem 的 defineExpose（validate/resetField/clearValidate）
interface ItemExpose {
  validate: (trigger?: FitFormRuleTrigger) => Promise<boolean>
  resetField: () => void
  clearValidate: () => void
}

const {
  label = undefined,
  prop = undefined,
  rules = undefined,
  error = undefined,
  required = undefined,
} = defineProps<FitFormItemProps>()

const item = ref<ItemExpose | null>(null)
const result = ref('')

async function runValidate() {
  result.value = String(await item.value?.validate())
}
</script>

<template>
  <FitFormItem
    ref="item"
    :label="label"
    :prop="prop"
    :rules="rules"
    :error="error"
    :required="required"
  >
    <input class="item-input" />
  </FitFormItem>
  <button class="validate-trigger" @click="runValidate">validate</button>
  <button class="reset-trigger" @click="item?.resetField()">reset</button>
  <button class="clear-trigger" @click="item?.clearValidate()">clear</button>
  <p class="item-result">{{ result }}</p>
</template>
