<script setup lang="ts" vapor>
import { FitAiThinking } from '../index'
import type { FitAiThinkingStep } from '../types'

const steps: FitAiThinkingStep[] = [
  { id: 's1', label: '理解问题与约束', status: 'done' },
  { id: 's2', label: '检索公开资料', status: 'running' },
  { id: 's3', label: '整理回答结构', status: 'pending' },
  { id: 's4', label: '校验引用来源', status: 'error' },
]

const inheritedSteps: FitAiThinkingStep[] = [
  { id: 'i1', label: '拆解任务' },
  { id: 'i2', label: '汇总结论' },
]
</script>

<template>
  <div class="thinking-steps-example">
    <FitAiThinking
      title="检索与整理"
      status="running"
      :steps="steps"
      content="以下为业务提供的公开进度摘要，不包含隐藏推理内容。"
      :duration="2500"
      data-testid="thinking-steps"
    />
    <FitAiThinking
      title="步骤继承组件状态"
      status="done"
      :steps="inheritedSteps"
      :duration="800"
      data-testid="thinking-steps-inherited"
    />
  </div>
</template>

<style>
.thinking-steps-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
