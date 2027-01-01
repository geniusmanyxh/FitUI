<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'

const props = defineProps<{
  theme: 'light' | 'dark'
}>()

const emit = defineEmits<{
  'toggle-theme': []
}>()
</script>

<template>
  <header class="aiw-header" data-testid="aiw-header">
    <div class="aiw-header__brand">
      <div class="aiw-header__logo" aria-hidden="true">AI</div>
      <div class="aiw-header__titles">
        <h1 class="aiw-header__title">AI 工作台</h1>
        <p class="aiw-header__subtitle">FitUI 2.0 参考应用 · Vue Vapor · 本地模拟流式</p>
      </div>
    </div>
    <div class="aiw-header__actions">
      <FitTag
        :label="props.theme === 'dark' ? '暗色主题' : '亮色主题'"
        color="primary"
        variant="soft"
        size="sm"
        data-testid="aiw-theme-state"
      />
      <FitButton data-testid="aiw-theme-toggle" @click="emit('toggle-theme')">
        {{ props.theme === 'dark' ? '切换为亮色' : '切换为暗色' }}
      </FitButton>
    </div>
  </header>
</template>

<style scoped>
.aiw-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
  /* 顶部安全区（刘海屏）：env 小于常规内边距时不额外撑高 */
  padding: max(var(--fit-space-12), env(safe-area-inset-top)) var(--fit-space-24)
    var(--fit-space-12);
  border-bottom: var(--fit-border-width) solid var(--fit-color-border);
  background: var(--fit-color-bg-surface);
}

.aiw-header__brand {
  display: flex;
  align-items: center;
  gap: var(--fit-space-12);
  min-width: 0;
}

.aiw-header__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  font-size: var(--fit-text-aux-size);
  font-weight: var(--fit-font-weight-semibold);
  letter-spacing: 0.02em;
}

.aiw-header__titles {
  min-width: 0;
}

.aiw-header__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.aiw-header__subtitle {
  margin: 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.aiw-header__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

@media (max-width: 767px) {
  .aiw-header {
    padding: max(var(--fit-space-8), env(safe-area-inset-top)) var(--fit-space-12)
      var(--fit-space-8);
  }

  /* 移动端压缩首屏垂直占用：隐藏品牌副标题 */
  .aiw-header__subtitle {
    display: none;
  }

  .aiw-header__logo {
    width: 28px;
    height: 28px;
  }
}
</style>
