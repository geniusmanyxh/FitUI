<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitTooltip } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="tooltip-example">
      <FitTooltip content="这是提示文本" data-testid="tip-basic">
        <FitButton data-testid="tip-basic-trigger">悬停或聚焦</FitButton>
      </FitTooltip>
      <FitTooltip content="延迟 500ms 显示" :delay="500" placement="bottom" data-testid="tip-delay">
        <FitButton data-testid="tip-delay-trigger">延迟触发</FitButton>
      </FitTooltip>
      <FitTooltip content="禁用态不弹出" disabled data-testid="tip-disabled">
        <FitButton data-testid="tip-disabled-trigger">禁用</FitButton>
      </FitTooltip>
    </div>
  </FitConfigProvider>
</template>

<style>
.tooltip-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
