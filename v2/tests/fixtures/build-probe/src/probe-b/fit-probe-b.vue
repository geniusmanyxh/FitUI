<script setup lang="ts" vapor>
import type { FitProbeBProps } from './types'

withDefaults(defineProps<FitProbeBProps>(), { placeholder: 'probe-b' })

const model = defineModel<string>({ default: '' })

function onInput(event: Event) {
  // 陷阱 1（ADR-001 第 3 条）：用本地变量承载下一个值再 emit，不同步读回 model。
  const next = (event.target as HTMLInputElement).value
  model.value = next
}
</script>

<template>
  <input class="fit-probe-b" :value="model" :placeholder="placeholder" @input="onInput" />
</template>
