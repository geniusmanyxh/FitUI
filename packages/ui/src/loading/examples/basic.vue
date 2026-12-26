<script setup lang="ts" vapor>
import { onScopeDispose, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitLoading } from '../index'

const coverLoading = ref(true)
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
        <FitLoading type="spin" text="spin" data-testid="ld-basic-spin" />
        <FitLoading type="pulse" text="pulse" data-testid="ld-basic-pulse" />
        <FitLoading type="dots" text="dots" data-testid="ld-basic-dots" />
        <FitLoading size="sm" data-testid="ld-basic-sm" />
        <FitLoading size="lg" data-testid="ld-basic-lg" />
      </div>
      <div class="loading-example__row">
        <FitButton data-testid="ld-cover-toggle" @click="coverLoading = !coverLoading">
          切换覆盖层
        </FitButton>
        <span data-testid="ld-cover-state">{{ coverLoading ? '加载中' : '空闲' }}</span>
        <FitLoading :loading="coverLoading" text="加载中…" data-testid="ld-cover">
          <div class="loading-example__box">覆盖容器业务内容</div>
        </FitLoading>
      </div>
      <div class="loading-example__row">
        <FitButton
          color="primary"
          variant="solid"
          data-testid="ld-fullscreen-open"
          @click="showFullscreen"
        >
          全屏加载 1.5s
        </FitButton>
        <span data-testid="ld-fullscreen-state">{{ fullscreen ? '加载中' : '空闲' }}</span>
        <FitLoading :loading="fullscreen" fullscreen lock text="全屏加载中…" />
      </div>
    </div>
  </FitConfigProvider>
</template>

<style>
.loading-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
.loading-example__row {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
}
.loading-example__box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 240px;
  height: 96px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
}
</style>
