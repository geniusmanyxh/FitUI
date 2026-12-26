<script setup lang="ts" vapor>
// 场景 9（跨组件组合）：Tabs 键盘操作 —— 键盘导航跳过禁用项、焦点进出面板，
// 面板内嵌 Input/Button 可交互，切换面板（v-show）保留输入状态。
import { ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitInput } from '../../../../../packages/ui/src/input/index'
import { FitTabs } from '../../../../../packages/ui/src/tabs/index'
import type { FitTabItem } from '../../../../../packages/ui/src/tabs/types'

const active = ref('home')
const text = ref('')
const count = ref(0)
const tabs: FitTabItem[] = [
  { name: 'home', label: '首页' },
  { name: 'form', label: '表单' },
  { name: 'settings', label: '设置', disabled: true },
  { name: 'about', label: '关于' },
]
</script>

<template>
  <div class="ig-tb">
    <FitTabs v-model="active" :tabs="tabs" data-testid="ig-tb-tabs">
      <template #home>
        <p>首页面板：纯文本内容。</p>
      </template>
      <template #form>
        <div class="ig-tb__form">
          <FitInput
            v-model="text"
            placeholder="面板内输入"
            aria-label="面板内输入"
            data-testid="ig-tb-input"
          />
          <FitButton data-testid="ig-tb-count-btn" @click="count += 1">计数 +1</FitButton>
          <span data-testid="ig-tb-count">计数：{{ count }}</span>
        </div>
      </template>
      <template #about>
        <p>关于面板：纯文本内容。</p>
      </template>
    </FitTabs>
    <span data-testid="ig-tb-active">激活：{{ active }}</span>
    <span data-testid="ig-tb-text">{{ text }}</span>
  </div>
</template>

<style>
.ig-tb {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
.ig-tb__form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  align-items: center;
}
</style>
