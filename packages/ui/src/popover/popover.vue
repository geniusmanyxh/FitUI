<script setup lang="ts" vapor>
import { computed, onScopeDispose, useSlots, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { nextOverlayId, useEscapeStack } from '../dialog/use-overlay'
import { useFloating } from '../tooltip/use-floating'
import { useOutsideClose } from './use-outside-close'
import type { FitPopoverCloseReason, FitPopoverProps } from './types'

const {
  title = '',
  content = '',
  placement = 'bottom',
  width = 180,
  trigger = 'click',
  offset = 12,
  showArrow = true,
  disabled = false,
  delay = 0,
  hideDelay = 200,
  teleport = true,
} = defineProps<FitPopoverProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  open: []
  close: [reason: FitPopoverCloseReason]
}>()
const config = useConfig()
const slots = useSlots()

const titleId = nextOverlayId('fit-popover-title')
const wrapperRef = useTemplateRef<HTMLElement>('wrapper')
const rootRef = useTemplateRef<HTMLElement>('root')

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => wrapperRef.value,
  getFloating: () => rootRef.value,
  placement: () => placement,
  offset: () => offset,
  teleport: () => teleport,
})

// Teleport 模式浮层根绑 teleportProps 继承局部主题；定位样式与主题 CSS 变量合并
const popperAttrs = computed(() => {
  const themed = teleport ? config.teleportProps.value : undefined
  return {
    ...themed,
    style: { ...themed?.style, ...floatingStyle.value },
  }
})
const panelStyle = computed(() => ({
  width: typeof width === 'number' ? `${width}px` : width,
}))
const hasTitle = computed(() => Boolean(title) || Boolean(slots.title))
const labelledBy = computed(() => (hasTitle.value ? titleId : undefined))

let showTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined
function clearTimers(): void {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  showTimer = undefined
  hideTimer = undefined
}

function setOpen(value: boolean, reason?: FitPopoverCloseReason): void {
  if (open.value === value) return
  open.value = value
  if (!value && reason) emit('close', reason)
}

function scheduleOpen(): void {
  if (disabled) return
  clearTimers()
  if (delay > 0) showTimer = setTimeout(() => setOpen(true), delay)
  else setOpen(true)
}

function scheduleHide(): void {
  clearTimers()
  if (!open.value) return
  if (hideDelay > 0) hideTimer = setTimeout(() => setOpen(false, 'trigger'), hideDelay)
  else setOpen(false, 'trigger')
}

function cancelHide(): void {
  clearTimeout(hideTimer)
  hideTimer = undefined
}

function onTriggerClick(): void {
  if (trigger !== 'click' || disabled) return
  if (open.value) setOpen(false, 'trigger')
  else setOpen(true)
}
function onTriggerMouseenter(): void {
  if (trigger === 'hover') scheduleOpen()
}
function onTriggerMouseleave(): void {
  if (trigger === 'hover') scheduleHide()
}
function onTriggerFocusin(): void {
  if (trigger === 'focus') scheduleOpen()
}
function onTriggerFocusout(): void {
  if (trigger === 'focus') scheduleHide()
}
function onRootMouseenter(): void {
  if (trigger === 'hover') cancelHide()
}
function onRootMouseleave(): void {
  if (trigger === 'hover') scheduleHide()
}

// 关闭后焦点还原：仅当焦点仍在浮层内（或已回落 body）时还原到打开前的元素，
// 避免 hover/外部点击关闭时把焦点从用户当前位置抢走。
let restoreTarget: HTMLElement | null = null
function rememberFocus(): void {
  restoreTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
}
function tryRestoreFocus(): void {
  const active = document.activeElement
  const rootEl = rootRef.value
  if (
    restoreTarget &&
    (active === document.body || (rootEl && active instanceof Node && rootEl.contains(active)))
  ) {
    restoreTarget.focus()
  }
  restoreTarget = null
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
    Boolean(wrapperRef.value?.contains(target)) || Boolean(rootRef.value?.contains(target)),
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
      // manual 仅受 v-model:open 控制：不入外部点击/ESC 栈，避免外部 toggle 打开的
      // 同一次 click 冒泡到 document 被误判为“外部”而立即关闭。
      if (trigger !== 'manual') {
        escape.push()
        outside.push()
      }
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
</script>

<template>
  <span ref="wrapper" class="fit-popover-wrapper">
    <span
      class="fit-popover__trigger"
      @click="onTriggerClick"
      @mouseenter="onTriggerMouseenter"
      @mouseleave="onTriggerMouseleave"
      @focusin="onTriggerFocusin"
      @focusout="onTriggerFocusout"
    >
      <slot />
    </span>
    <Teleport to="body" :disabled="!teleport">
      <div
        ref="root"
        v-show="open"
        class="fit-popover"
        :class="{ 'is-inline': !teleport }"
        :data-placement="actualPlacement"
        v-bind="popperAttrs"
        @mouseenter="onRootMouseenter"
        @mouseleave="onRootMouseleave"
      >
        <div v-if="showArrow" class="fit-popover__arrow" />
        <div
          class="fit-popover__content"
          role="dialog"
          :aria-labelledby="labelledBy"
          :style="panelStyle"
        >
          <h3 v-if="hasTitle" :id="titleId" class="fit-popover__title">
            <slot name="title">{{ title }}</slot>
          </h3>
          <div class="fit-popover__body">
            <slot name="content">{{ content }}</slot>
          </div>
        </div>
      </div>
    </Teleport>
  </span>
</template>
