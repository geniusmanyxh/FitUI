<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiConversations } from '../index'
import type { FitAiConversation } from '../types'

const items = ref<FitAiConversation[]>([
  { id: 'r1', title: '产品规划讨论', group: '今天' },
  { id: 'r2', title: '接口联调记录', group: '昨天' },
])

const active = ref<string | null>('r1')
const log = ref('')

function onRename(payload: { id: string; title: string }) {
  items.value = items.value.map((item) =>
    item.id === payload.id ? { ...item, title: payload.title } : item,
  )
  log.value = `${payload.id}:${payload.title}`
}

function addConversation() {
  const next = items.value.length + 1
  const id = `r${next}`
  items.value = [...items.value, { id, title: `新会话 ${next}`, group: '今天' }]
  active.value = id
  log.value = `new:${id}`
}
</script>

<template>
  <div class="conversations-rename-example">
    <FitAiConversations
      v-model="active"
      :items="items"
      renameable
      data-testid="conversations-rename"
      @rename="onRename"
    >
      <template #footer>
        <button
          type="button"
          class="conversations-rename-example__new"
          data-testid="conversations-rename-new"
          @click="addConversation"
        >
          新建会话
        </button>
      </template>
    </FitAiConversations>
    <span class="conversations-rename-example__state" data-testid="conversations-rename-state">{{
      log
    }}</span>
  </div>
</template>

<style>
.conversations-rename-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: start;
}
.conversations-rename-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.conversations-rename-example__new {
  box-sizing: border-box;
  min-height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
.conversations-rename-example__new:hover {
  border-color: var(--fit-color-primary-hover);
  background: color-mix(in srgb, var(--fit-color-primary) 8%, var(--fit-color-bg-surface));
}
.conversations-rename-example__new:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
