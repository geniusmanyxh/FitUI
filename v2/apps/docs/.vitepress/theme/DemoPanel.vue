<script setup lang="ts">
import { reactive } from 'vue'
import { sendDemoCommand } from './demo-bridge'

export interface DemoControlOption {
  label: string
  value: string | number | boolean
}

export interface DemoControl {
  key: string
  label: string
  type: 'select' | 'switch' | 'text'
  options?: DemoControlOption[]
  default?: string | number | boolean
}

const props = defineProps<{
  /** 目标演示 ID，命令广播到页面内全部同名 DemoFrame */
  demo: string
  controls: DemoControl[]
}>()

function defaultValue(control: DemoControl): string | number | boolean {
  if (control.default !== undefined) return control.default
  if (control.type === 'switch') return false
  if (control.type === 'select') return control.options?.[0]?.value ?? ''
  return ''
}

const values = reactive<Record<string, string | number | boolean>>({})
for (const control of props.controls) {
  values[control.key] = defaultValue(control)
}

function update() {
  sendDemoCommand(props.demo, { type: 'demo:update-props', props: { ...values } })
}

function reset() {
  for (const control of props.controls) {
    values[control.key] = defaultValue(control)
  }
  sendDemoCommand(props.demo, { type: 'demo:reset' })
}
</script>

<template>
  <div class="fit-demo-panel" data-testid="demo-panel">
    <div v-for="control in controls" :key="control.key" class="fit-demo-panel__control">
      <label class="fit-demo-panel__label" :for="`fit-demo-control-${demo}-${control.key}`">
        {{ control.label }}
      </label>
      <select
        v-if="control.type === 'select'"
        :id="`fit-demo-control-${demo}-${control.key}`"
        v-model="values[control.key]"
        class="fit-demo-panel__select"
        @change="update"
      >
        <option
          v-for="option in control.options ?? []"
          :key="String(option.value)"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
      <input
        v-else-if="control.type === 'switch'"
        :id="`fit-demo-control-${demo}-${control.key}`"
        v-model="values[control.key]"
        class="fit-demo-panel__switch"
        type="checkbox"
        @change="update"
      />
      <input
        v-else
        :id="`fit-demo-control-${demo}-${control.key}`"
        v-model="values[control.key]"
        class="fit-demo-panel__text"
        type="text"
        @change="update"
      />
    </div>
    <button
      type="button"
      class="fit-demo-panel__reset"
      data-testid="demo-panel-reset"
      @click="reset"
    >
      重置
    </button>
  </div>
</template>
