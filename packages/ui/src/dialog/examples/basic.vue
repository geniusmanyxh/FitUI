<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDialog } from '../index'

const open = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="dialog-example">
      <FitButton color="primary" variant="solid" data-testid="dlg-basic-open" @click="open = true">
        打开对话框
      </FitButton>
      <span data-testid="dlg-basic-state">{{ open ? '开' : '关' }}</span>
      <FitDialog v-model:open="open" title="基础对话框" data-testid="dlg-basic">
        <p class="dialog-example__text">
          正文内容：遮罩点击、ESC、关闭按钮、底部取消/确定均可关闭；关闭后焦点还原触发按钮。
        </p>
      </FitDialog>
    </div>
  </FitConfigProvider>
</template>

<style>
.dialog-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
.dialog-example__text {
  margin: 0;
}
</style>
