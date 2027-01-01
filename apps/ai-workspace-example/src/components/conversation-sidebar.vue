<script setup lang="ts" vapor>
import { FitAiConversations } from '@geniusmanyxh/fit-ai/conversations'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { workspaceStore } from '../store'

const store = workspaceStore

// 用户在会话列表中完成一次切换/新建（供移动端抽屉自动收起使用）
const emit = defineEmits<{
  selected: []
}>()

function onSelect(id: string): void {
  store.switchConversation(id)
  emit('selected')
}

function onCreate(): void {
  store.createConversation()
  emit('selected')
}
</script>

<template>
  <div class="aiw-sidebar">
    <FitAiConversations
      :items="store.conversations"
      :model-value="store.activeConversationId"
      renameable
      label="历史会话"
      @update:model-value="onSelect"
      @rename="store.renameConversation($event.id, $event.title)"
    >
      <template #header>
        <div class="aiw-sidebar__head">
          <span class="aiw-sidebar__label">会话列表</span>
          <FitButton
            size="sm"
            color="primary"
            variant="soft"
            data-testid="aiw-new-conversation"
            @click="onCreate"
          >
            新建会话
          </FitButton>
        </div>
      </template>
      <template #footer="{ count }">
        <span class="aiw-sidebar__count" data-testid="aiw-conversation-count">
          共 {{ count }} 个会话
        </span>
      </template>
    </FitAiConversations>
  </div>
</template>

<style scoped>
.aiw-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  min-width: 0;
}

.aiw-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-8);
  width: 100%;
  min-width: 0;
}

.aiw-sidebar__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-medium);
}

.aiw-sidebar__count {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
