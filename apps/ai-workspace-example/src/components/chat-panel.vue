<script setup lang="ts" vapor>
import { computed, ref } from 'vue'
import type { FitAiPrompt } from '@geniusmanyxh/fit-ai'
import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'
import { FitAiBubbleList } from '@geniusmanyxh/fit-ai/bubble-list'
import { FitAiPrompts } from '@geniusmanyxh/fit-ai/prompts'
import { FitAiWelcome } from '@geniusmanyxh/fit-ai/welcome'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitDropdown, FitDropdownItem, FitDropdownMenu } from '@geniusmanyxh/fit-ui/dropdown'
import { useMessage } from '@geniusmanyxh/fit-ui/message'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import { RENDER_BATCH_SIZE, SEED_PROMPTS, SYSTEM_NOTICE_MESSAGE } from '../data/seed'
import { workspaceStore } from '../store'

const store = workspaceStore
const prompts: FitAiPrompt[] = SEED_PROMPTS
const { success } = useMessage()

const emit = defineEmits<{
  'toggle-sessions': [trigger: HTMLElement | null]
  'toggle-inspector': [trigger: HTMLElement | null]
}>()

type ConfirmMode = 'clear' | 'delete'
const confirmMode = ref<ConfirmMode | null>(null)

const confirmTitle = computed<string>(() =>
  confirmMode.value === 'delete' ? '删除会话' : '清空会话',
)
const confirmText = computed<string>(() => {
  const title = store.activeConversation?.title ?? ''
  return confirmMode.value === 'delete'
    ? `将删除会话「${title}」及其全部消息，此操作不可恢复。`
    : `将清空会话「${title}」中的全部消息与历史记录。`
})

function askClear(): void {
  if (!store.activeConversation) return
  confirmMode.value = 'clear'
}

function askDelete(): void {
  if (!store.activeConversation) return
  confirmMode.value = 'delete'
}

// 「更多」菜单（移动端收纳低频操作）：命令分发到与桌面按钮一致的确认弹窗
function onMoreCommand(command: string | number): void {
  if (command === 'clear') askClear()
  else if (command === 'delete') askDelete()
}

function toggleSessions(event: MouseEvent): void {
  const trigger = event.currentTarget
  emit('toggle-sessions', trigger instanceof HTMLElement ? trigger : null)
}

function toggleInspector(event: MouseEvent): void {
  const trigger = event.currentTarget
  emit('toggle-inspector', trigger instanceof HTMLElement ? trigger : null)
}

function onDialogOpen(open: boolean): void {
  if (!open) confirmMode.value = null
}

function confirmAction(): void {
  const mode = confirmMode.value
  const id = store.activeConversationId
  const title = store.activeConversation?.title ?? ''
  confirmMode.value = null
  if (mode === 'clear') {
    store.clearConversation()
    success(`已清空会话「${title}」`)
  } else if (mode === 'delete' && id) {
    store.deleteConversation(id)
    success(`已删除会话「${title}」`)
  }
}
</script>

