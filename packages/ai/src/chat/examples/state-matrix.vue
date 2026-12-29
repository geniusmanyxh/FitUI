<script setup lang="ts" vapor>
// E05 组件状态展示矩阵（AI 组件）：与主题包 state-matrix 共享状态清单。
// 单元格 testid 约定：state-matrix-<组件>-<状态>（ai-sender / ai-prompts / ai-bubble / ai-chat）。
import { FitAiBubble } from '../../bubble'
import { FitAiChat } from '../index'
import { FitAiPrompts } from '../../prompts'
import { FitAiSender } from '../../sender'
import type { FitAiMessage, FitAiPrompt } from '../../types'

const promptItems: FitAiPrompt[] = [
  { id: 'summary', label: '总结要点', content: '请总结要点：' },
  { id: 'translate', label: '翻译成英文', content: '请翻译成英文：', description: '保留术语' },
]
const disabledPromptItems: FitAiPrompt[] = [
  { id: 'polish', label: '润色文案', content: '请润色文案：', disabled: true },
]

const bubbleDefault: FitAiMessage = {
  id: 'b-default',
  role: 'assistant',
  content: '默认消息气泡',
  status: 'completed',
}
const bubblePending: FitAiMessage = {
  id: 'b-pending',
  role: 'assistant',
  content: '',
  status: 'pending',
}
const bubbleStreaming: FitAiMessage = {
  id: 'b-streaming',
  role: 'assistant',
  content: '流式输出中',
  status: 'streaming',
}
const bubbleError: FitAiMessage = {
  id: 'b-error',
  role: 'assistant',
  content: '生成失败示例',
  status: 'error',
}
const bubbleCancelled: FitAiMessage = {
  id: 'b-cancelled',
  role: 'assistant',
  content: '已取消示例',
  status: 'cancelled',
}

const chatItems: FitAiMessage[] = [
  { id: 'c-1', role: 'user', content: '你好', status: 'completed' },
  { id: 'c-2', role: 'assistant', content: '你好，这里是会话布局。', status: 'completed' },
]
</script>

<template>
  <div class="ai-state-matrix" data-testid="ai-state-matrix">
    <section class="ai-state-matrix__section" data-testid="ai-state-matrix-section-sender">
      <h2 class="ai-state-matrix__title">AI Sender 输入发送</h2>
      <div class="ai-state-matrix__grid">
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">default</span>
          <FitAiSender
            model-value="输入内容"
            label="Sender default"
            :data-testid="'state-matrix-ai-sender-default'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">hover</span>
          <FitAiSender
            model-value="输入内容"
            label="Sender hover"
            :data-testid="'state-matrix-ai-sender-hover'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">focus</span>
          <FitAiSender
            model-value="输入内容"
            label="Sender focus"
            :data-testid="'state-matrix-ai-sender-focus'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">disabled</span>
          <FitAiSender
            model-value="禁用状态"
            disabled
            label="Sender disabled"
            :data-testid="'state-matrix-ai-sender-disabled'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">loading</span>
          <FitAiSender
            model-value="生成中"
            loading
            label="Sender loading"
            :data-testid="'state-matrix-ai-sender-loading'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">error</span>
          <FitAiSender
            model-value="错误内容"
            error="内容超出限制"
            label="Sender error"
            :data-testid="'state-matrix-ai-sender-error'"
          />
        </div>
      </div>
    </section>

    <section class="ai-state-matrix__section" data-testid="ai-state-matrix-section-prompts">
      <h2 class="ai-state-matrix__title">AI Prompts 提示词</h2>
      <div class="ai-state-matrix__grid">
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">default</span>
          <FitAiPrompts
            :items="promptItems"
            label="Prompts default"
            :data-testid="'state-matrix-ai-prompts-default'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">hover</span>
          <FitAiPrompts
            :items="promptItems"
            label="Prompts hover"
            :data-testid="'state-matrix-ai-prompts-hover'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">active</span>
          <FitAiPrompts
            :items="promptItems"
            label="Prompts active"
            :data-testid="'state-matrix-ai-prompts-active'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">focus</span>
          <FitAiPrompts
            :items="promptItems"
            label="Prompts focus"
            :data-testid="'state-matrix-ai-prompts-focus'"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">disabled</span>
          <FitAiPrompts
            :items="disabledPromptItems"
            label="Prompts disabled"
            :data-testid="'state-matrix-ai-prompts-disabled'"
          />
        </div>
      </div>
    </section>

    <section class="ai-state-matrix__section" data-testid="ai-state-matrix-section-bubble">
      <h2 class="ai-state-matrix__title">AI Bubble 消息气泡</h2>
      <div class="ai-state-matrix__grid">
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">default</span>
          <FitAiBubble :message="bubbleDefault" data-testid="state-matrix-ai-bubble-default" />
        </div>
        <div class="ai-state-matrix__cell" data-testid="state-matrix-ai-bubble-loading">
          <span class="ai-state-matrix__label">loading</span>
          <FitAiBubble :message="bubblePending" />
          <FitAiBubble :message="bubbleStreaming" />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">error</span>
          <FitAiBubble :message="bubbleError" data-testid="state-matrix-ai-bubble-error" />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">cancelled</span>
          <FitAiBubble :message="bubbleCancelled" data-testid="state-matrix-ai-bubble-cancelled" />
        </div>
      </div>
    </section>

    <section class="ai-state-matrix__section" data-testid="ai-state-matrix-section-chat">
      <h2 class="ai-state-matrix__title">AI Chat 会话布局</h2>
      <div class="ai-state-matrix__grid ai-state-matrix__grid--wide">
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">default</span>
          <FitAiChat
            class="ai-state-matrix__chat"
            :items="chatItems"
            label="Chat default"
            data-testid="state-matrix-ai-chat-default"
          />
        </div>
        <div class="ai-state-matrix__cell">
          <span class="ai-state-matrix__label">loading</span>
          <FitAiChat
            class="ai-state-matrix__chat"
            :items="chatItems"
            loading
            label="Chat loading"
            data-testid="state-matrix-ai-chat-loading"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style>
.ai-state-matrix {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-24);
  padding: var(--fit-space-24);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
  line-height: var(--fit-text-body-line-height);
}
.ai-state-matrix__section {
  padding: var(--fit-space-20);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.ai-state-matrix__title {
  margin: 0 0 var(--fit-space-16);
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}
.ai-state-matrix__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--fit-space-16);
  align-items: start;
}
.ai-state-matrix__grid--wide {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.ai-state-matrix__cell {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
  padding: var(--fit-space-12);
  border: var(--fit-border-width) dashed var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-page);
}
.ai-state-matrix__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.ai-state-matrix__chat {
  height: 220px;
}
</style>
