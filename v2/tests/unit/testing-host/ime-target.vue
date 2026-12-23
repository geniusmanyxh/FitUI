<script setup lang="ts" vapor>
const emit = defineEmits<{
  record: [type: string, value: string]
}>()

const model = defineModel<string>({ default: '' })

function onInput(e: Event) {
  const value = (e.target as HTMLInputElement).value
  model.value = value
  emit('record', 'input', value)
}

function onCompositionStart() {
  emit('record', 'compositionstart', '')
}

function onCompositionEnd(e: CompositionEvent) {
  const value = (e.target as HTMLInputElement).value
  model.value = value
  emit('record', 'compositionend', value)
}
</script>

<template>
  <input
    class="fit-ime-target"
    type="text"
    :value="model"
    @input="onInput"
    @compositionstart="onCompositionStart"
    @compositionend="onCompositionEnd"
  />
</template>
