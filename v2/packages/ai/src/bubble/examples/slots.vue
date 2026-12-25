<script setup lang="ts" vapor>
// 头像 / 名称 / 内容插槽：默认内容经 FitAiMarkdown，default 插槽可完全自定义。
import { FitAiBubble } from '../index'
import type { FitAiMessage } from '../../types'

const message: FitAiMessage = {
  id: 'slot1',
  role: 'assistant',
  content: '默认内容会被 default 插槽替换',
  status: 'completed',
}
const plain: FitAiMessage = {
  id: 'slot2',
  role: 'user',
  content: '仅自定义头像与名称，内容仍走 **Markdown**',
  status: 'completed',
}
</script>

<template>
  <div class="bubble-slots-example" data-testid="bubble-slots">
    <FitAiBubble :message="message">
      <template #avatar>
        <span class="bubble-slots-example__avatar" role="img" aria-label="自定义助手头像">F</span>
      </template>
      <template #name>小 Fit</template>
      <p class="bubble-slots-example__custom">自定义内容卡片：<strong>不走 Markdown</strong></p>
    </FitAiBubble>
    <FitAiBubble :message="plain">
      <template #avatar>
        <span
          class="bubble-slots-example__avatar bubble-slots-example__avatar--user"
          role="img"
          aria-label="自定义用户头像"
          >U</span
        >
      </template>
      <template #name>访客</template>
    </FitAiBubble>
  </div>
</template>

<style>
.bubble-slots-example {
  display: grid;
  gap: var(--fit-space-16);
  max-width: 560px;
}
.bubble-slots-example__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--fit-control-height-sm);
  height: var(--fit-control-height-sm);
  border-radius: 50%;
  background: var(--fit-color-info);
  color: var(--fit-color-on-primary);
  font-size: var(--fit-font-size-aux);
}
.bubble-slots-example__avatar--user {
  background: var(--fit-color-success);
}
.bubble-slots-example__custom {
  margin: 0;
}
</style>
