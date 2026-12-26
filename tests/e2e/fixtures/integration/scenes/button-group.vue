<script setup lang="ts" vapor>
// 场景 1（跨组件组合）：ConfigProvider 尺寸继承 × ButtonGroup 禁用传导 × Button 加载拦截。
import { ref } from 'vue'
import { FitButton, FitButtonGroup } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'

const clicks = ref(0)
const groupDisabled = ref(false)
const loading = ref(false)

function submit() {
  loading.value = true
  setTimeout(() => {
    loading.value = false
    clicks.value += 1
  }, 300)
}
</script>

<template>
  <FitConfigProvider size="lg" data-testid="ig-btn-provider">
    <div class="ig-btn">
      <FitButtonGroup :disabled="groupDisabled" data-testid="ig-btn-group">
        <FitButton color="primary" variant="solid" data-testid="ig-btn-a" @click="clicks += 1">
          动作 A
        </FitButton>
        <FitButton
          color="success"
          variant="soft"
          :loading="loading"
          data-testid="ig-btn-b"
          @click="submit"
        >
          提交
        </FitButton>
        <FitButton :disabled="false" data-testid="ig-btn-c" @click="clicks += 1">
          显式启用
        </FitButton>
      </FitButtonGroup>
      <FitButton data-testid="ig-btn-toggle-group" @click="groupDisabled = !groupDisabled">
        切换分组禁用
      </FitButton>
      <span data-testid="ig-btn-count">点击：{{ clicks }}</span>
      <span data-testid="ig-btn-loading-state">{{ loading ? '加载中' : '空闲' }}</span>
    </div>
  </FitConfigProvider>
</template>

<style>
.ig-btn {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
