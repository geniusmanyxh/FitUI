<script setup lang="ts" vapor>
// 场景 11（跨组件组合）：ConfigProvider 暗色子树 —— 外层暗色 Provider 子树内嵌套亮色 Provider，
// MessageHost/Dialog 经 teleportProps 继承各自所在 Provider 的主题与品牌色；
// 外层主题切换时嵌套亮色局部覆盖保持不变。
import { ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'
import { FitDialog } from '../../../../../packages/ui/src/dialog/index'
import { FitMessageHost, useMessage } from '../../../../../packages/ui/src/message/index'

const outerTheme = ref<'dark' | 'light'>('dark')
const dialogOpen = ref(false)
const { message } = useMessage()
</script>

<template>
  <FitConfigProvider :theme="outerTheme" primary-color="#e63946" data-testid="ig-th-outer">
    <div class="ig-th">
      <FitButton color="primary" variant="solid" data-testid="ig-th-dark-btn"
        >外层主色按钮</FitButton
      >
      <FitButton data-testid="ig-th-msg" @click="message({ content: '暗色子树消息', duration: 0 })">
        弹消息
      </FitButton>
      <FitButton
        data-testid="ig-th-toggle"
        @click="outerTheme = outerTheme === 'dark' ? 'light' : 'dark'"
      >
        切换外层主题
      </FitButton>

      <FitConfigProvider theme="light" primary-color="#2a9d8f" data-testid="ig-th-inner">
        <div class="ig-th__inner">
          <FitButton color="primary" variant="solid" data-testid="ig-th-light-btn"
            >嵌套亮色按钮</FitButton
          >
          <FitButton data-testid="ig-th-dialog-open" @click="dialogOpen = true"
            >打开亮色对话框</FitButton
          >
          <FitDialog
            v-model:open="dialogOpen"
            title="亮色对话框"
            width="360px"
            data-testid="ig-th-dialog"
          >
            <p>继承嵌套亮色 Provider 的主题与品牌色。</p>
          </FitDialog>
        </div>
      </FitConfigProvider>

      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.ig-th {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
.ig-th__inner {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  align-items: center;
  padding: var(--fit-space-12);
}
</style>
