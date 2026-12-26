<script setup lang="ts" vapor>
import { vLoading } from '../directive'

const active = defineModel<boolean>('active', { default: true })
</script>

<template>
  <div v-loading="active" data-testid="host-container">容器内容</div>
  <div v-loading.fullscreen="active" data-testid="host-fullscreen">全屏宿主</div>
  <div v-loading data-testid="host-static">静态宿主</div>
  <div v-loading="active" style="position: absolute" data-testid="host-positioned">已定位宿主</div>
</template>
