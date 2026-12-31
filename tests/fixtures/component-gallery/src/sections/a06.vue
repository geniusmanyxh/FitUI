<script setup lang="ts" vapor>
// A06 分片：FitAiThinking / FitAiToolCall 展示矩阵（状态 × 折叠 × 明暗）。
// 静态摆拍：无计时器/输入态，交互由 e2e 覆盖；主题由外层 app.vue 驱动。
import { FitAiThinking } from '../../../../../packages/ai/src/thinking'
import { FitAiToolCall } from '../../../../../packages/ai/src/tool-call'
import type { FitAiThinkingStep } from '../../../../../packages/ai/src/thinking/types'

const thinkingSteps: FitAiThinkingStep[] = [
  { id: 's1', label: '理解问题与约束', status: 'done' },
  { id: 's2', label: '检索公开资料', status: 'running' },
  { id: 's3', label: '整理回答结构', status: 'pending' },
  { id: 's4', label: '校验引用来源', status: 'error' },
]

const args = '{\n  "query": "FitUI Vapor 组件",\n  "limit": 3\n}'
const result = '{\n  "total": 2,\n  "items": ["FitAiThinking", "FitAiToolCall"]\n}'
</script>

<template>
  <div data-testid="gallery-a06">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Thinking 状态 × 步骤 × 折叠</h2>
      <div class="gallery-a06-thinking">
        <FitAiThinking
          :open="true"
          content="先确认需求边界，再梳理组件契约与示例结构，最后核对测试与文档。"
          :duration="1200"
          data-testid="gallery-thinking-done"
        />
        <FitAiThinking
          title="检索与整理"
          status="running"
          :steps="thinkingSteps"
          content="以下为业务提供的公开进度摘要，不包含隐藏推理内容。"
          :duration="2500"
          data-testid="gallery-thinking-steps"
        />
        <FitAiThinking
          status="error"
          content="公开摘要生成失败"
          data-testid="gallery-thinking-error"
        />
        <FitAiThinking data-testid="gallery-thinking-minimal" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">ToolCall 状态 × 参数/结果 × 错误重试</h2>
      <div class="gallery-a06-tool-call">
        <FitAiToolCall
          :open="true"
          name="search_docs"
          title="搜索文档"
          status="success"
          :arguments="args"
          :result="result"
          data-testid="gallery-tool-call-success"
        />
        <FitAiToolCall
          name="run_shell"
          status="error"
          :arguments="args"
          error="命令退出码 1：权限不足"
          data-testid="gallery-tool-call-error"
        />
        <FitAiToolCall
          name="read_file"
          status="running"
          :arguments="args"
          data-testid="gallery-tool-call-running"
        />
        <FitAiToolCall name="get_weather" data-testid="gallery-tool-call-pending" />
      </div>
    </section>
  </div>
</template>

<style>
.gallery-a06-thinking,
.gallery-a06-tool-call {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
