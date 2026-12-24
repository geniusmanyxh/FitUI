<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitCheckbox } from '../../checkbox'
import { FitDialog } from '../index'

const open = ref(false)
const allowClose = ref(false)
function beforeClose(): boolean {
  return allowClose.value
}
function forceClose(): void {
  allowClose.value = true
  open.value = false
}
</script>

<template>
  <FitConfigProvider>
    <div class="dialog-example">
      <FitButton color="primary" variant="solid" data-testid="dlg-custom-open" @click="open = true">
        打开自定义对话框
      </FitButton>
      <span data-testid="dlg-custom-state">{{ open ? '开' : '关' }}</span>
      <FitDialog
        v-model:open="open"
        center
        width="420px"
        :before-close="beforeClose"
        data-testid="dlg-custom"
      >
        <template #title>自定义标题插槽</template>
        <p class="dialog-example__text">
          beforeClose 拦截：勾选“允许关闭”后遮罩/ESC/关闭按钮才能关闭。
        </p>
        <FitCheckbox v-model="allowClose" label="允许关闭" data-testid="dlg-custom-allow" />
        <template #footer>
          <FitButton
            color="primary"
            variant="solid"
            data-testid="dlg-custom-done"
            @click="forceClose"
          >
            完成并关闭
          </FitButton>
        </template>
      </FitDialog>
    </div>
  </FitConfigProvider>
</template>
