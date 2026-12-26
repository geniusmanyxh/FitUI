<script setup lang="ts" vapor>
import { onScopeDispose, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { vLoading } from '../index'

const active = ref(true)
const fullscreen = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
function showFullscreen(): void {
  fullscreen.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    fullscreen.value = false
  }, 1500)
}
onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <FitConfigProvider>
    <div class="loading-example">
      <div class="loading-example__row">
        <FitButton data-testid="ld-dir-toggle" @click="active = !active">切换容器加载</FitButton>
        <span data-testid="ld-dir-state">{{ active ? '加载中' : '空闲' }}</span>
        <div v-loading="active" class="loading-example__box" data-testid="ld-dir-box">
          容器业务内容
        </div>
      </div>
      <div class="loading-example__row">
        <FitButton
          color="primary"
          variant="solid"
          data-testid="ld-dir-fullscreen"
          @click="showFullscreen"
        >
          全屏指令加载 1.5s
        </FitButton>
        <span data-testid="ld-dir-fullscreen-state">{{ fullscreen ? '加载中' : '空闲' }}</span>
        <div v-loading.fullscreen="fullscreen" data-testid="ld-dir-fullscreen-host">全屏宿主</div>
      </div>
      <div class="loading-example__row">
        <div v-loading class="loading-example__box" data-testid="ld-dir-static">
          静态加载宿主（无 value 恒激活）
        </div>
      </div>
    </div>
  </FitConfigProvider>
</template>
