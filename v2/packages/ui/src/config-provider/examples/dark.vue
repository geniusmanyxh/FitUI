<script setup lang="ts" vapor>
import { FitConfigProvider } from '../index'
</script>

<template>
  <FitConfigProvider theme="dark" size="md" locale="zh-CN">
    <section class="cp-example-dark">
      <h3 class="cp-example-dark__title">暗色主题 · 独立语义色</h3>
      <p class="cp-example-dark__desc">暗色背景/前景/交互态独立定义，非亮色简单反转。</p>
      <button type="button" class="cp-example-dark__btn">主要操作</button>
      <FitConfigProvider theme="light">
        <section class="cp-example-dark cp-example-dark--nested">
          <h3 class="cp-example-dark__title">嵌套局部亮色</h3>
          <p class="cp-example-dark__desc">同一页面内明暗混排，子树局部覆盖。</p>
          <button type="button" class="cp-example-dark__btn">主要操作</button>
        </section>
      </FitConfigProvider>
    </section>
  </FitConfigProvider>
</template>

<style>
.cp-example-dark {
  padding: var(--fit-space-16);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.cp-example-dark--nested {
  margin-top: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.cp-example-dark__title {
  margin: 0 0 var(--fit-space-8);
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.cp-example-dark__desc {
  margin: 0 0 var(--fit-space-12);
  color: var(--fit-color-text-secondary);
}
.cp-example-dark__btn {
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: none;
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  cursor: pointer;
  transition: background-color var(--fit-duration-fast) ease;
}
.cp-example-dark__btn:hover {
  background: var(--fit-color-primary-hover);
}
.cp-example-dark__btn:active {
  background: var(--fit-color-primary-active);
}
.cp-example-dark__btn:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
