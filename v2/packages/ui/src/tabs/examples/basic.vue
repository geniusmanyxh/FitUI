<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTabs, FitTabPane } from '../index'
import type { FitTabItem } from '../types'

const tabs: FitTabItem[] = [
  { name: 'home', label: '首页' },
  { name: 'profile', label: '个人中心' },
  { name: 'settings', label: '设置', disabled: true },
]
const active = ref<string | number>('home')
const regActive = ref<string | number>('a')
</script>

<template>
  <div class="tabs-basic-example">
    <FitTabs v-model="active" :tabs="tabs" data-testid="tabs-basic">
      <template #home>首页内容</template>
      <template #profile>个人中心内容</template>
      <template #settings>设置内容</template>
    </FitTabs>
    <span data-testid="tabs-basic-state">{{ active }}</span>

    <FitTabs v-model="regActive" data-testid="tabs-basic-reg">
      <FitTabPane label="甲" name="a">甲内容</FitTabPane>
      <FitTabPane label="乙" name="b">乙内容</FitTabPane>
      <FitTabPane label="丙" name="c" lazy>丙内容（懒渲染）</FitTabPane>
    </FitTabs>
    <span data-testid="tabs-basic-reg-state">{{ regActive }}</span>
  </div>
</template>

<style>
.tabs-basic-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}
</style>
