<script setup lang="ts" vapor>
import { computed, provide } from 'vue'
import { RADIO_GROUP_CONTEXT_KEY, nextRadioGroupName, type FitRadioGroupContext } from './context'
import type { FitRadioGroupProps, FitRadioValue } from './types'

const props = defineProps<FitRadioGroupProps>()
const emit = defineEmits<{
  'update:modelValue': [value: FitRadioValue]
  change: [value: FitRadioValue]
}>()

const autoName = nextRadioGroupName()
const model = computed(() => props.modelValue)

/** 选择某值：已选中时 no-op。 */
function select(value: FitRadioValue) {
  if (model.value === value) return
  emit('update:modelValue', value)
  emit('change', value)
}

const context: FitRadioGroupContext = {
  model,
  size: computed(() => props.size),
  disabled: computed(() => props.disabled),
  name: computed(() => props.name ?? autoName),
  select,
}
provide(RADIO_GROUP_CONTEXT_KEY, context)
</script>

<template>
  <div class="fit-radio-group" role="radiogroup">
    <slot />
  </div>
</template>
