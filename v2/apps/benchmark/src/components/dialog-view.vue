<script setup lang="ts" vapor>
import { FitDialog } from '../../../../packages/ui/src/dialog/index'
import { dialogOpen } from '../scenarios/state'
</script>

<template>
  <FitDialog v-model:open="dialogOpen" title="基准对话框" destroy-on-close>
    <p>确定性对话框内容：性能基准挂载卸载循环。</p>
  </FitDialog>
</template>
