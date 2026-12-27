<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiChat, FitAiConfigProvider } from '../index'
import { FitAiBubble } from '../../bubble/index'
import { FitAiBubbleList } from '../../bubble-list/index'
import { FitAiMarkdown } from '../../markdown/index'
import { FitAiPrompts } from '../../prompts/index'
import { FitAiSender } from '../../sender/index'
import type { FitAiMessage } from '../../types'

const locale = ref<'zh-CN' | 'en-US'>('zh-CN')
const nestedLocale = ref<'zh-CN' | 'en-US'>('en-US')
const userMessage: FitAiMessage = {
  id: 'u1',
  role: 'user',
  content: 'Hello',
  status: 'completed',
}
const assistantMessage: FitAiMessage = {
  id: 'a1',
  role: 'assistant',
  content: 'Hi! How can I help?',
  status: 'completed',
}
const streamingMessage: FitAiMessage = {
  id: 'a2',
  role: 'assistant',
  content: '',
  status: 'streaming',
}
const errorMessage: FitAiMessage = {
  id: 'a3',
  role: 'assistant',
  content: '',
  status: 'error',
}
const messages: FitAiMessage[] = [userMessage, assistantMessage, streamingMessage, errorMessage]
const prompts = [{ id: 'p1', label: 'Summarize', content: 'Summarize this' }]
const input = ref('Hello')
const markdownContent = '```js\nconst answer = 42\n```'

function toggleLocale() {
  locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
}

function toggleNestedLocale() {
  nestedLocale.value = nestedLocale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
}
</script>

<template>
  <section class="ai-i18n-example" data-testid="ai-i18n-example">
    <header class="ai-i18n-example__header">
      <h2 class="ai-i18n-example__title">AI Locale: {{ locale }}</h2>
      <button
        type="button"
        class="ai-i18n-example__toggle"
        data-testid="ai-locale-toggle"
        @click="toggleLocale"
      >
        {{ locale === 'zh-CN' ? 'Switch to English' : '切换到中文' }}
      </button>
    </header>

    <FitAiConfigProvider :locale="locale">
      <div class="ai-i18n-example__chat" data-testid="ai-chat-block">
        <FitAiChat v-model="input" :items="messages" :prompts="prompts" />
      </div>
      <div class="ai-i18n-example__row" data-testid="ai-bubbles-block">
        <FitAiBubble :message="userMessage" />
        <FitAiBubble :message="assistantMessage" />
        <FitAiBubble :message="streamingMessage" />
        <FitAiBubble :message="errorMessage" />
      </div>
      <div class="ai-i18n-example__row ai-i18n-example__list" data-testid="ai-bubble-list-block">
        <FitAiBubbleList :items="messages" />
      </div>
      <div class="ai-i18n-example__row" data-testid="ai-markdown-block">
        <FitAiMarkdown :content="markdownContent" />
      </div>
      <div class="ai-i18n-example__row" data-testid="ai-prompts-block">
        <FitAiPrompts :items="prompts" />
      </div>
      <div class="ai-i18n-example__row" data-testid="ai-sender-block">
        <FitAiSender v-model="input" :loading="true" />
      </div>
      <div class="ai-i18n-example__nested" data-testid="ai-nested-provider">
        <h3 class="ai-i18n-example__subtitle">Nested provider: {{ nestedLocale }}</h3>
        <button type="button" data-testid="ai-nested-toggle" @click="toggleNestedLocale">
          Toggle nested locale
        </button>
        <FitAiConfigProvider :locale="nestedLocale">
          <FitAiSender v-model="input" />
          <FitAiPrompts :items="prompts" />
        </FitAiConfigProvider>
      </div>
    </FitAiConfigProvider>
  </section>
</template>

<style>
.ai-i18n-example {
  padding: var(--fit-space-16);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.ai-i18n-example__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
  margin-bottom: var(--fit-space-16);
}
.ai-i18n-example__title {
  margin: 0;
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.ai-i18n-example__toggle,
.ai-i18n-example__nested button {
  min-height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font: inherit;
  cursor: pointer;
}
.ai-i18n-example__chat {
  height: 360px;
  max-width: 560px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.ai-i18n-example__row {
  margin-top: var(--fit-space-16);
  padding: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.ai-i18n-example__list {
  height: 220px;
}
.ai-i18n-example__nested {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
  margin-top: var(--fit-space-16);
  padding: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.ai-i18n-example__subtitle {
  margin: 0;
  font-size: var(--fit-font-size-body);
}
</style>
