<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitIconData } from '../../icon/types'
import { FitMenu, FitMenuItem, FitSubMenu } from '../index'

// 内联箭头图标数据（示例不依赖内部图标包）
const menuArrowIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></g>',
}

// 组件注册模式 + 折叠切换（折叠时原生 title 提示）
const collapse = ref(false)
const active = ref('home')
</script>

<template>
  <div class="menu-collapse-example">
    <button
      type="button"
      class="menu-collapse-toggle"
      data-testid="menu-collapse-toggle"
      @click="collapse = !collapse"
    >
      {{ collapse ? '展开菜单' : '折叠菜单' }}
    </button>
    <FitMenu v-model="active" :collapse="collapse" data-testid="menu-collapse">
      <FitMenuItem index="home" label="首页" :icon="menuArrowIcon" />
      <FitMenuItem index="users" label="用户管理" :icon="menuArrowIcon" />
      <FitSubMenu index="system" label="系统设置" :icon="menuArrowIcon">
        <FitMenuItem index="system-base" label="基本设置" />
        <FitMenuItem index="system-security" label="安全设置" />
      </FitSubMenu>
    </FitMenu>
    <span data-testid="menu-collapse-state">{{ active }}</span>
  </div>
</template>

<style>
.menu-collapse-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: flex-start;
}
.menu-collapse-toggle {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  cursor: pointer;
}
</style>
