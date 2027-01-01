<script setup lang="ts" vapor>
import { FitAiAttachments } from '@geniusmanyxh/fit-ai/attachments'
import { FitAiSender } from '@geniusmanyxh/fit-ai/sender'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { workspaceStore } from '../store'

const store = workspaceStore
</script>

<template>
  <section class="aiw-composer" data-testid="aiw-composer">
    <div class="aiw-composer__attachments" data-testid="aiw-composer-attachments">
      <FitAiAttachments
        :items="store.composerAttachments"
        removable
        :disabled="store.generating"
        label="待发送附件"
        size="sm"
        @remove="store.removeAttachment($event.id)"
      />
    </div>
    <div class="aiw-composer__tools">
      <FitButton
        size="sm"
        variant="outline"
        :disabled="store.generating || !store.activeConversation"
        data-testid="aiw-add-image"
        @click="store.addAttachment('image')"
      >
        添加图片
      </FitButton>
      <FitButton
        size="sm"
        variant="outline"
        :disabled="store.generating || !store.activeConversation"
        data-testid="aiw-add-file"
        @click="store.addAttachment('file')"
      >
        添加文件
      </FitButton>
      <span class="aiw-composer__hint" data-testid="aiw-composer-hint">{{
        store.composerHint
      }}</span>
    </div>
    <div class="aiw-composer__sender">
      <FitAiSender
        :model-value="store.composerText"
        :loading="store.generating"
        :disabled="store.senderDisabled"
        :placeholder="store.senderPlaceholder"
        :autosize="{ minRows: 1, maxRows: 4 }"
        @update:model-value="store.setComposerText($event)"
        @submit="store.sendMessage($event)"
        @stop="store.stopGeneration()"
      />
    </div>
  </section>
</template>

<style scoped>
.aiw-composer {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
  /* 底部安全区（刘海屏/手势条）：env 小于常规内边距时不额外撑高 */
  padding: var(--fit-space-12);
  padding-bottom: max(var(--fit-space-12), env(safe-area-inset-bottom));
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}

.aiw-composer__attachments {
  min-width: 0;
}

.aiw-composer__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  min-width: 0;
}

.aiw-composer__hint {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  overflow-wrap: anywhere;
}

.aiw-composer__sender {
  min-width: 0;
}
</style>
