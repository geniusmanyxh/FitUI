<script setup lang="ts" vapor>
// 视口边缘 flip 演示：触发器固定贴边，请求方位空间不足时自动翻转到对侧（mobile 视口必测）。
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitTooltip } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="tooltip-edge-example">
      <p class="tooltip-edge-example__text">
        三个触发器固定贴近视口边缘：top / bottom / left 请求方位空间不足时自动 flip。
      </p>
      <FitTooltip
        content="顶部边缘：flip 到 bottom"
        placement="top"
        class="tooltip-edge-example__top"
        data-testid="tip-edge-top"
      >
        <FitButton data-testid="tip-edge-top-trigger">顶边</FitButton>
      </FitTooltip>
      <FitTooltip
        content="底部边缘：flip 到 top"
        placement="bottom"
        class="tooltip-edge-example__bottom"
        data-testid="tip-edge-bottom"
      >
        <FitButton data-testid="tip-edge-bottom-trigger">底边</FitButton>
      </FitTooltip>
      <FitTooltip
        content="左侧边缘：flip 到 right"
        placement="left"
        class="tooltip-edge-example__left"
        data-testid="tip-edge-left"
      >
        <FitButton data-testid="tip-edge-left-trigger">左边</FitButton>
      </FitTooltip>
    </div>
  </FitConfigProvider>
</template>

<style>
.tooltip-edge-example {
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
.tooltip-edge-example__text {
  margin: 0;
}
.tooltip-edge-example__top {
  position: fixed;
  top: var(--fit-space-4);
  left: 40%;
}
.tooltip-edge-example__bottom {
  position: fixed;
  bottom: var(--fit-space-4);
  left: 40%;
}
.tooltip-edge-example__left {
  position: fixed;
  top: 50%;
  left: var(--fit-space-4);
}
</style>
