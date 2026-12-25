<script setup lang="ts" vapor>
// A02 分片：FitAiSender / FitAiPrompts 展示矩阵（尺寸 × 状态 × 明暗）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
// 单根包裹（data-testid=gallery-a02）供视觉基准按 locator 截图，避免整页基准随他任务漂移。
// fit-ai 未发布到画廊依赖（禁改 package.json），经相对路径直连源码（c05 图标先例）。
import { ref } from 'vue'
import { FitAiSender } from '../../../../../packages/ai/src/sender'
import { FitAiPrompts } from '../../../../../packages/ai/src/prompts'
import type { FitAiPrompt } from '../../../../../packages/ai/src/types'
import type { FitAiPromptGroup } from '../../../../../packages/ai/src/prompts/types'

const sizes = ['sm', 'md', 'lg'] as const
const multiline = '第一行\n第二行'

const draft = ref('')
const submitted = ref('')
function onSubmit(value: string) {
  submitted.value = value
  draft.value = ''
}

const promptItems: FitAiPrompt[] = [
  { id: 'summary', label: '总结要点', content: '请总结以下内容的要点：' },
  {
    id: 'translate',
    label: '翻译成英文',
    content: '请把以下内容翻译成英文：',
    description: '保留专业术语',
  },
  { id: 'polish', label: '润色文案', content: '请润色以下文案：', disabled: true },
]
const promptGroups: FitAiPromptGroup[] = [
  {
    id: 'writing',
    label: '写作',
    items: [
      { id: 'outline', label: '生成大纲', content: '请为以下主题生成大纲：' },
      { id: 'continue', label: '续写段落', content: '请续写以下段落：', description: '保持语气' },
    ],
  },
  {
    id: 'coding',
    label: '编程',
    items: [
      { id: 'review', label: '代码评审', content: '请评审以下代码：' },
      { id: 'explain', label: '解释代码', content: '请解释以下代码：', disabled: true },
    ],
  },
]
const selectedPrompt = ref('')
function onSelect(item: FitAiPrompt) {
  selectedPrompt.value = item.content
}
</script>

<template>
  <div data-testid="gallery-a02">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Sender 尺寸 × 状态</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitAiSender class="a02-sender-cell" :size="s" :label="`输入 ${s}`" placeholder="请输入" />
        <FitAiSender
          class="a02-sender-cell"
          :size="s"
          model-value="禁用状态"
          disabled
          :label="`禁用 ${s}`"
        />
        <FitAiSender
          class="a02-sender-cell"
          :size="s"
          model-value="生成中"
          loading
          :label="`生成中 ${s}`"
        />
        <FitAiSender
          class="a02-sender-cell"
          :size="s"
          model-value="错误内容"
          error="内容超出限制"
          :label="`错误 ${s}`"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">形态</span>
        <FitAiSender
          class="a02-sender-cell"
          :autosize="{ minRows: 2, maxRows: 4 }"
          :model-value="multiline"
          label="自适应行数"
        />
        <FitAiSender
          class="a02-sender-cell"
          :autosize="false"
          label="固定两行"
          placeholder="固定 2 行"
        />
        <FitAiSender
          class="a02-sender-cell"
          model-value="字数限制"
          :maxlength="20"
          label="字数限制"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">交互</span>
        <FitAiSender
          v-model="draft"
          class="a02-sender-cell"
          label="基础发送"
          placeholder="Enter 发送"
          data-testid="gallery-sender-basic"
          @submit="onSubmit"
        />
        <span data-testid="gallery-sender-state">{{ submitted }}</span>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Prompts 尺寸 × 形态</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitAiPrompts :items="promptItems" :size="s" :label="`提示词 ${s}`" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">分组</span>
        <FitAiPrompts :groups="promptGroups" label="分组提示词" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">交互</span>
        <FitAiPrompts
          :items="promptItems"
          label="选择提示词"
          data-testid="gallery-prompts-basic"
          @select="onSelect"
        />
        <span data-testid="gallery-prompts-state">{{ selectedPrompt }}</span>
      </div>
    </section>
  </div>
</template>

<style>
.a02-sender-cell {
  width: 260px;
}
</style>
