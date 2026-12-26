<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitResult } from '../index'
</script>

<template>
  <FitResult
    status="danger"
    title="提交失败"
    sub-title="请核对以下信息后重新提交，或联系管理员处理。"
  >
    <template #extra>
      <div class="result-actions-example__buttons">
        <FitButton color="primary" variant="solid">重新提交</FitButton>
        <FitButton>返回</FitButton>
      </div>
    </template>
    <p class="result-actions-example__detail">错误码：E1024 · 字段「金额」超出限额</p>
  </FitResult>
</template>

<style>
.result-actions-example__buttons {
  display: flex;
  gap: var(--fit-space-12);
}
.result-actions-example__detail {
  margin: 0;
  color: var(--fit-color-text-secondary);
}
</style>
