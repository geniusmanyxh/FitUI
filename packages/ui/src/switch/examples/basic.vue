<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSwitch } from '../index'

const on = ref(false)
const custom = ref('off')
</script>

<template>
  <div class="switch-example">
    <FitSwitch v-model="on" aria-label="基础开关" data-testid="sw-basic" />
    <FitSwitch
      v-model="on"
      active-text="开"
      inactive-text="关"
      aria-label="带文本开关"
      data-testid="sw-text"
    />
    <FitSwitch :model-value="true" disabled aria-label="禁用开关" data-testid="sw-disabled" />
    <FitSwitch :model-value="false" loading aria-label="加载开关" data-testid="sw-loading" />
    <FitSwitch v-model="on" size="sm" aria-label="小号开关" data-testid="sw-sm" />
    <FitSwitch v-model="on" size="lg" aria-label="大号开关" data-testid="sw-lg" />
    <FitSwitch
      v-model="custom"
      active-value="on"
      inactive-value="off"
      aria-label="自定义值开关"
      data-testid="sw-custom"
    />
    <span data-testid="sw-basic-state">{{ on ? '开' : '关' }}</span>
    <span data-testid="sw-custom-state">{{ custom }}</span>
  </div>
</template>

<style>
.switch-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-16);
  align-items: center;
}
</style>
