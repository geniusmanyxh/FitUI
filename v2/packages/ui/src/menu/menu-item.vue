<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onUnmounted, useSlots, useTemplateRef } from 'vue'
import { FitIcon } from '../icon'
import { MENU_CONTEXT_KEY, SUB_MENU_CONTEXT_KEY, type FitMenuEntry } from './context'
import type { FitMenuItemProps } from './types'

const { index, label, icon, disabled = false } = defineProps<FitMenuItemProps>()
const slots = useSlots()

const menu = hasInjectionContext() ? inject(MENU_CONTEXT_KEY, null) : null
const parent = hasInjectionContext() ? inject(SUB_MENU_CONTEXT_KEY, null) : null

const buttonRef = useTemplateRef<HTMLButtonElement>('button')
const isActive = computed(() => menu?.activeIndex.value === index)
const collapsed = computed(() => menu?.collapse.value ?? false)
const visible = computed(() => parent?.visible.value ?? true)

// 注册进 FitMenu（provide/inject，禁 VNode 插槽解析）；卸载即注销
const entry: FitMenuEntry = {
  index,
  type: 'item',
  disabled: computed(() => disabled),
  parent: parent?.index ?? null,
  visible,
  el: () => buttonRef.value,
}
if (menu) {
  menu.register(entry)
  onUnmounted(() => menu.unregister(entry))
}
</script>

<template>
  <li class="fit-menu__li">
    <button
      ref="button"
      type="button"
      class="fit-menu__item"
      :class="{ 'is-active': isActive, 'is-disabled': disabled }"
      :disabled="disabled"
      :aria-current="isActive ? 'page' : undefined"
      :title="collapsed ? label : undefined"
      :style="parent ? `--_fit-menu-level: ${parent.level + 1}` : undefined"
      @click="menu?.select(index)"
    >
      <span v-if="icon || slots.icon" class="fit-menu__icon">
        <slot name="icon"><FitIcon v-if="icon" :icon="icon" :size="16" /></slot>
      </span>
      <span class="fit-menu__label"><slot>{{ label }}</slot></span>
    </button>
  </li>
</template>
