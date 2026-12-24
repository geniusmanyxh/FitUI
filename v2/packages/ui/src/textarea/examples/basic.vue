<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTextarea } from '../index'

const text = ref('')
</script>

<template>
  <div class="ta-example">
    <FitTextarea
      v-model="text"
      label="基础文本域"
      placeholder="请输入内容"
      data-testid="ta-basic"
    />
    <span data-testid="ta-basic-state">{{ text }}</span>
    <FitTextarea
      model-value="字数统计"
      :maxlength="100"
      show-word-limit
      label="字数统计"
      data-testid="ta-limit"
    />
    <FitTextarea :rows="4" label="四行" placeholder="rows=4" data-testid="ta-rows" />
    <FitTextarea
      resize="vertical"
      label="纵向缩放"
      placeholder="可纵向缩放"
      data-testid="ta-resize"
    />
    <FitTextarea model-value="禁用状态" disabled label="禁用" data-testid="ta-disabled" />
    <FitTextarea model-value="只读状态" readonly label="只读" data-testid="ta-readonly" />
  </div>
</template>

<style>
.ta-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
