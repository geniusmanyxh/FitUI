<script setup lang="ts" vapor>
import { computed, nextTick, ref, useSlots, useTemplateRef, watch } from 'vue'
import { useFitAiLocale } from '../locale'
import type { FitAiConversation, FitAiConversationsProps } from './types'

const {
  items,
  modelValue = null,
  label = undefined,
  renameable = false,
  disabled = false,
} = defineProps<FitAiConversationsProps>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  select: [conversation: FitAiConversation]
  rename: [payload: { id: string; title: string }]
  'group-toggle': [payload: { group: string; collapsed: boolean }]
}>()

const slots = useSlots()
const { messages } = useFitAiLocale()

const resolvedLabel = computed(() => label ?? messages.value.conversations.label)
const resolvedDisabled = computed(() => disabled)
const hasHeader = computed(() => Boolean(slots.header))
const hasFooter = computed(() => Boolean(slots.footer))
const hasItemSlot = computed(() => Boolean(slots.item))

const rootRef = useTemplateRef<HTMLElement>('root')
const collapsedGroups = ref<Record<string, boolean>>({})
const renamingId = ref<string | null>(null)
const draftTitle = ref('')

interface ConversationSection {
  key: string
  label: string
  toggle: boolean
  items: FitAiConversation[]
}

function groupName(conversation: FitAiConversation): string {
  return typeof conversation.group === 'string' ? conversation.group.trim() : ''
}

function sortPinned(list: FitAiConversation[]): FitAiConversation[] {
  const pinned = list.filter((conversation) => conversation.pinned)
  const rest = list.filter((conversation) => !conversation.pinned)
  return [...pinned, ...rest]
}

// 分组按首次出现顺序排列；未分组项置前且无标题/折叠按钮；置顶项在组内稳定置前
const sections = computed<ConversationSection[]>(() => {
  const result: ConversationSection[] = []
  const ungrouped = items.filter((conversation) => groupName(conversation) === '')
  if (ungrouped.length > 0) {
    result.push({
      key: '__ungrouped__',
      label: '',
      toggle: false,
      items: sortPinned(ungrouped),
    })
  }
  const names: string[] = []
  const grouped = new Map<string, FitAiConversation[]>()
  for (const conversation of items) {
    const name = groupName(conversation)
    if (name === '') continue
    let list = grouped.get(name)
    if (!list) {
      list = []
      grouped.set(name, list)
      names.push(name)
    }
    list.push(conversation)
  }
  for (const name of names) {
    result.push({
      key: `group:${name}`,
      label: name,
      toggle: true,
      items: sortPinned(grouped.get(name) ?? []),
    })
  }
  return result
})

function isCollapsed(key: string): boolean {
  return collapsedGroups.value[key] === true
}

function toggleGroup(section: ConversationSection) {
  if (resolvedDisabled.value || !section.toggle) return
  const collapsed = !isCollapsed(section.key)
  collapsedGroups.value = { ...collapsedGroups.value, [section.key]: collapsed }
  emit('group-toggle', { group: section.label, collapsed })
}

function isActive(conversation: FitAiConversation): boolean {
  return modelValue === conversation.id
}

function handleSelect(conversation: FitAiConversation) {
  if (resolvedDisabled.value) return
  emit('update:modelValue', conversation.id)
  emit('select', conversation)
}

function isRenaming(conversation: FitAiConversation): boolean {
  return renamingId.value === conversation.id && !resolvedDisabled.value
}

function renameLabel(conversation: FitAiConversation): string {
  return messages.value.conversations.rename(conversation.title)
}

function setDraft(value: string) {
  draftTitle.value = value
}

function onRenameInput(event: Event) {
  draftTitle.value = (event.target as HTMLInputElement).value
}

function findItemButton(id: string): HTMLButtonElement | undefined {
  const root = rootRef.value
  if (!root) return undefined
  const buttons = root.querySelectorAll<HTMLButtonElement>('.fit-ai-conversations__item-main')
  for (const button of buttons) {
    if (button.dataset.conversationId === id) return button
  }
  return undefined
}

function focusRenameInput() {
  nextTick(() => {
    const root = rootRef.value
    const input = root?.querySelector<HTMLInputElement>('.fit-ai-conversations__rename-input')
    if (!input) return
    input.focus()
    input.select()
  })
}

function focusItemButton(id: string) {
  nextTick(() => {
    findItemButton(id)?.focus()
  })
}

function startRename(conversation: FitAiConversation) {
  if (resolvedDisabled.value || !renameable) return
  renamingId.value = conversation.id
  draftTitle.value = conversation.title
  focusRenameInput()
}

