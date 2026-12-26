<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSender } from '../index'

const text = ref('')
const submitted = ref('')

function onSubmit(value: string) {
  submitted.value = value
  text.value = ''
}
</script>

<template>
  <div class="sender-example">
    <FitAiSender
      v-model="text"
      label="基础输入框"
      placeholder="Enter 发送，Shift+Enter 换行"
      data-testid="sender-basic"
      @submit="onSubmit"
    />
    <span data-testid="sender-basic-state">{{ submitted }}</span>
    <FitAiSender size="sm" label="小尺寸" placeholder="sm" data-testid="sender-sm" />
    <FitAiSender size="md" label="中尺寸" placeholder="md" data-testid="sender-md" />
    <FitAiSender size="lg" label="大尺寸" placeholder="lg" data-testid="sender-lg" />
    <FitAiSender model-value="禁用状态" disabled label="禁用" data-testid="sender-disabled" />
    <FitAiSender
      model-value="内容过长"
      error="内容超出限制，请精简后重试"
      label="错误状态"
      data-testid="sender-error"
    />
    <FitAiSender
      :autosize="{ minRows: 2, maxRows: 4 }"
      label="自适应行数"
      placeholder="minRows=2 maxRows=4"
      data-testid="sender-autosize"
    />
    <FitAiSender
      :autosize="false"
      label="固定两行"
      placeholder="固定 2 行"
      data-testid="sender-fixed"
    />
  </div>
</template>

<style>
.sender-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
