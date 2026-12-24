<script setup lang="ts" vapor>
import { computed, onScopeDispose, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { nextZIndex } from '../overlay'
import FitMessage from './message.vue'
import { closeMessage, messageQueue } from './queue'

// Teleport 脱离 Provider DOM 子树：主题/品牌色须显式绑定，z-index 由 overlay 统一分配
const { teleportProps } = useConfig()
const zIndex = nextZIndex()
const hostStyle = computed(() => ({ ...teleportProps.value.style, zIndex }))

// 计时器归宿主（ADR-005 第 3 节）：队列只存纯数据，卸载时全量清理
const timers = new Map<number, { timer: ReturnType<typeof setTimeout>; count: number }>()

function clearTimer(id: number) {
  const entry = timers.get(id)
  if (!entry) return
  clearTimeout(entry.timer)
  timers.delete(id)
}

watch(
  messageQueue,
  (items) => {
    const alive = new Set(items.map((item) => item.id))
    // Map 迭代器允许删除当前键，直接遍历 keys 清理消失项
    for (const id of timers.keys()) {
      if (!alive.has(id)) clearTimer(id)
    }
    for (const item of items) {
      if (item.duration <= 0) {
        clearTimer(item.id)
        continue
      }
      // grouping 合并（count 变化）重启计时器，给合并消息完整的阅读时长
      const entry = timers.get(item.id)
      if (entry && entry.count === item.count) continue
      clearTimer(item.id)
      timers.set(item.id, {
        timer: setTimeout(() => closeMessage(item.id), item.duration),
        count: item.count,
      })
    }
  },
  { deep: true, flush: 'sync', immediate: true },
)

onScopeDispose(() => {
  for (const id of timers.keys()) clearTimer(id)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="fit-message-host"
      :data-fit-theme="teleportProps['data-fit-theme']"
      :style="hostStyle"
    >
      <FitMessage
        v-for="item in messageQueue"
        :key="item.id"
        :type="item.type"
        :content="item.content"
        :show-close="item.showClose"
        :count="item.count"
        @close="closeMessage(item.id)"
      />
    </div>
  </Teleport>
</template>
