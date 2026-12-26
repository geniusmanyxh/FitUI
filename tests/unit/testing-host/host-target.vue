<script setup lang="ts" vapor>
import { inject, onScopeDispose } from 'vue'

const props = withDefaults(
  defineProps<{
    label?: string
    disabled?: boolean
  }>(),
  {
    label: 'target',
    disabled: false,
  },
)

const emit = defineEmits<{
  ping: [value: number]
  key: [key: string]
}>()

const model = defineModel<number>({ default: 0 })
const injected = inject<string>('fit-test-inject', '未注入')
const cleanup = inject<{ disposed: boolean } | null>('fit-test-cleanup', null)

onScopeDispose(() => {
  if (cleanup) cleanup.disposed = true
})

function onClick() {
  if (props.disabled) return
  // Vapor defineModel 陷阱（ADR-001 第 3 条）：本地变量承载下一个值再 emit
  const next = model.value + 1
  model.value = next
  emit('ping', next)
}

function onKeydown(e: KeyboardEvent) {
  emit('key', e.key)
}
</script>

<template>
  <div class="fit-host-target" @keydown="onKeydown">
    <span class="fit-host-target__prefix"><slot name="prefix" /></span>
    <span class="fit-host-target__inject">{{ injected }}</span>
    <button type="button" class="fit-host-target__btn" :disabled="disabled" @click="onClick">
      <slot>{{ label }}:{{ model }}</slot>
    </button>
  </div>
</template>
