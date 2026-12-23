<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, provide } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_CONTEXT_KEY, type FitFormField } from './context'
import type { FitFormProps } from './types'

const {
  model = undefined,
  rules = undefined,
  labelPosition = 'right',
  labelWidth = undefined,
  labelSuffix = undefined,
  inline = false,
  disabled = false,
  size: sizeProp = undefined,
  hideRequiredAsterisk = false,
  showMessage = true,
} = defineProps<FitFormProps>()
const emit = defineEmits<{
  validate: [ok: boolean, invalidFields: Record<string, string>]
}>()

const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
const size = computed<FitSize>(() => sizeProp ?? config?.size.value ?? 'md')

// 字段注册表：FormItem 挂载即注册、卸载即注销
const fields: FitFormField[] = []
function addField(field: FitFormField) {
  fields.push(field)
}
function removeField(field: FitFormField) {
  const index = fields.indexOf(field)
  if (index >= 0) fields.splice(index, 1)
}

provide(FORM_CONTEXT_KEY, {
  model: computed(() => model),
  rules: computed(() => rules),
  labelPosition: computed(() => labelPosition),
  labelWidth: computed(() => labelWidth),
  labelSuffix: computed(() => labelSuffix),
  inline: computed(() => inline),
  disabled: computed(() => disabled),
  // 不铸默认值：未设置时由控件继续向 ConfigProvider 回退
  size: computed(() => sizeProp ?? config?.size.value),
  hideRequiredAsterisk: computed(() => hideRequiredAsterisk),
  showMessage: computed(() => showMessage),
  addField,
  removeField,
})

async function validate(): Promise<boolean> {
  const results = await Promise.all(fields.map((field) => field.validate()))
  const ok = results.every(Boolean)
  const invalidFields: Record<string, string> = {}
  fields.forEach((field, index) => {
    if (!results[index]) invalidFields[field.prop] = field.getMessage()
  })
  emit('validate', ok, invalidFields)
  return ok
}

async function validateField(props: string | string[]): Promise<boolean> {
  const names = Array.isArray(props) ? props : [props]
  const targets = fields.filter((field) => names.includes(field.prop))
  const results = await Promise.all(targets.map((field) => field.validate()))
  return results.every(Boolean)
}

function clearValidate(props?: string | string[]) {
  const names = props === undefined ? null : Array.isArray(props) ? props : [props]
  for (const field of fields) {
    if (!names || names.includes(field.prop)) field.clearValidate()
  }
}

function resetFields() {
  for (const field of fields) field.resetField()
}

defineExpose({ validate, validateField, clearValidate, resetFields })

const rootClass = computed(() => [
  'fit-form',
  `fit-form--${labelPosition}`,
  `fit-form--${size.value}`,
  {
    'is-inline': inline,
    'is-disabled': disabled,
  },
])
</script>

<template>
  <form :class="rootClass" novalidate @submit.prevent>
    <slot />
  </form>
</template>