<template>
  <section class="aiw-chat" data-testid="aiw-chat">
    <div class="aiw-chat__toolbar" data-testid="aiw-chat-toolbar">
      <div class="aiw-chat__heading">
        <FitButton
          size="sm"
          variant="outline"
          class="aiw-viewport-toggle is-mobile-only"
          data-testid="aiw-open-sessions"
          aria-label="打开会话列表"
          @click="toggleSessions"
        >
          会话
        </FitButton>
        <h2 class="aiw-chat__title" data-testid="aiw-conversation-title">
          {{ store.activeConversation?.title ?? '未选择会话' }}
        </h2>
        <FitTag
          v-if="store.activeConversation"
          size="sm"
          color="primary"
          variant="soft"
          :label="`${store.activeMessages.length} 条消息`"
          data-testid="aiw-message-count"
        />
        <FitTag
          size="sm"
          color="success"
          variant="soft"
          :label="store.following ? '跟随中' : '已暂停跟随'"
          data-testid="aiw-follow-state"
        />
      </div>
      <div class="aiw-chat__actions">
        <FitButton
          size="sm"
          variant="outline"
          class="aiw-viewport-toggle is-compact-only"
          data-testid="aiw-open-inspector"
          aria-label="打开回答检查器"
          @click="toggleInspector"
        >
          检查器
        </FitButton>
        <FitButton
          size="sm"
          class="aiw-viewport-toggle is-wide-only"
          data-testid="aiw-clear-conversation"
          :disabled="!store.activeConversation"
          @click="askClear"
        >
          清空会话
        </FitButton>
        <FitButton
          size="sm"
          color="danger"
          variant="outline"
          class="aiw-viewport-toggle is-wide-only"
          data-testid="aiw-delete-conversation"
          :disabled="!store.activeConversation"
          @click="askDelete"
        >
          删除会话
        </FitButton>
        <div class="aiw-viewport-toggle is-mobile-only aiw-chat__more">
          <FitDropdown placement="bottom-end" trigger="click" @command="onMoreCommand">
            <!-- 触发器本体即按钮（role=button）：插槽内禁止再放交互控件，避免 axe nested-interactive -->
            <template #trigger>
              <span
                class="aiw-chat__more-trigger"
                data-testid="aiw-more-actions"
                aria-label="更多操作"
              >
                更多
              </span>
            </template>
            <template #menu>
              <FitDropdownMenu>
                <FitDropdownItem
                  command="clear"
                  data-testid="aiw-more-clear"
                  :disabled="!store.activeConversation"
                >
                  清空会话
                </FitDropdownItem>
                <FitDropdownItem
                  command="delete"
                  divided
                  data-testid="aiw-more-delete"
                  :disabled="!store.activeConversation"
                >
                  删除会话
                </FitDropdownItem>
              </FitDropdownMenu>
            </template>
          </FitDropdown>
        </div>
      </div>
    </div>

    <div class="aiw-chat__body" data-testid="aiw-chat-body">
      <div
        v-if="!store.activeConversation"
        class="aiw-chat__empty"
        data-testid="aiw-no-conversation"
      >
        <p class="aiw-chat__empty-text">暂无会话，请在左侧点击「新建会话」开始。</p>
      </div>
      <div
        v-else-if="store.activeMessages.length === 0"
        class="aiw-chat__welcome"
        data-testid="aiw-welcome"
      >
        <FitAiWelcome>
          <div class="aiw-chat__notice">
            <FitAiBubble :message="SYSTEM_NOTICE_MESSAGE" />
          </div>
          <FitAiPrompts :items="prompts" label="快捷提示词" @select="store.applyPrompt" />
        </FitAiWelcome>
      </div>
      <div v-else class="aiw-chat__list" data-testid="aiw-message-list">
        <FitAiBubbleList
          :key="store.activeConversationId ?? 'none'"
          :items="store.activeMessages"
          :has-more="store.activeHasMore"
          :loading-history="store.loadingHistory"
          :history-error="store.historyError"
          :render-batch-size="RENDER_BATCH_SIZE"
          @follow-change="store.setFollowing"
          @load-history="store.loadHistory"
        />
      </div>
    </div>

    <FitDialog
      :open="confirmMode !== null"
      :title="confirmTitle"
      width="420px"
      @update:open="onDialogOpen"
    >
      <p class="aiw-chat__confirm-text" data-testid="aiw-confirm-text">{{ confirmText }}</p>
      <template #footer>
        <FitButton data-testid="aiw-confirm-cancel" @click="confirmMode = null">取消</FitButton>
        <FitButton
          :color="confirmMode === 'delete' ? 'danger' : 'primary'"
          variant="solid"
          data-testid="aiw-confirm-ok"
          @click="confirmAction"
        >
          确定
        </FitButton>
      </template>
    </FitDialog>
  </section>
</template>

<style scoped>
.aiw-chat {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  flex: 1;
  min-height: 0;
  min-width: 0;
}

.aiw-chat__toolbar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-8);
  padding: var(--fit-space-8) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}

.aiw-chat__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  min-width: 0;
}

.aiw-chat__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
  overflow-wrap: anywhere;
}

.aiw-chat__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

.aiw-chat__body {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
  overflow: hidden;
}

.aiw-chat__list {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.aiw-chat__welcome {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--fit-space-16);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.aiw-chat__notice {
  width: 100%;
  max-width: 640px;
  margin: 0 auto var(--fit-space-4);
}

.aiw-chat__empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--fit-space-24);
}

.aiw-chat__empty-text {
  margin: 0;
  color: var(--fit-color-text-secondary);
  text-align: center;
}

.aiw-chat__confirm-text {
  margin: 0;
  overflow-wrap: anywhere;
}

/* 视口收纳（N03）：≥1200 全部常驻；768–1199 增加「检查器」触发；
   <768 清空/删除收入「更多」菜单，会话/检查器经触发按钮开抽屉 */
.aiw-chat .aiw-viewport-toggle {
  display: none;
}

.aiw-chat .aiw-viewport-toggle.is-wide-only {
  display: inline-flex;
}

@media (max-width: 1199px) {
  .aiw-chat .aiw-viewport-toggle.is-compact-only {
    display: inline-flex;
  }
}

@media (max-width: 767px) {
  .aiw-chat .aiw-viewport-toggle.is-wide-only {
    display: none;
  }

  .aiw-chat .aiw-viewport-toggle.is-mobile-only {
    display: inline-flex;
  }
}

/* 「更多」触发器（FitDropdown 默认 md 高度）对齐工具栏 sm 按钮尺寸 */
.aiw-chat__more-trigger {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-8);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
