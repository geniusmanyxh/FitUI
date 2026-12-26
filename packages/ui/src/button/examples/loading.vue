<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitButton } from '../index'

const loading = ref(false)

function submit() {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 2000)
}
</script>

<template>
  <div class="btn-loading">
    <FitButton color="primary" variant="solid" :loading="loading" @click="submit">
      {{ loading ? '提交中…' : '提交' }}
    </FitButton>
    <FitButton color="primary" variant="solid" loading>加载中</FitButton>
    <FitButton color="success" variant="soft" loading>处理中</FitButton>
  </div>
</template>

<style>
.btn-loading {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
