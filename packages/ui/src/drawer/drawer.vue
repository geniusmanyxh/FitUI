<script setup lang="ts" vapor>
import { computed, nextTick, ref, useAttrs, useSlots, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import FitButton from '../button/button.vue'
import { useLocale } from '../locale'
import { nextZIndex, useScrollLock } from '../overlay/index'
import { nextOverlayId, useEscapeStack, useFocusTrap } from '../dialog/use-overlay'
import type { FitDrawerCloseReason, FitDrawerProps } from './types'

const {
  position = 'right',
  size = 'md',
  title = undefined,
  closable = true,
  mask = true,
  maskClosable = true,
  closeOnPressEscape = true,
  showFooter = false,
  beforeClose = undefined,
  destroyOnClose = false,
  lockScroll = true,
  teleport = true,
} = defineProps<FitDrawerProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  open: []
  close: [reason: FitDrawerCloseReason]
}>()
const slots = useSlots()
const attrs = useAttrs()
const config = useConfig()
const { messages } = useLocale()

const titleId = nextOverlayId('fit-drawer-title')
const labelledBy = computed(() => (title && !slots.header ? titleId : undefined))
const hasHeader = computed(() => Boolean(title) || closable || Boolean(slots.header))
const hasFooter = computed(() => showFooter || Boolean(slots.footer))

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
  'fit-drawer',
  `is-${position}`,
  { 'is-inline': !teleport, 'is-maskless': !mask },
])

const SIZE_PX = { sm: 300, md: 500, lg: 700 } as const
const panelStyle = computed(() => {
  const px = typeof size === 'number' ? size : SIZE_PX[size]
  return position === 'left' || position === 'right' ? { width: `${px}px` } : { height: `${px}px` }
})

// beforeClose 异步期间防重复触发；reject 视为取消关闭（与 FitSwitch beforeChange 惯例一致）
let closing = false
async function requestClose(reason: FitDrawerCloseReason): Promise<void> {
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
  if (maskClosable) void requestClose('overlay')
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
</script>

<template>
  <Teleport to="body" :disabled="!teleport">
    <div v-show="open" :class="rootClass" v-bind="rootAttrs">
      <div v-if="mask" class="fit-drawer__mask" @click="onMaskClick" />
      <div
        ref="panel"
        class="fit-drawer__panel"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="labelledBy"
        tabindex="-1"
        @keydown="trap.onKeydown"
      >
        <div v-if="hasHeader" class="fit-drawer__header">
          <slot name="header">
            <h2 :id="titleId" class="fit-drawer__title">{{ title }}</h2>
          </slot>
          <button
            v-if="closable"
            type="button"
            class="fit-drawer__close"
            :aria-label="messages.drawer.close"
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
        <div v-if="!destroyOnClose || open" class="fit-drawer__body">
          <slot />
        </div>
        <div v-if="hasFooter" class="fit-drawer__footer">
          <slot name="footer">
            <FitButton class="fit-drawer__footer-close" @click="requestClose('close-button')">
              {{ messages.drawer.close }}
            </FitButton>
          </slot>
        </div>
      </div>
    </div>
  </Teleport>
</template>
