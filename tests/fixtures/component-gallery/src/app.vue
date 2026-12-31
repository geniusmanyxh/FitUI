<script setup lang="ts" vapor>
// Lead 专属接线层（ADR-004 第 2 节）：主题状态 / 页头 / main 外壳 / 共享布局样式。
// 各任务分片位于 sections/<task>.vue，按任务顺序 import 并渲染；子代理禁改本文件。
import { ref } from 'vue'
import { FitButton } from '@geniusmanyxh/fit-ui'
import C01Section from './sections/c01.vue'
import C02Section from './sections/c02.vue'
import C03Section from './sections/c03.vue'
import C04Section from './sections/c04.vue'
import C05Section from './sections/c05.vue'
import C06Section from './sections/c06.vue'
import C07Section from './sections/c07.vue'
import C08Section from './sections/c08.vue'
import C09Section from './sections/c09.vue'
import C10Section from './sections/c10.vue'
import C11Section from './sections/c11.vue'
import A01Section from './sections/a01.vue'
import A02Section from './sections/a02.vue'
import A03Section from './sections/a03.vue'
import A04Section from './sections/a04.vue'
import A05Section from './sections/a05.vue'
import A06Section from './sections/a06.vue'

// 初始主题读 URL ?theme=（ADR-003 第 2/4 节），供视觉基准与 e2e 驱动
const initialTheme =
  new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light'
const theme = ref<'light' | 'dark'>(initialTheme)
function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}
</script>

<template>
  <main class="fit-gallery" :data-fit-theme="theme">
    <header class="fit-gallery__header">
      <h1 class="fit-gallery__title">FitUI 组件画廊</h1>
      <FitButton
        data-testid="gallery-theme-toggle"
        color="primary"
        variant="outline"
        @click="toggleTheme"
      >
        {{ theme === 'light' ? '切换暗色' : '切换亮色' }}
      </FitButton>
    </header>

    <C01Section />
    <C02Section />
    <C03Section />
    <C04Section />
    <C05Section />
    <C06Section />
    <C07Section />
    <C08Section />
    <C09Section />
    <C10Section />
    <C11Section />
    <A01Section />
    <A02Section />
    <A03Section />
    <A04Section />
    <A05Section />
    <A06Section />
  </main>
</template>

<style>
.fit-gallery {
  box-sizing: border-box;
  min-height: 100vh;
  padding: var(--fit-space-32);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.fit-gallery__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-16);
}
.fit-gallery__title {
  margin: 0;
  font-size: var(--fit-font-size-page-title);
  line-height: var(--fit-line-height-page-title);
}
.fit-gallery__section {
  margin-top: var(--fit-space-24);
  padding: var(--fit-space-20);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.fit-gallery__section-title {
  margin: 0 0 var(--fit-space-16);
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.fit-gallery__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
}
.fit-gallery__row + .fit-gallery__row {
  margin-top: var(--fit-space-12);
}
.fit-gallery__label {
  flex: none;
  width: 64px;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
.fit-gallery__block {
  max-width: 320px;
  margin-top: var(--fit-space-12);
}
.fit-gallery__primary-text {
  display: inline-flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-primary);
}
.fit-gallery__inline {
  margin: var(--fit-space-16) 0 0;
}
</style>
