<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitMenu } from '../index'
import type { FitMenuItemData } from '../types'

const items: FitMenuItemData[] = [
  { key: 'home', label: '首页' },
  { key: 'users', label: '用户管理' },
  {
    key: 'system',
    label: '系统设置',
    children: [
      { key: 'system-base', label: '基本设置' },
      { key: 'system-security', label: '安全设置' },
    ],
  },
  { key: 'about', label: '关于', disabled: true },
]
const active = ref('home')
</script>

<template>
  <div class="menu-basic-example">
    <FitMenu
      v-model="active"
      :items="items"
      :default-openeds="['system']"
      unique-opened
      data-testid="menu-basic"
    />
    <span data-testid="menu-basic-state">{{ active }}</span>
  </div>
</template>

<style>
.menu-basic-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: flex-start;
}
</style>
