<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  onUnmounted,
  provide,
  ref,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import { FitIcon } from '../icon'
import { nextZIndex } from '../overlay/index'
import {
  MENU_CONTEXT_KEY,
  SUB_MENU_CONTEXT_KEY,
  nextMenuId,
  type FitMenuEntry,
  type FitSubMenuContext,
} from './context'
import { menuArrowIcon } from './icons'
import type { FitSubMenuProps } from './types'

const { index, label, icon, disabled = false } = defineProps<FitSubMenuProps>()
const slots = useSlots()

const menu = hasInjectionContext() ? inject(MENU_CONTEXT_KEY, null) : null
const parent = hasInjectionContext() ? inject(SUB_MENU_CONTEXT_KEY, null) : null

const listId = nextMenuId()
const level = (parent?.level ?? -1) + 1
const buttonRef = useTemplateRef<HTMLButtonElement>('button')
const opened = computed(() => menu?.openedKeys.value.includes(index) ?? false)
const collapsed = computed(() => menu?.collapse.value ?? false)
const titleVisible = computed(() => parent?.visible.value ?? true)
// 子级内容可见：标题可见且展开且未折叠（折叠态子菜单整体隐藏）
const contentVisible = computed(() => titleVisible.value && opened.value && !collapsed.value)

// 注册进 FitMenu（provide/inject，禁 VNode 插槽解析）；卸载即注销
const entry: FitMenuEntry = {
  index,
  type: 'submenu',
  disabled: computed(() => disabled),
  parent: parent?.index ?? null,
  visible: titleVisible,
  el: () => buttonRef.value,
}
if (menu) {
  menu.register(entry)
  onUnmounted(() => menu.unregister(entry))
}

const subContext: FitSubMenuContext = { index, level, visible: contentVisible }
provide(SUB_MENU_CONTEXT_KEY, subContext)

function hoverMode(): boolean {
  return menu?.mode.value === 'horizontal' && menu.menuTrigger.value === 'hover'
}

function onClick() {
  if (disabled || hoverMode()) return
  menu?.toggle(index)
}

// hover 仅 horizontal 生效：mouseenter 立即展开，mouseleave 300ms 延迟收起
let timer: ReturnType<typeof setTimeout> | undefined
function onMouseenter() {
  if (!hoverMode() || disabled) return
  if (timer) clearTimeout(timer)
  menu?.open(index)
}
function onMouseleave() {
  if (!hoverMode()) return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => menu?.close(index), 300)
}

onUnmounted(() => {
  if (timer) clearTimeout(timer)
})

// horizontal 顶级下拉为页内浮层：每次展开经 overlay nextZIndex 分配层级（禁硬编码 z-index）
const dropdown = computed(() => menu?.mode.value === 'horizontal' && !parent)
const zIndex = ref<number | undefined>(undefined)
watch(
  contentVisible,
  (visible) => {
    if (visible && dropdown.value) zIndex.value = nextZIndex()
  },
  { immediate: true },
)
</script>

<template>
  <li class="fit-menu__li fit-menu__submenu" @mouseenter="onMouseenter" @mouseleave="onMouseleave">
    <button
      ref="button"
      type="button"
      class="fit-menu__item fit-menu__submenu-title"
      :class="{ 'is-opened': contentVisible, 'is-disabled': disabled }"
      :disabled="disabled"
      :aria-expanded="contentVisible"
      :aria-controls="listId"
      :title="collapsed ? label : undefined"
      :style="`--_fit-menu-level: ${level}`"
      @click="onClick"
    >
      <span v-if="icon || slots.icon" class="fit-menu__icon">
        <slot name="icon"><FitIcon v-if="icon" :icon="icon" :size="16" /></slot>
      </span>
      <span class="fit-menu__label"><slot name="title">{{ label }}</slot></span>
      <span class="fit-menu__arrow" aria-hidden="true">
        <FitIcon :icon="menuArrowIcon" :size="14" />
      </span>
    </button>
    <ul
      v-show="contentVisible"
      :id="listId"
      class="fit-menu__submenu-list"
      role="list"
      :style="zIndex !== undefined ? `z-index: ${zIndex}` : undefined"
    >
      <slot />
    </ul>
  </li>
</template>