function cancelRename(conversation: FitAiConversation, restoreFocus = false) {
  if (renamingId.value !== conversation.id) return
  renamingId.value = null
  draftTitle.value = ''
  if (restoreFocus) focusItemButton(conversation.id)
}

function submitRename(conversation: FitAiConversation) {
  if (renamingId.value !== conversation.id || resolvedDisabled.value) return
  const title = draftTitle.value.trim()
  if (title === '') return
  emit('rename', { id: conversation.id, title })
  renamingId.value = null
  draftTitle.value = ''
  focusItemButton(conversation.id)
}

function onRenameKeydown(event: KeyboardEvent, conversation: FitAiConversation) {
  if (event.key === 'Enter') {
    event.preventDefault()
    submitRename(conversation)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    cancelRename(conversation, true)
  }
}

function onRenameBlur(conversation: FitAiConversation) {
  cancelRename(conversation, false)
}

watch(
  () => disabled,
  (value) => {
    if (value) {
      renamingId.value = null
      draftTitle.value = ''
    }
  },
)
</script>

<template>
  <nav
    ref="root"
    class="fit-ai-conversations"
    :class="{ 'is-disabled': resolvedDisabled }"
    :aria-label="resolvedLabel"
  >
    <div v-if="hasHeader" class="fit-ai-conversations__header">
      <slot name="header" :count="items.length" :disabled="resolvedDisabled" />
    </div>
    <div v-if="items.length === 0" class="fit-ai-conversations__empty">
      <slot name="empty">{{ messages.conversations.empty }}</slot>
    </div>
    <div v-else class="fit-ai-conversations__body">
      <section v-for="section in sections" :key="section.key" class="fit-ai-conversations__group">
        <button
          v-if="section.toggle"
          type="button"
          class="fit-ai-conversations__group-toggle"
          :aria-expanded="isCollapsed(section.key) ? 'false' : 'true'"
          :disabled="resolvedDisabled"
          @click="toggleGroup(section)"
        >
          <svg class="fit-ai-conversations__chevron" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="fit-ai-conversations__group-title">{{ section.label }}</span>
        </button>
        <ul v-if="!isCollapsed(section.key)" class="fit-ai-conversations__list">
          <li
            v-for="conversation in section.items"
            :key="conversation.id"
            class="fit-ai-conversations__item"
          >
            <slot
              v-if="hasItemSlot"
              name="item"
              :conversation="conversation"
              :active="isActive(conversation)"
              :renaming="isRenaming(conversation)"
              :disabled="resolvedDisabled"
              :draft="draftTitle"
              :select="handleSelect"
              :start-rename="startRename"
              :set-draft="setDraft"
              :submit-rename="submitRename"
              :cancel-rename="cancelRename"
            />
            <template v-else>
              <input
                v-if="isRenaming(conversation)"
                class="fit-ai-conversations__rename-input"
                type="text"
                :value="draftTitle"
                :aria-label="renameLabel(conversation)"
                :disabled="resolvedDisabled"
                @input="onRenameInput"
                @keydown="onRenameKeydown($event, conversation)"
                @blur="onRenameBlur(conversation)"
              />
              <button
                v-else
                type="button"
                class="fit-ai-conversations__item-main"
                :class="{
                  'is-active': isActive(conversation),
                  'is-pinned': conversation.pinned,
                }"
                :aria-current="isActive(conversation) ? 'true' : undefined"
                :disabled="resolvedDisabled"
                :title="conversation.title"
                :data-conversation-id="conversation.id"
                @click="handleSelect(conversation)"
              >
                <svg
                  v-if="conversation.pinned"
                  class="fit-ai-conversations__pin"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5 6.8 19.3l1-5.9L3.5 9.2l5.9-.9L12 3z"
                    fill="currentColor"
                  />
                </svg>
                <span class="fit-ai-conversations__title">{{ conversation.title }}</span>
                <span v-if="conversation.pinned" class="fit-ai-conversations__pinned-text">{{
                  messages.conversations.pinned
                }}</span>
              </button>
              <button
                v-if="renameable && !isRenaming(conversation)"
                type="button"
                class="fit-ai-conversations__rename"
                :aria-label="renameLabel(conversation)"
                :disabled="resolvedDisabled"
                @click="startRename(conversation)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M4 20h4l10-10-4-4L4 16v4zm11.5-14.5 1.8-1.8a1.5 1.5 0 0 1 2.1 0l1.9 1.9a1.5 1.5 0 0 1 0 2.1L19.5 9.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </template>
          </li>
        </ul>
      </section>
    </div>
    <div v-if="hasFooter" class="fit-ai-conversations__footer">
      <slot name="footer" :count="items.length" :disabled="resolvedDisabled" />
    </div>
  </nav>
</template>
