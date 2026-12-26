<script setup lang="ts" vapor>
const props = withDefaults(
  defineProps<{
    label?: string
    disabled?: boolean
  }>(),
  {
    label: 'probe',
    disabled: false,
  },
)

const emit = defineEmits<{
  ping: [value: number]
}>()

const model = defineModel<number>({ default: 0 })

function onClick() {
  if (props.disabled) return
  // Vapor 下父级绑定 v-model 时，赋值后立即读回 model.value 仍是旧 prop 值，
  // 必须用本地变量承载下一个值再 emit。
  const next = model.value + 1
  model.value = next
  emit('ping', next)
}
</script>

<template>
  <div class="fit-probe">
    <span class="fit-probe__prefix"><slot name="prefix" /></span>
    <button type="button" class="fit-probe__btn" :disabled="disabled" @click="onClick">
      <slot>{{ label }}:{{ model }}</slot>
    </button>
  </div>
</template>
