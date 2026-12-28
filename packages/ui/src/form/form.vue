<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, nextTick, provide } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_CONTEXT_KEY, type FitFormField } from './context'
import { canonicalFormPath } from './path'
import type { FitFormProps } from './types'

const {
  model = undefined,
  rules = undefined,
  labelPosition = 'right',
  labelWidth = undefined,
  labelSuffix = undefined,
  inline = false,
  disabled = false,
  readonly = false,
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
  readonly: computed(() => readonly),
  // 不铸默认值：未设置时由控件继续向 ConfigProvider 回退
  size: computed(() => sizeProp ?? config?.size.value),
  hideRequiredAsterisk: computed(() => hideRequiredAsterisk),
  showMessage: computed(() => showMessage),
  addField,
  removeField,
})

function matchesProp(fieldProp: string, target: string): boolean {
  if (fieldProp === target) return true
  const a = canonicalFormPath(fieldProp)
  const b = canonicalFormPath(target)
  return a !== null && b !== null && a === b
}

function filterFields(props?: string | string[]): FitFormField[] {
  if (props === undefined) return [...fields]
  const names = Array.isArray(props) ? props : [props]
  return fields.filter((field) => names.some((name) => matchesProp(field.prop, name)))
}

function firstFailedField(failed: FitFormField[]): FitFormField | undefined {
  if (failed.length <= 1) return failed[0]
  const entries = failed.map((field, index) => ({ field, index, el: field.getElement() }))
  entries.sort((a, b) => {
    if (!a.el || !b.el || a.el === b.el) return a.index - b.index
    const position = a.el.compareDocumentPosition(b.el)
    if (position & 4) return -1
    if (position & 2) return 1
    return a.index - b.index
  })
  return entries[0]?.field
}

let validateCallSeq = 0
let latestValidatePromise: Promise<boolean> | null = null

async function validate(): Promise<boolean> {
  const callSeq = ++validateCallSeq
  const run = (async () => {
    const snapshot = [...fields]
    const results = await Promise.all(snapshot.map((field) => field.validate()))
    if (callSeq !== validateCallSeq) return false
    const ok = results.every(Boolean)
    const invalidFields: Record<string, string> = {}
    snapshot.forEach((field, index) => {
      if (!results[index]) invalidFields[field.prop] = field.getMessage()
    })
    emit('validate', ok, invalidFields)
    if (!ok) {
      await nextTick()
      if (callSeq !== validateCallSeq) return latestValidatePromise ?? false
      const failed = snapshot.filter((_, index) => !results[index])
      firstFailedField(failed)?.scrollToField()
    }
    return ok
  })()
  latestValidatePromise = run
  const result = await run
  if (callSeq !== validateCallSeq && latestValidatePromise) {
    return latestValidatePromise
  }
  return result
}

async function validateField(props: string | string[]): Promise<boolean> {
  const targets = filterFields(props)
  const results = await Promise.all(targets.map((field) => field.validate()))
  return results.every(Boolean)
}

function clearValidate(props?: string | string[]) {
  for (const field of filterFields(props)) field.clearValidate()
}

function resetFields(props?: string | string[]) {
  for (const field of filterFields(props)) field.resetField()
}

function scrollToField(prop: string) {
  const target = fields.find((field) => matchesProp(field.prop, prop))
  target?.scrollToField()
}

defineExpose({ validate, validateField, clearValidate, resetFields, scrollToField })

const rootClass = computed(() => [
  'fit-form',
  `fit-form--${labelPosition}`,
  `fit-form--${size.value}`,
  {
    'is-inline': inline,
    'is-disabled': disabled,
    'is-readonly': readonly,
  },
])
</script>

<template>
  <form :class="rootClass" novalidate @submit.prevent>
    <slot />
  </form>
</template>
