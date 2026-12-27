<script setup lang="ts" vapor>
import { computed, nextTick, onMounted, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { FitAiBubble } from '../bubble'
import { useFitAiLocale } from '../locale'
import type { FitAiBubbleListProps } from './types'

const { items, label = undefined, followThreshold = 24 } = defineProps<FitAiBubbleListProps>()
const { messages } = useFitAiLocale()
const resolvedLabel = computed(() => label ?? messages.value.bubbleList.label)
const emit = defineEmits<{
  'follow-change': [following: boolean]
}>()

const scrollerRef = useTemplateRef<HTMLDivElement>('scroller')
// 自动跟随：初始 true；用户上滚超出阈值暂停，回底（≤ 阈值）恢复
const following = ref(true)
// 暂停期间出现新内容：显示「新消息」提示按钮
const hasNew = ref(false)

function setFollowing(value: boolean) {
  if (following.value === value) return
  following.value = value
  if (value) hasNew.value = false
  emit('follow-change', value)
}

/** 滚到底并恢复跟随（「新消息」按钮与对外 expose 共用）。 */
function scrollToBottom() {
  const el = scrollerRef.value
  if (!el) return
  el.scrollTop = el.scrollHeight
  setFollowing(true)
  hasNew.value = false
}

function handleScroll() {
  const el = scrollerRef.value
  if (!el) return
  const distance = el.scrollHeight - el.scrollTop - el.clientHeight
  setFollowing(distance <= followThreshold)
}

// 只追踪列表长度与末条消息的 id/content/status：避免深 watch 全量 O(n) 遍历，
// 流式增量（末条 content 变化）与新消息均触发；flush post 保证 DOM 已更新。
watch(
  () => {
    const last = items[items.length - 1]
    return [items.length, last?.id, last?.content, last?.status]
  },
  () => {
    const el = scrollerRef.value
    if (!el) return
    if (following.value) {
      el.scrollTop = el.scrollHeight
    } else {
      hasNew.value = true
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  const el = scrollerRef.value
  if (!el) return
  el.addEventListener('scroll', handleScroll, { passive: true })
  onScopeDispose(() => el.removeEventListener('scroll', handleScroll))
  // 初始落底延后一拍：等待布局稳定（jsdom 等无布局环境亦可在挂载后注入几何）
  nextTick(() => {
    if (following.value) el.scrollTop = el.scrollHeight
  })
})

defineExpose({
  /** 滚动到底部并恢复自动跟随。 */
  scrollToBottom,
})
</script>

<template>
  <div class="fit-ai-bubble-list">
    <div
      ref="scroller"
      class="fit-ai-bubble-list__scroll"
      role="log"
      aria-live="polite"
      :aria-label="resolvedLabel"
      tabindex="0"
    >
      <ul class="fit-ai-bubble-list__list">
        <li v-for="item in items" :key="item.id" class="fit-ai-bubble-list__item">
          <FitAiBubble :message="item" />
        </li>
      </ul>
    </div>
    <button
      v-if="!following && hasNew"
      type="button"
      class="fit-ai-bubble-list__new"
      @click="scrollToBottom"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 5v14m0 0 6-6m-6 6-6-6"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {{ messages.bubbleList.newMessages }}
    </button>
  </div>
</template>
