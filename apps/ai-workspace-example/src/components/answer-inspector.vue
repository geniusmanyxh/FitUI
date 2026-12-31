<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { FitAiFeedback } from '@geniusmanyxh/fit-ai/actions'
import { FitAiActions, type FitAiActionItem } from '@geniusmanyxh/fit-ai/actions'
import { FitAiAttachments } from '@geniusmanyxh/fit-ai/attachments'
import { FitAiSources } from '@geniusmanyxh/fit-ai/sources'
import { FitAiSuggestion } from '@geniusmanyxh/fit-ai/suggestion'
import { FitAiThinking } from '@geniusmanyxh/fit-ai/thinking'
import { FitAiToolCall } from '@geniusmanyxh/fit-ai/tool-call'
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import { workspaceStore } from '../store'

const store = workspaceStore
const customActions: FitAiActionItem[] = [{ id: 'regenerate', label: '重新生成' }]

const assistant = computed(() => store.activeAssistantMessage)
const meta = computed(() => store.activeMeta)
const actionsDisabled = computed(() => {
  const status = assistant.value?.status
  return status === 'pending' || status === 'streaming'
})

function onFeedback(value: FitAiFeedback | null): void {
  const id = store.activeAssistantMessage?.id
  if (id) store.setFeedback(id, value)
}

function onRetry(): void {
  store.regenerateMessage()
}
</script>

<template>
  <FitCard header="回答检查器" shadow="always" class="aiw-inspector">
    <div v-if="!assistant || !meta" class="aiw-inspector__empty" data-testid="aiw-inspector-empty">
      发送消息后，这里会显示思考进度、工具调用、来源引用与消息操作。
    </div>
    <div v-else class="aiw-inspector__body" data-testid="aiw-answer-inspector">
      <div class="aiw-inspector__section" data-testid="aiw-thinking">
        <FitAiThinking
          :content="meta.thinkingContent"
          :steps="meta.thinkingSteps"
          :status="meta.thinkingStatus"
          :duration="meta.thinkingDuration"
        />
      </div>
      <div v-if="meta.toolCall" class="aiw-inspector__section" data-testid="aiw-tool-call">
        <FitAiToolCall
          :name="meta.toolCall.name"
          :title="meta.toolCall.title"
          :status="meta.toolCall.status"
          :arguments="meta.toolCall.arguments"
          :result="meta.toolCall.result"
          :error="meta.toolCall.error"
          @retry="onRetry"
        />
      </div>
      <div v-if="meta.sources.length > 0" class="aiw-inspector__section" data-testid="aiw-sources">
        <FitAiSources :sources="meta.sources" :max="3" @source-click="store.recordSource" />
      </div>
      <div
        v-if="meta.userAttachments.length > 0"
        class="aiw-inspector__section"
        data-testid="aiw-sent-attachments"
      >
        <span class="aiw-inspector__label">随消息发送的附件</span>
        <FitAiAttachments :items="meta.userAttachments" label="已发送附件" size="sm" />
      </div>
      <div class="aiw-inspector__section" data-testid="aiw-actions">
        <FitAiActions
          :content="assistant.content"
          :feedback="store.activeFeedback"
          :disabled="actionsDisabled"
          :actions="customActions"
          @copy="store.recordCopy"
          @retry="onRetry"
          @update:feedback="onFeedback"
          @action="store.handleAction"
        />
        <div class="aiw-inspector__statuses">
          <span class="aiw-inspector__status" data-testid="aiw-copy-status">{{
            store.copyStatusText
          }}</span>
          <span class="aiw-inspector__status" data-testid="aiw-last-source">{{
            store.lastSourceText
          }}</span>
        </div>
      </div>
      <div
        v-if="meta.suggestions.length > 0"
        class="aiw-inspector__section"
        data-testid="aiw-suggestions"
      >
        <span class="aiw-inspector__label">后续问题</span>
        <FitAiSuggestion :items="meta.suggestions" size="sm" @select="store.applySuggestion" />
      </div>
    </div>
  </FitCard>
</template>

<style scoped>
.aiw-inspector__empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.aiw-inspector__body {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  min-width: 0;
}

.aiw-inspector__section {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
}

.aiw-inspector__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-medium);
}

.aiw-inspector__actions {
  gap: var(--fit-space-4);
}

.aiw-inspector__statuses {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  min-height: 20px;
}

.aiw-inspector__status {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  overflow-wrap: anywhere;
}
</style>
