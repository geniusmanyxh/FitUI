import { onMounted, onUnmounted, ref } from 'vue'

/** 响应式视口宽度：监听 resize 并在组件卸载时移除监听。 */
export function useViewportWidth() {
  const width = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)

  function onResize(): void {
    width.value = window.innerWidth
  }

  onMounted(() => {
    width.value = window.innerWidth
    window.addEventListener('resize', onResize)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', onResize)
  })

  return width
}
