import { computed, nextTick, onScopeDispose, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { nextZIndex } from '../overlay/index'
import { computePosition } from '../overlay/position'
import type { FitPlacement } from '../overlay/position'

// Tooltip/Popover/Dropdown 共享定位接线：开时经 nextZIndex 分配层级、nextTick 后测量定位，
// 监听 window resize/scroll（capture）重算；关闭/卸载全量清理。纯计算在 overlay/position。

export interface UseFloatingOptions {
  open: Ref<boolean>
  getAnchor: () => HTMLElement | null
  getFloating: () => HTMLElement | null
  placement: () => FitPlacement
  offset: () => number
  teleport: () => boolean
}

export interface UseFloatingResult {
  /** 浮层内联样式：Teleport 用 fixed 视口坐标；内联用 absolute（减 wrapper 原点）。 */
  floatingStyle: Ref<Record<string, string | number | undefined>>
  /** 实际生效方位（flip 后可能与请求不同），供 data-placement 标注。 */
  actualPlacement: Ref<FitPlacement>
}

export function useFloating(options: UseFloatingOptions): UseFloatingResult {
  const { open, getAnchor, getFloating, placement, offset, teleport } = options
  const zIndex = ref<number>()
  const coords = ref({ x: 0, y: 0 })
  const actualPlacement = ref<FitPlacement>(placement())

  function update(): void {
    const anchorEl = getAnchor()
    const floatingEl = getFloating()
    if (!anchorEl || !floatingEl) return
    const rect = anchorEl.getBoundingClientRect()
    const result = computePosition(
      { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      { width: floatingEl.offsetWidth, height: floatingEl.offsetHeight },
      placement(),
      { width: window.innerWidth, height: window.innerHeight },
      offset(),
      // inline 浮层处于文档流、相对锚定位，不受视口夹取（锚在折叠线下方时仍紧贴触发器）；
      // teleport(fixed) 模式保持视口适配（flip + clamp）不变。
      { clampToViewport: teleport() },
    )
    actualPlacement.value = result.placement
    coords.value = teleport()
      ? { x: result.x, y: result.y }
      : { x: result.x - rect.left, y: result.y - rect.top }
  }

  function removeListeners(): void {
    window.removeEventListener('resize', update)
    window.removeEventListener('scroll', update, true)
  }

  watch(
    open,
    async (isOpen) => {
      if (isOpen) {
        zIndex.value = nextZIndex()
        await nextTick()
        if (!open.value) return
        update()
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)
      } else {
        removeListeners()
      }
    },
    { immediate: true },
  )

  watch([placement, offset], () => {
    if (open.value) update()
  })

  onScopeDispose(removeListeners)

  const floatingStyle = computed<Record<string, string | number | undefined>>(() => ({
    position: teleport() ? 'fixed' : 'absolute',
    left: `${coords.value.x}px`,
    top: `${coords.value.y}px`,
    zIndex: zIndex.value,
  }))

  return { floatingStyle, actualPlacement }
}
