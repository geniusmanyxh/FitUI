<script setup lang="ts" vapor>
import FitMenuItem from './menu-item.vue'
import FitSubMenu from './sub-menu.vue'
// 递归渲染子级：显式自导入（ESM 循环引用可行，Vapor 组件为编译期常量）
import MenuItems from './menu-items.vue'
import type { FitMenuItemData } from './types'

const { items } = defineProps<{ items: FitMenuItemData[] }>()
</script>

<template>
  <template v-for="item in items" :key="item.key">
    <FitSubMenu
      v-if="item.children?.length"
      :index="item.key"
      :label="item.label"
      :icon="item.icon"
      :disabled="item.disabled"
    >
      <MenuItems :items="item.children" />
    </FitSubMenu>
    <FitMenuItem
      v-else
      :index="item.key"
      :label="item.label"
      :icon="item.icon"
      :disabled="item.disabled"
    />
  </template>
</template>
