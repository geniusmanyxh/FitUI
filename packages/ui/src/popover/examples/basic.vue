<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitPopover } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="popover-example">
      <FitPopover title="标题" content="点击触发的气泡卡片内容" data-testid="pov-basic">
        <FitButton data-testid="pov-basic-trigger">点击弹出</FitButton>
      </FitPopover>
      <FitPopover
        title="宽面板"
        content="width=260 且无箭头"
        :width="260"
        :show-arrow="false"
        placement="top"
        data-testid="pov-wide"
      >
        <FitButton data-testid="pov-wide-trigger">宽面板</FitButton>
      </FitPopover>
      <FitPopover title="禁用" content="禁用态不弹出" disabled data-testid="pov-disabled">
        <FitButton data-testid="pov-disabled-trigger">禁用</FitButton>
      </FitPopover>
    </div>
  </FitConfigProvider>
</template>

<style>
.popover-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
