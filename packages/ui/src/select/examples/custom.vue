<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const plans: FitSelectOption[] = [
  { value: 'starter', label: '基础版' },
  { value: 'pro', label: '专业版' },
  { value: 'enterprise', label: '企业版' },
]
const tags: FitSelectOption[] = [
  { value: 'frontend', label: '前端' },
  { value: 'backend', label: '后端' },
  { value: 'design', label: '设计' },
]
const emptyOptions: FitSelectOption[] = []
const plan = ref<string | number>('pro')
const roles = ref<(string | number)[]>(['frontend'])
const retryCount = ref(0)

function onRetry(): void {
  retryCount.value += 1
}
</script>

<template>
  <div class="select-custom-example" data-testid="select-custom-example">
    <FitSelect
      v-model="plan"
      :options="plans"
      label="自定义选项与已选项"
      data-testid="select-custom-single"
    >
      <template #option="{ option, selected, active }">
        <span class="select-custom-example__option" :class="{ 'is-active': active }">
          <span class="select-custom-example__dot" aria-hidden="true" />
          <span>{{ option.label }}</span>
          <span class="select-custom-example__meta">{{ selected ? '已选' : option.value }}</span>
        </span>
      </template>
      <template #selected="{ option, label }">
        <span class="select-custom-example__selected">
          <span class="select-custom-example__dot" aria-hidden="true" />
          <span>{{ label }}</span>
          <span class="select-custom-example__meta">{{ option.value }}</span>
        </span>
      </template>
    </FitSelect>
    <span class="select-custom-example__state" data-testid="select-custom-single-state"
      >plan={{ plan }}</span
    >
    <FitSelect
      v-model="roles"
      :options="tags"
      multiple
      label="自定义多选标签"
      data-testid="select-custom-multiple"
    >
      <template #option="{ option, selected }">
        <span class="select-custom-example__option">
          <span>{{ option.label }}</span>
          <span class="select-custom-example__meta">{{ selected ? '✓' : '' }}</span>
        </span>
      </template>
      <template #selected="{ label }">
        <span class="select-custom-example__tag">#{{ label }}</span>
      </template>
    </FitSelect>
    <span class="select-custom-example__state" data-testid="select-custom-multiple-state"
      >roles={{ roles.join(',') }}</span
    >
    <FitSelect
      :options="emptyOptions"
      filterable
      label="自定义空态"
      data-testid="select-custom-empty"
    >
      <template #empty="{ query }">
        <span class="select-custom-example__empty">没有找到「{{ query }}」相关选项</span>
      </template>
    </FitSelect>
    <FitSelect
      :options="emptyOptions"
      error
      label="自定义错误态"
      data-testid="select-custom-error"
      @retry="onRetry"
    >
      <template #error="{ errorText, retry }">
        <span class="select-custom-example__error-text" role="alert">{{ errorText }}</span>
        <button
          type="button"
          class="select-custom-example__retry"
          data-testid="select-custom-retry"
          @click="retry"
        >
          重新加载
        </button>
      </template>
    </FitSelect>
    <span class="select-custom-example__state" data-testid="select-custom-retry-state"
      >retries={{ retryCount }}</span
    >
  </div>
</template>

<style>
.select-custom-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: center;
}
.select-custom-example__option,
.select-custom-example__selected {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  min-width: 0;
}
.select-custom-example__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: var(--fit-radius-circle);
  background: var(--fit-color-primary);
}
.select-custom-example__meta {
  margin-left: auto;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.select-custom-example__tag {
  font-weight: var(--fit-font-weight-semibold);
}
.select-custom-example__empty {
  color: var(--fit-color-text-secondary);
}
.select-custom-example__error-text {
  color: var(--fit-color-danger);
}
.select-custom-example__retry {
  display: inline-flex;
  align-items: center;
  min-height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-primary);
  font-family: inherit;
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
.select-custom-example__retry:hover {
  border-color: var(--fit-color-primary);
}
.select-custom-example__retry:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.select-custom-example__state {
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
