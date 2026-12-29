<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitTag } from '../../tag'
import { FitSpace } from '../index'

const showMiddle = ref(true)
</script>

<template>
  <FitConfigProvider>
    <div class="space-states" data-testid="space-states">
      <section class="space-states__section">
        <h3 class="space-states__title">嵌套布局</h3>
        <FitSpace direction="vertical" size="md" data-testid="space-states-nested">
          <FitSpace size="sm" data-testid="space-states-nested-row-1">
            <FitTag color="primary" variant="soft">工具栏一</FitTag>
            <FitTag color="neutral" variant="outline">按钮</FitTag>
            <FitTag color="neutral" variant="outline">按钮</FitTag>
          </FitSpace>
          <FitSpace size="sm" data-testid="space-states-nested-row-2">
            <FitTag color="success" variant="soft">状态</FitTag>
            <FitTag color="neutral" variant="outline">详情</FitTag>
          </FitSpace>
          <FitSpace size="sm" data-testid="space-states-nested-row-3">
            <FitTag color="warning" variant="soft">提示</FitTag>
            <FitTag color="neutral" variant="outline">操作</FitTag>
          </FitSpace>
        </FitSpace>
      </section>

      <section class="space-states__section">
        <h3 class="space-states__title">响应式换行</h3>
        <div class="space-states__responsive">
          <FitSpace wrap size="sm" data-testid="space-states-responsive">
            <FitTag color="primary" variant="soft">标签一</FitTag>
            <FitTag color="primary" variant="soft">标签二</FitTag>
            <FitTag color="primary" variant="soft">标签三</FitTag>
            <FitTag color="primary" variant="soft">标签四</FitTag>
            <FitTag color="primary" variant="soft">标签五</FitTag>
            <FitTag color="primary" variant="soft">标签六</FitTag>
          </FitSpace>
        </div>
      </section>

      <section class="space-states__section">
        <h3 class="space-states__title">条件渲染与分隔符</h3>
        <div class="space-states__row">
          <FitSpace split="|" size="sm" data-testid="space-states-conditional">
            <FitTag color="primary" variant="soft">甲</FitTag>
            <FitTag v-if="showMiddle" color="primary" variant="soft">乙</FitTag>
            <FitTag color="primary" variant="soft">丙</FitTag>
          </FitSpace>
          <button
            type="button"
            class="space-states__button"
            data-testid="space-states-toggle"
            @click="showMiddle = !showMiddle"
          >
            {{ showMiddle ? '隐藏中间项' : '显示中间项' }}
          </button>
          <span class="space-states__state" data-testid="space-states-conditional-state">
            {{ showMiddle ? '显示中间项' : '隐藏中间项' }}
          </span>
        </div>
      </section>

      <section class="space-states__section">
        <h3 class="space-states__title">边界场景</h3>
        <div class="space-states__edge">
          <div class="space-states__edge-item">
            <span class="space-states__caption">空插槽</span>
            <FitSpace split="/" data-testid="space-states-empty" />
          </div>
          <div class="space-states__edge-item">
            <span class="space-states__caption">单子项</span>
            <FitSpace split="/" size="sm" data-testid="space-states-single">
              <FitTag color="primary" variant="soft">唯一项</FitTag>
            </FitSpace>
          </div>
          <div class="space-states__edge-item">
            <span class="space-states__caption">文本节点</span>
            <FitSpace split="·" size="sm" data-testid="space-states-text">
              文本一<span class="space-states__badge">徽标</span>文本二
            </FitSpace>
          </div>
          <div class="space-states__edge-item">
            <span class="space-states__caption">自定义分隔符插槽</span>
            <FitSpace size="sm" data-testid="space-states-split-slot">
              <template #split>
                <span class="space-states__custom-split">/</span>
              </template>
              <FitTag color="primary" variant="soft">甲</FitTag>
              <FitTag color="primary" variant="soft">乙</FitTag>
              <FitTag color="primary" variant="soft">丙</FitTag>
            </FitSpace>
          </div>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.space-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.space-states__section {
  display: grid;
  gap: var(--fit-space-8);
}
.space-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.space-states__responsive {
  width: 100%;
  max-width: 320px;
}
.space-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.space-states__button {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: inherit;
  font-size: var(--fit-text-aux-size);
  cursor: pointer;
}
.space-states__button:hover {
  background: var(--fit-state-hover-bg);
}
.space-states__button:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.space-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.space-states__edge {
  display: grid;
  gap: var(--fit-space-12);
}
.space-states__edge-item {
  display: grid;
  gap: var(--fit-space-4);
}
.space-states__caption {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.space-states__badge {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--fit-space-8);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.space-states__custom-split {
  color: var(--fit-color-primary);
  font-weight: var(--fit-font-weight-semibold);
}
</style>
