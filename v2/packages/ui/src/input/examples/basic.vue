<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitInput } from '../index'

const text = ref('')
</script>

<template>
  <div class="input-example">
    <FitInput v-model="text" label="基础输入" placeholder="请输入内容" data-testid="input-basic" />
    <span data-testid="input-basic-state">{{ text }}</span>
    <FitInput model-value="小尺寸" size="sm" label="小尺寸" data-testid="input-sm" />
    <FitInput model-value="中尺寸" size="md" label="中尺寸" data-testid="input-md" />
    <FitInput model-value="大尺寸" size="lg" label="大尺寸" data-testid="input-lg" />
    <FitInput model-value="禁用状态" disabled label="禁用" data-testid="input-disabled" />
    <FitInput model-value="只读状态" readonly label="只读" data-testid="input-readonly" />
  </div>
</template>

<style>
.input-example {
  display: grid;
  grid-template-columns: minmax(0, 260px);
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
