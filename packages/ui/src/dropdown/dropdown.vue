<script setup lang="ts" vapor>
import { nextTick, onScopeDispose, provide, ref, useTemplateRef, watch } from 'vue'
import { nextOverlayId, useEscapeStack } from '../dialog/use-overlay'
import { useOutsideClose } from '../popover/use-outside-close'
import { useFloating } from '../tooltip/use-floating'
import { DROPDOWN_CONTEXT_KEY } from './context'
import type { FitDropdownItemEntry } from './context'
import type { FitDropdownCloseReason, FitDropdownProps } from './types'

const {
  placement = 'bottom-start',
  trigger = 'click',
  disabled = false,
  hideOnClick = true,
  offset = 4,
  teleport = true,
} = defineProps<FitDropdownProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  open: []
  close: [reason: FitDropdownCloseReason]
  command: [value: string | number]
}>()

const menuId = nextOverlayId('fit-dropdown-menu')
const wrapperRef = useTemplateRef<HTMLElement>('wrapper')
const menuEl = ref<HTMLElement | null>(null)

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => wrapperRef.value,
  getFloating: () => menuEl.value,
  placement: () => placement,
  offset: () => offset,
  teleport: () => teleport,
})

// 菜单项显式注册（setup 顺序即视觉顺序），键盘导航只在注册表内循环，禁 DOM 推断
const items: FitDropdownItemEntry[] = []
function registerItem(entry: FitDropdownItemEntry): void {
  items.push(entry)
}
function unregisterItem(entry: FitDropdownItemEntry): void {
  const index = items.indexOf(entry)
  if (index >= 0) items.splice(index, 1)
}

function enabledItems(): FitDropdownItemEntry[] {
  return items.filter((entry) => !entry.isDisabled())
}
function focusEdge(edge: 'first' | 'last'): void {
  const enabled = enabledItems()
  const entry = edge === 'first' ? enabled[0] : enabled[enabled.length - 1]
  entry?.getEl()?.focus()
}
function moveFocus(delta: number): void {
  const enabled = enabledItems()
  if (enabled.length === 0) return
  const current = enabled.findIndex((entry) => entry.getEl() === document.activeElement)
  const next =
    current < 0
      ? delta > 0
        ? 0
        : enabled.length - 1
      : (current + delta + enabled.length) % enabled.length
  enabled[next]!.getEl()?.focus()
}

// hover 触发固定 200ms 关闭延时（指针移入菜单可取消），不提供 delay 配置
const HOVER_HIDE_DELAY = 200
let hideTimer: ReturnType<typeof setTimeout> | undefined
function clearTimers(): void {
  clearTimeout(hideTimer)
  hideTimer = undefined
}

function setOpen(value: boolean, reason?: FitDropdownCloseReason): void {
  if (open.value === value) return
  open.value = value
  if (!value && reason) emit('close', reason)
}

async function openMenu(edge: 'first' | 'last'): Promise<void> {
  setOpen(true)
  await nextTick()
  if (!open.value) return
  focusEdge(edge)
}

function scheduleHide(): void {
  clearTimers()
  if (!open.value) return
  hideTimer = setTimeout(() => setOpen(false, 'trigger'), HOVER_HIDE_DELAY)
}

function onTriggerClick(): void {
  if (trigger !== 'click' || disabled) return
  if (open.value) setOpen(false, 'trigger')
  else setOpen(true)
}
function onTriggerKeydown(event: KeyboardEvent): void {
  if (disabled) return
  // preventDefault 抑制内层按钮 Enter/Space 的原生 click，避免开后又触发切换
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault()
    void openMenu('first')
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void openMenu('last')
  }
}
function onTriggerMouseenter(): void {
  if (trigger !== 'hover' || disabled) return
  clearTimers()
  setOpen(true)
}
function onTriggerMouseleave(): void {
  if (trigger === 'hover') scheduleHide()
}
function onMenuMouseenter(): void {
  if (trigger === 'hover') clearTimers()
}
function onMenuMouseleave(): void {
  if (trigger === 'hover') scheduleHide()
}

// Tab 移出菜单时按浏览器默认顺序走焦点，不做还原（skipRestore）
let skipRestore = false
function onMenuKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      moveFocus(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      moveFocus(-1)
      break
    case 'Home':
      event.preventDefault()
      focusEdge('first')
      break
    case 'End':
      event.preventDefault()
      focusEdge('last')
      break
    case 'Tab':
      skipRestore = true
      setOpen(false, 'tab')
      break
  }
}

function command(value?: string | number): void {
  if (value !== undefined) emit('command', value)
  if (hideOnClick) setOpen(false, 'item')
}

// 关闭后焦点还原：仅当焦点仍在菜单内（或已回落 body）时还原到打开前的元素，
// 避免 hover/外部点击关闭时把焦点从用户当前位置抢走。
let restoreTarget: HTMLElement | null = null
function rememberFocus(): void {
  restoreTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
}
function tryRestoreFocus(): void {
  const active = document.activeElement
  const menu = menuEl.value
  if (
    !skipRestore &&
    restoreTarget &&
    (active === document.body || (menu && active instanceof Node && menu.contains(active)))
  ) {
    restoreTarget.focus()
  }
  restoreTarget = null
  skipRestore = false
}

// 非模态：不锁滚动、不圈焦点；ESC 与外部点击均经共享顶层栈仅最顶层响应。
// flush: 'sync' 保证触发器点击打开时立即入栈，同一次 click 冒泡到 document 前完成接线。
const escape = useEscapeStack(() => {
  if (!open.value) return
  clearTimers()
  setOpen(false, 'escape')
})
const outside = useOutsideClose({
  contains: (target) =>
    Boolean(wrapperRef.value?.contains(target)) || Boolean(menuEl.value?.contains(target)),
  onOutside: () => {
    clearTimers()
    setOpen(false, 'outside')
  },
})

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      clearTimers()
      rememberFocus()
      escape.push()
      outside.push()
      emit('open')
    } else {
      escape.pop()
      outside.pop()
      tryRestoreFocus()
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => disabled,
  (value) => {
    if (value) {
      clearTimers()
      setOpen(false)
    }
  },
)

onScopeDispose(clearTimers)

provide(DROPDOWN_CONTEXT_KEY, {
  open,
  menuId,
  menuEl,
  floatingStyle,
  actualPlacement,
  isTeleport: () => teleport,
  registerItem,
  unregisterItem,
  onMenuKeydown,
  onMenuMouseenter,
  onMenuMouseleave,
  close: (reason) => setOpen(false, reason),
  command,
})
</script>

<template>
  <span ref="wrapper" class="fit-dropdown">
    <span
      class="fit-dropdown__trigger"
      role="button"
      :tabindex="disabled ? -1 : 0"
      :aria-disabled="disabled || undefined"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
      @mouseenter="onTriggerMouseenter"
      @mouseleave="onTriggerMouseleave"
    >
      <slot name="trigger" />
    </span>
    <Teleport to="body" :disabled="!teleport">
      <slot name="menu" />
    </Teleport>
  </span>
</template>
