<script setup lang="ts" vapor>
import { computed, provide } from 'vue'
import { CHECKBOX_GROUP_CONTEXT_KEY, type FitCheckboxGroupContext } from './context'
import type { FitCheckboxGroupProps, FitCheckboxValue } from './types'

const props = defineProps<FitCheckboxGroupProps>()
const emit = defineEmits<{
  'update:modelValue': [value: FitCheckboxValue[]]
  change: [value: FitCheckboxValue[]]
}>()

const model = computed<FitCheckboxValue[]>(() => props.modelValue ?? [])

/** 切换标识值：min/max 达界时不生效（no-op 截断）。 */
function toggle(value: FitCheckboxValue) {
  const current = model.value
  let next: FitCheckboxValue[]
  if (current.includes(value)) {
    if (props.min !== undefined && current.length <= props.min) return
    next = current.filter((item) => item !== value)
  } else {
    if (props.max !== undefined && current.length >= props.max) return
    next = [...current, value]
  }
  emit('update:modelValue', next)
  emit('change', next)
}

const context: FitCheckboxGroupContext = {
  model,
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
  toggle,
}
provide(CHECKBOX_GROUP_CONTEXT_KEY, context)
</script>

<template>
  <div class="fit-checkbox-group" role="group">
    <slot />
  </div>
</template>
