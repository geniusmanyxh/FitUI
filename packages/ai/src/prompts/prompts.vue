<script setup lang="ts" vapor>
import { computed } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../locale'
import type { FitAiPrompt } from '../types'
import type { FitAiPromptGroup, FitAiPromptsProps } from './types'

const {
  items = [],
  groups = undefined,
  label = undefined,
  size: sizeProp = undefined,
} = defineProps<FitAiPromptsProps>()
const { messages } = useFitAiLocale()
const resolvedLabel = computed(() => label ?? messages.value.prompts.label)
const emit = defineEmits<{
  select: [item: FitAiPrompt]
}>()

const config = useConfig()

// 生效值优先级：显式 props > ConfigProvider（仅 size）> 组件默认
const size = computed(() => sizeProp ?? config.size.value)

// 模块级计数器生成稳定 id（禁实例 UID）
const rootId = `fit-ai-prompts-${++promptsSeed}`

// 扁平 items 统一为单组渲染；显式 groups 优先
const resolvedGroups = computed<FitAiPromptGroup[]>(
  () => groups ?? [{ id: 'flat', label: '', items }],
)

function groupTitleId(groupId: string): string {
  return `${rootId}-group-${groupId}`
}

function onSelect(item: FitAiPrompt) {
  // disabled 项不可触发（aria-disabled 保持 AT 可感知，C04 radio 先例）
  if (item.disabled) return
  emit('select', item)
}
</script>

<script lang="ts">
// 模块级计数器：为每个提示词列表生成唯一稳定 id
let promptsSeed = 0
</script>

<template>
  <div
    :class="['fit-ai-prompts', `fit-ai-prompts--${size}`]"
    role="group"
    :aria-label="resolvedLabel"
  >
    <section v-for="g in resolvedGroups" :key="g.id" class="fit-ai-prompts__group">
      <h3 v-if="g.label" :id="groupTitleId(g.id)" class="fit-ai-prompts__group-title">
        {{ g.label }}
      </h3>
      <ul
        class="fit-ai-prompts__list"
        :aria-labelledby="g.label ? groupTitleId(g.id) : undefined"
        :aria-label="g.label ? undefined : resolvedLabel"
      >
        <li v-for="item in g.items" :key="item.id" class="fit-ai-prompts__entry">
          <button
            type="button"
            class="fit-ai-prompts__item"
            :class="{ 'is-disabled': item.disabled }"
            :aria-disabled="item.disabled ? 'true' : undefined"
            @click="onSelect(item)"
          >
            <span class="fit-ai-prompts__item-label">{{ item.label }}</span>
            <span v-if="item.description" class="fit-ai-prompts__item-desc">{{
              item.description
            }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
