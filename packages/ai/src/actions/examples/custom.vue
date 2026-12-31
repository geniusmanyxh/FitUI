<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiActions } from '../index'
import type { FitAiActionItem } from '../types'

const actions: FitAiActionItem[] = [
  { id: 'share', label: '分享' },
  { id: 'regenerate', label: '重新生成' },
  { id: 'delete', label: '删除', danger: true },
  { id: 'export', label: '导出', disabled: true },
]

const log = ref('')
const disabled = ref(false)

function onAction(item: FitAiActionItem) {
  log.value = item.id
}
</script>

<template>
  <div class="actions-custom-example">
    <FitAiActions
      content="自定义操作与默认插槽示例。"
      :actions="actions"
      :disabled="disabled"
      label="自定义操作"
      data-testid="actions-custom"
      @action="onAction"
    >
      <template #default="{ disabled: slotDisabled }">
        <button
          type="button"
          class="actions-custom-example__slot-button"
          :disabled="slotDisabled"
          data-testid="actions-custom-slot"
          @click="log = 'slot'"
        >
          插槽操作
        </button>
      </template>
    </FitAiActions>
    <div class="actions-custom-example__row">
      <span class="actions-custom-example__label">事件</span>
      <code data-testid="actions-custom-state">{{ log }}</code>
    </div>
    <label class="actions-custom-example__toggle">
      <input v-model="disabled" type="checkbox" data-testid="actions-custom-disabled" />
      禁用全部操作
    </label>
  </div>
</template>

<style>
.actions-custom-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.actions-custom-example__row {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.actions-custom-example__label {
  color: var(--fit-color-text-secondary);
}
.actions-custom-example code {
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
}
.actions-custom-example__slot-button {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: inherit;
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
.actions-custom-example__slot-button:hover:not(:disabled) {
  border-color: var(--fit-color-primary-hover);
}
.actions-custom-example__slot-button:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.actions-custom-example__slot-button:disabled {
  opacity: var(--fit-opacity-disabled);
  cursor: not-allowed;
}
.actions-custom-example__toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
</style>
