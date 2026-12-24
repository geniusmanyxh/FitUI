<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitPopover } from '../index'

const manualOpen = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="popover-trigger-example">
      <FitPopover content="悬停触发，移入浮层不关闭" trigger="hover" data-testid="pov-hover">
        <FitButton data-testid="pov-hover-trigger">hover 触发</FitButton>
      </FitPopover>
      <FitPopover content="聚焦触发，失焦关闭" trigger="focus" data-testid="pov-focus">
        <FitButton data-testid="pov-focus-trigger">focus 触发</FitButton>
      </FitPopover>
      <FitPopover
        v-model:open="manualOpen"
        content="manual 仅受 v-model:open 控制"
        trigger="manual"
        data-testid="pov-manual"
      >
        <FitButton data-testid="pov-manual-trigger">manual 触发</FitButton>
      </FitPopover>
      <FitButton data-testid="pov-manual-toggle" @click="manualOpen = !manualOpen">
        切换 manual
      </FitButton>
    </div>
  </FitConfigProvider>
</template>

<style>
.popover-trigger-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
