<script setup lang="ts" vapor>
import { computed, inject, onScopeDispose, useTemplateRef, watchEffect } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { DROPDOWN_CONTEXT_KEY } from './context'

const ctx = inject(DROPDOWN_CONTEXT_KEY, null)
if (!ctx) throw new Error('[FitDropdownMenu] 必须置于 FitDropdown 的 menu 插槽内使用')

const { open, menuId, floatingStyle, actualPlacement } = ctx
const config = useConfig()
const rootRef = useTemplateRef<HTMLElement>('root')

// 菜单根写回上下文供 Dropdown 定位测量/焦点判断；卸载时清空
watchEffect(() => {
  ctx.menuEl.value = rootRef.value
})
onScopeDispose(() => {
  ctx.menuEl.value = null
})

// Teleport 模式菜单根绑 teleportProps 继承局部主题；定位样式与主题 CSS 变量合并
const menuAttrs = computed(() => {
  const themed = ctx.isTeleport() ? config.teleportProps.value : undefined
  return {
    ...themed,
    style: { ...themed?.style, ...floatingStyle.value },
  }
})
</script>

<template>
  <div
    :id="menuId"
    ref="root"
    v-show="open"
    class="fit-dropdown__menu"
    :class="{ 'is-inline': !ctx.isTeleport() }"
    role="menu"
    :data-placement="actualPlacement"
    v-bind="menuAttrs"
    @keydown="ctx.onMenuKeydown"
    @mouseenter="ctx.onMenuMouseenter"
    @mouseleave="ctx.onMenuMouseleave"
  >
    <slot />
  </div>
</template>
