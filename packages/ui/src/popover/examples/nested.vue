<script setup lang="ts" vapor>
// 嵌套弹层：内层经局部 dark Provider 继承主题，z-index 经 nextZIndex 递增；
// ESC / 外部点击仅最顶层响应。
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitPopover } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="popover-nested-example">
      <FitPopover title="外层" placement="bottom-start" :width="240" data-testid="pov-outer">
        <FitButton data-testid="pov-outer-trigger">打开外层</FitButton>
        <template #content>
          <p class="popover-nested-example__text">外层内容，内层为局部暗色主题：</p>
          <FitConfigProvider theme="dark">
            <FitPopover
              title="内层"
              content="嵌套弹层，层级递增"
              placement="right"
              data-testid="pov-inner"
            >
              <FitButton data-testid="pov-inner-trigger">打开内层</FitButton>
            </FitPopover>
          </FitConfigProvider>
        </template>
      </FitPopover>
    </div>
  </FitConfigProvider>
</template>

<style>
.popover-nested-example {
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
.popover-nested-example__text {
  margin: 0 0 var(--fit-space-8);
}
</style>
