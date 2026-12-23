<script setup lang="ts" vapor>
import { FitConfigProvider } from '../index'
</script>

<template>
  <FitConfigProvider theme="light" size="md" locale="zh-CN">
    <section class="cp-example">
      <h3 class="cp-example__title">亮色主题 · 默认品牌色</h3>
      <p class="cp-example__desc">语义变量由 data-fit-theme 驱动，组件只引用 tokens。</p>
      <button type="button" class="cp-example__btn">主要操作</button>
      <FitConfigProvider theme="dark" primary-color="#8b5cf6">
        <section class="cp-example cp-example--nested">
          <h3 class="cp-example__title">嵌套局部暗色 · 自定义品牌色</h3>
          <p class="cp-example__desc">局部覆盖只影响本子树，hover/active/on-primary 自动派生。</p>
          <button type="button" class="cp-example__btn">主要操作</button>
        </section>
      </FitConfigProvider>
    </section>
  </FitConfigProvider>
</template>

<style>
.cp-example {
  padding: var(--fit-space-16);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.cp-example--nested {
  margin-top: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.cp-example__title {
  margin: 0 0 var(--fit-space-8);
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.cp-example__desc {
  margin: 0 0 var(--fit-space-12);
  color: var(--fit-color-text-secondary);
}
.cp-example__btn {
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: none;
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  cursor: pointer;
  transition: background-color var(--fit-duration-fast) ease;
}
.cp-example__btn:hover {
  background: var(--fit-color-primary-hover);
}
.cp-example__btn:active {
  background: var(--fit-color-primary-active);
}
.cp-example__btn:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
