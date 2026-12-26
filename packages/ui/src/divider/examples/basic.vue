<script setup lang="ts" vapor>
import { FitDivider } from '../index'
</script>

<template>
  <div class="demo-divider-basic">
    <p>上方内容</p>
    <FitDivider />
    <p>实线分隔</p>
    <FitDivider line-style="dashed">虚线与文字</FitDivider>
    <p>居左文字</p>
    <FitDivider line-style="dotted" content-position="left">点线</FitDivider>
    <p>
      行内文字
      <FitDivider direction="vertical" />
      垂直分隔
      <FitDivider direction="vertical" line-style="dashed" />
      虚线垂直
    </p>
  </div>
</template>

<style scoped>
.demo-divider-basic {
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
  color: var(--fit-color-text-primary);
}
</style>
