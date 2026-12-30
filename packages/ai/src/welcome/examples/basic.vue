<script setup lang="ts" vapor>
import { FitAiWelcome } from '../index'
</script>

<template>
  <div class="welcome-example">
    <FitAiWelcome data-testid="welcome-basic" />
    <FitAiWelcome
      title="开始新的对话"
      description="输入问题或从推荐操作中选择，快速完成你的任务。"
      data-testid="welcome-custom"
    />
  </div>
</template>

<style>
.welcome-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-16);
  align-items: start;
}
.welcome-example .fit-ai-welcome {
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
</style>
