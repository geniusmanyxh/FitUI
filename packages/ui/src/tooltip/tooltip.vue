<script setup lang="ts" vapor>
import { computed, onScopeDispose, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { nextOverlayId, useEscapeStack } from '../dialog/use-overlay'
import { useFloating } from './use-floating'
import type { FitTooltipCloseReason, FitTooltipProps } from './types'

const {
  content = '',
  placement = 'top',
  trigger = 'hover',
  delay = 0,
  hideDelay = 200,
  offset = 8,
  disabled = false,
  teleport = true,
} = defineProps<FitTooltipProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  open: []
  close: [reason: FitTooltipCloseReason]
}>()
const config = useConfig()

const tipId = nextOverlayId('fit-tooltip')
const wrapperRef = useTemplateRef<HTMLElement>('wrapper')
const popperRef = useTemplateRef<HTMLElement>('popper')

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => wrapperRef.value,
  getFloating: () => popperRef.value,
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
const describedBy = computed(() => (open.value ? tipId : undefined))

let showTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined
function clearTimers(): void {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  showTimer = undefined
  hideTimer = undefined
}

function setOpen(value: boolean, reason?: FitTooltipCloseReason): void {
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

function scheduleHide(reason: FitTooltipCloseReason): void {
  clearTimers()
  if (!open.value) return
  if (hideDelay > 0) hideTimer = setTimeout(() => setOpen(false, reason), hideDelay)
  else setOpen(false, reason)
}

function cancelHide(): void {
  clearTimeout(hideTimer)
  hideTimer = undefined
}

function onMouseenter(): void {
  if (trigger === 'hover') scheduleOpen()
}
function onMouseleave(): void {
  if (trigger === 'hover') scheduleHide('leave')
}
function onFocusin(): void {
  if (trigger !== 'manual') scheduleOpen()
}
function onFocusout(): void {
  if (trigger !== 'manual') scheduleHide('blur')
}
function onPopperMouseenter(): void {
  if (trigger === 'hover') cancelHide()
}
function onPopperMouseleave(): void {
  if (trigger === 'hover') scheduleHide('leave')
}

// 非模态：不锁滚动、不圈焦点；ESC 经共享顶层栈仅最顶层响应
const escape = useEscapeStack(() => {
  if (!open.value) return
  clearTimers()
  setOpen(false, 'escape')
})

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      clearTimers()
      escape.push()
      emit('open')
    } else {
      escape.pop()
    }
  },
  { immediate: true },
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
  <span
    ref="wrapper"
    class="fit-tooltip"
    :class="{ 'is-inline': !teleport }"
    :aria-describedby="describedBy"
    @mouseenter="onMouseenter"
    @mouseleave="onMouseleave"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <slot />
    <Teleport to="body" :disabled="!teleport">
      <div
        :id="tipId"
        ref="popper"
        v-show="open"
        class="fit-tooltip__popper"
        role="tooltip"
        :data-placement="actualPlacement"
        v-bind="popperAttrs"
        @mouseenter="onPopperMouseenter"
        @mouseleave="onPopperMouseleave"
      >
        {{ content }}
      </div>
    </Teleport>
  </span>
</template>
