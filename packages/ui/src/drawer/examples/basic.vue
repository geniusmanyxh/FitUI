<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDrawer } from '../index'

const open = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="drawer-example">
      <FitButton color="primary" variant="solid" data-testid="drw-basic-open" @click="open = true">
        打开抽屉
      </FitButton>
      <span data-testid="drw-basic-state">{{ open ? '开' : '关' }}</span>
      <FitDrawer v-model:open="open" title="基础抽屉" show-footer data-testid="drw-basic">
        <p class="drawer-example__text">
          右侧滑出，默认 md（500px）宽；遮罩点击、ESC、关闭按钮与底部关闭均可关闭。
        </p>
      </FitDrawer>
    </div>
  </FitConfigProvider>
</template>

<style>
.drawer-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
.drawer-example__text {
  margin: 0;
}
</style>
