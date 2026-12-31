<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import type { ThemeMode } from '../types'

const props = defineProps<{
  theme: ThemeMode
}>()

const emit = defineEmits<{
  'toggle-theme': []
}>()
</script>

<template>
  <header class="mig-header" data-testid="mig-header">
    <div class="mig-header__brand">
      <div class="mig-header__logo" aria-hidden="true">Fit</div>
      <div class="mig-header__titles">
        <h1 class="mig-header__title">FitUI 迁移参考应用</h1>
        <p class="mig-header__subtitle">1.x → 2.0 · 用户资料与权限设置 · Vue Vapor</p>
      </div>
    </div>
    <div class="mig-header__actions">
      <FitTag
        :label="props.theme === 'dark' ? '暗色主题' : '亮色主题'"
        color="primary"
        variant="soft"
        size="sm"
        data-testid="mig-theme-state"
      />
      <FitButton data-testid="mig-theme-toggle" @click="emit('toggle-theme')">
        {{ props.theme === 'dark' ? '切换为亮色' : '切换为暗色' }}
      </FitButton>
    </div>
  </header>
</template>

<style scoped>
.mig-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
  padding: var(--fit-space-12) var(--fit-space-24);
  border-bottom: var(--fit-border-width) solid var(--fit-color-border);
  background: var(--fit-color-bg-surface);
}

.mig-header__brand {
  display: flex;
  align-items: center;
  gap: var(--fit-space-12);
  min-width: 0;
}

.mig-header__logo {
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

.mig-header__titles {
  min-width: 0;
}

.mig-header__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-header__subtitle {
  margin: 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-header__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

@media (max-width: 767px) {
  .mig-header {
    padding: var(--fit-space-12);
  }
}
</style>
