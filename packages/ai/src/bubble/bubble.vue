<script setup lang="ts" vapor>
import { computed } from 'vue'
import { FitAiMarkdown } from '../markdown'
import type { FitAiMessageStatus, FitAiRole } from '../types'
import type { FitAiBubbleProps } from './types'

const { message } = defineProps<FitAiBubbleProps>()

const ROLE_LABELS: Record<FitAiRole, string> = { user: '我', assistant: '助手', system: '系统' }
const AVATAR_LABELS: Record<FitAiRole, string> = {
  user: '用户头像',
  assistant: '助手头像',
  system: '系统头像',
}
const AVATAR_CHARS: Record<FitAiRole, string> = { user: '我', assistant: 'AI', system: '系' }
const STATUS_TEXT: Record<FitAiMessageStatus, string> = {
  pending: '等待响应…',
  streaming: '正在生成…',
  completed: '',
  cancelled: '已取消生成',
  error: '生成失败',
}

const status = computed<FitAiMessageStatus>(() => message.status ?? 'completed')
const statusText = computed(() => STATUS_TEXT[status.value])
</script>

<template>
  <article class="fit-ai-bubble" :class="[`fit-ai-bubble--${message.role}`, `is-${status}`]">
    <div class="fit-ai-bubble__avatar">
      <slot name="avatar">
        <span
          class="fit-ai-bubble__avatar-default"
          role="img"
          :aria-label="AVATAR_LABELS[message.role]"
          >{{ AVATAR_CHARS[message.role] }}</span
        >
      </slot>
    </div>
    <div class="fit-ai-bubble__main">
      <div class="fit-ai-bubble__name">
        <slot name="name">{{ ROLE_LABELS[message.role] }}</slot>
      </div>
      <div class="fit-ai-bubble__content">
        <slot :message="message">
          <span v-if="status === 'pending'" class="fit-ai-bubble__placeholder" aria-hidden="true"
            ><span class="fit-ai-bubble__dot"></span><span class="fit-ai-bubble__dot"></span
            ><span class="fit-ai-bubble__dot"></span
          ></span>
          <FitAiMarkdown v-else :content="message.content" />
        </slot>
        <span v-if="status === 'streaming'" class="fit-ai-bubble__cursor" aria-hidden="true"></span>
      </div>
      <p
        class="fit-ai-bubble__status"
        :class="[`fit-ai-bubble__status--${status}`, { 'is-empty': !statusText }]"
        role="status"
      >
        {{ statusText }}
      </p>
    </div>
  </article>
</template>
