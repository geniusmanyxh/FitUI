<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSwitch } from '../index'

const loading = ref(false)
const value = ref(false)
const cancelValue = ref(false)
const message = ref('')

/** 异步确认：200ms 后允许切换（期间 pending spinner）。 */
function confirmChange(): Promise<boolean> {
  message.value = '确认中…'
  return new Promise((resolve) => {
    setTimeout(() => {
      message.value = '已确认'
      resolve(true)
    }, 200)
  })
}

/** 异步取消：resolve false 阻断切换。 */
function cancelChange(): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(false), 100)
  })
}
</script>

<template>
  <div class="switch-features-example">
    <FitSwitch
      v-model="value"
      :loading="loading"
      aria-label="加载态开关"
      data-testid="sw-feat-loading"
    />
    <button type="button" data-testid="sw-feat-loading-toggle" @click="loading = !loading">
      {{ loading ? '取消加载' : '触发加载' }}
    </button>
    <FitSwitch
      v-model="value"
      :before-change="confirmChange"
      aria-label="异步确认开关"
      data-testid="sw-feat-before"
    />
    <FitSwitch
      v-model="cancelValue"
      :before-change="cancelChange"
      aria-label="异步取消开关"
      data-testid="sw-feat-cancel"
    />
    <span data-testid="sw-feat-state">{{ value ? '开' : '关' }}</span>
    <span data-testid="sw-feat-cancel-state">{{ cancelValue ? '开' : '关' }}</span>
    <span data-testid="sw-feat-message">{{ message }}</span>
  </div>
</template>

<style>
.switch-features-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-16);
  align-items: center;
}
</style>
