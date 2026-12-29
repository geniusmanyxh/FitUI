<script setup lang="ts" vapor>
import {
  computed,
  nextTick,
  onScopeDispose,
  ref,
  useAttrs,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import { useConfig } from '@fit-internal/composables'
import FitButton from '../button/button.vue'
import { useLocale } from '../locale'
import { nextZIndex, useScrollLock } from '../overlay/index'
import { nextOverlayId, useEscapeStack, useFocusTrap } from './use-overlay'
import type { FitDialogCloseReason, FitDialogProps } from './types'

const {
  title = undefined,
  width = undefined,
  center = false,
  top = '15vh',
  fullscreen = false,
  closable = true,
  closeOnClickOverlay = true,
  closeOnPressEscape = true,
  showHeader = true,
  showFooter = true,
  cancelText = undefined,
  confirmText = undefined,
  beforeClose = undefined,
  destroyOnClose = false,
  lockScroll = true,
  draggable = false,
  teleport = true,
} = defineProps<FitDialogProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  open: []
  close: [reason: FitDialogCloseReason]
  confirm: []
  cancel: []
}>()
const slots = useSlots()
const attrs = useAttrs()
const config = useConfig()
const { messages } = useLocale()
const resolvedCancelText = computed(() => cancelText ?? messages.value.dialog.cancel)
const resolvedConfirmText = computed(() => confirmText ?? messages.value.dialog.confirm)

const titleId = nextOverlayId('fit-dialog-title')
const labelledBy = computed(() => (title || slots.title ? titleId : undefined))

// 每次打开经 nextZIndex 分配层级；Teleport 模式根节点绑定 teleportProps 继承主题
const zIndex = ref<number>()
const rootAttrs = computed(() => {
  const themed = teleport ? config.teleportProps.value : undefined
  return {
    ...attrs,
    ...themed,
    style: { ...themed?.style, ...(zIndex.value !== undefined ? { zIndex: zIndex.value } : {}) },
  }
})
const rootClass = computed(() => [
  'fit-dialog',
  {
    'is-inline': !teleport,
    'is-center': center,
    'is-fullscreen': fullscreen,
    'is-draggable': draggable,
  },
])

const dragX = ref(0)
const dragY = ref(0)
const panelStyle = computed(() => {
  const style: Record<string, string> = {}
  if (width !== undefined) style.width = typeof width === 'number' ? `${width}px` : width
  if (!fullscreen && !center) style.marginTop = top
  if (draggable && (dragX.value !== 0 || dragY.value !== 0)) {
    style.transform = `translate(${dragX.value}px, ${dragY.value}px)`
  }
  return style
})

// beforeClose 异步期间防重复触发；reject 视为取消关闭（与 FitSwitch beforeChange 惯例一致）
let closing = false
async function requestClose(reason: FitDialogCloseReason): Promise<void> {
  if (closing) return
  if (beforeClose) {
    closing = true
    try {
      const allowed = await beforeClose()
      if (allowed === false) return
    } catch {
      // reject 视为取消关闭，不中断后续开关
      return
    } finally {
      closing = false
    }
  }
  open.value = false
  emit('close', reason)
}

function onMaskClick(): void {
  if (closeOnClickOverlay) void requestClose('overlay')
}
function onConfirm(): void {
  emit('confirm')
  void requestClose('confirm')
}
function onCancel(): void {
  emit('cancel')
  void requestClose('cancel')
}

const panelRef = useTemplateRef<HTMLElement>('panel')
const scrollLock = useScrollLock()
const escape = useEscapeStack(() => {
  if (closeOnPressEscape) void requestClose('escape')
})
const trap = useFocusTrap(() => panelRef.value)

watch(
  open,
  async (isOpen) => {
    if (isOpen) {
      zIndex.value = nextZIndex()
      if (lockScroll) scrollLock.lock()
      escape.push()
      dragX.value = 0
      dragY.value = 0
      emit('open')
      await nextTick()
      // 内联展示形态不做模态焦点切换（画廊/演示），Teleport 模态才圈定焦点
      if (open.value && teleport) trap.activate()
    } else {
      scrollLock.unlock()
      escape.pop()
      trap.release()
    }
  },
  { immediate: true },
)

let dragStart: { x: number; y: number } | null = null
function onDragMove(event: MouseEvent): void {
  if (!dragStart) return
  dragX.value = event.clientX - dragStart.x
  dragY.value = event.clientY - dragStart.y
}
function onDragEnd(): void {
  dragStart = null
  document.removeEventListener('mousemove', onDragMove)
  document.removeEventListener('mouseup', onDragEnd)
}
function onHeaderMousedown(event: MouseEvent): void {
  if (!draggable || fullscreen) return
  dragStart = { x: event.clientX - dragX.value, y: event.clientY - dragY.value }
  document.addEventListener('mousemove', onDragMove)
  document.addEventListener('mouseup', onDragEnd)
  event.preventDefault()
}
onScopeDispose(onDragEnd)
</script>

<template>
  <Teleport to="body" :disabled="!teleport">
    <div v-show="open" :class="rootClass" v-bind="rootAttrs">
      <div class="fit-dialog__mask" @click="onMaskClick" />
      <div
        ref="panel"
        class="fit-dialog__panel"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="labelledBy"
        tabindex="-1"
        @keydown="trap.onKeydown"
      >
        <div v-if="showHeader" class="fit-dialog__header" @mousedown="onHeaderMousedown">
          <slot name="header">
            <h2 :id="titleId" class="fit-dialog__title">
              <slot name="title">{{ title }}</slot>
            </h2>
          </slot>
          <button
            v-if="closable"
            type="button"
            class="fit-dialog__close"
            :aria-label="messages.dialog.close"
            @click="requestClose('close-button')"
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
        <div v-if="!destroyOnClose || open" class="fit-dialog__body">
          <slot />
        </div>
        <div v-if="showFooter" class="fit-dialog__footer">
          <slot name="footer">
            <FitButton class="fit-dialog__cancel" @click="onCancel">{{
              resolvedCancelText
            }}</FitButton>
            <FitButton
              class="fit-dialog__confirm"
              color="primary"
              variant="solid"
              @click="onConfirm"
            >
              {{ resolvedConfirmText }}
            </FitButton>
          </slot>
        </div>
      </div>
    </div>
  </Teleport>
</template>
