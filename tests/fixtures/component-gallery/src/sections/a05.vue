<script setup lang="ts" vapor>
// A05 分片：FitAiConversations / FitAiWelcome / FitAiSuggestion 展示矩阵（分组 × 状态 × 明暗）。
// 静态摆拍：无计时器/输入态，交互由 e2e 覆盖；主题由外层 app.vue 驱动。
import { FitAiConversations } from '../../../../../packages/ai/src/conversations'
import { FitAiSuggestion } from '../../../../../packages/ai/src/suggestion'
import { FitAiWelcome } from '../../../../../packages/ai/src/welcome'
import type { FitAiConversation } from '../../../../../packages/ai/src/conversations/types'
import type { FitAiSuggestionItem } from '../../../../../packages/ai/src/suggestion/types'

const grouped: FitAiConversation[] = [
  {
    id: 'g1',
    title: 'Beta.3 组件契约梳理',
    group: '今天',
    pinned: true,
    updatedAt: 1735600000000,
  },
  { id: 'g2', title: 'Vue Vapor 渲染排查', group: '今天', updatedAt: 1735590000000 },
  { id: 'g3', title: '一个非常非常长的会话标题用于验证截断省略与 title 属性', group: '昨天' },
  { id: 'g4', title: '主题令牌核对', group: '更早' },
]

const flat: FitAiConversation[] = [
  { id: 'f1', title: '产品规划讨论' },
  { id: 'f2', title: '接口联调记录' },
]

const suggestions: FitAiSuggestionItem[] = [
  { id: 's1', label: '总结要点' },
  { id: 's2', label: '翻译成英文', description: '保留专业术语' },
  { id: 's3', label: '润色文案', disabled: true },
  { id: 's4', label: '列出下一步行动项', description: '按优先级排序' },
]
</script>

<template>
  <div data-testid="gallery-a05">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Conversations 分组 × 置顶 × 选中 × 重命名 × 禁用</h2>
      <div class="gallery-a05-conversations">
        <FitAiConversations
          :items="grouped"
          model-value="g1"
          renameable
          data-testid="gallery-conversations-grouped"
        >
          <template #header>
            <span class="gallery-a05-header">历史会话</span>
          </template>
          <template #footer>
            <button type="button" class="gallery-a05-new">新建会话</button>
          </template>
        </FitAiConversations>
        <FitAiConversations
          :items="flat"
          model-value="f2"
          disabled
          data-testid="gallery-conversations-disabled"
        />
        <FitAiConversations :items="[]" data-testid="gallery-conversations-empty">
          <template #empty>
            <span class="gallery-a05-empty">暂无历史会话</span>
          </template>
        </FitAiConversations>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Welcome 默认 × 插槽 × 推荐入口</h2>
      <div class="gallery-a05-welcome">
        <div class="gallery-a05-panel">
          <FitAiWelcome data-testid="gallery-welcome-basic" />
        </div>
        <div class="gallery-a05-panel">
          <FitAiWelcome data-testid="gallery-welcome-slots">
            <template #icon>
              <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                <path
                  d="M10 12h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H24l-8 6v-6h-6a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M16 21h16M16 27h10"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                />
              </svg>
            </template>
            <template #title>今天想聊些什么？</template>
            <template #description>选择一个推荐操作，或直接输入你的问题开始对话。</template>
            <FitAiSuggestion
              :items="suggestions.slice(0, 2)"
              label="欢迎推荐操作"
              data-testid="gallery-welcome-suggestion"
            />
          </FitAiWelcome>
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Suggestion 尺寸 × 禁用 × 自定义插槽 × 空态</h2>
      <div class="gallery-a05-suggestions">
        <FitAiSuggestion :items="suggestions" data-testid="gallery-suggestion-md" />
        <FitAiSuggestion
          :items="suggestions"
          size="sm"
          label="画廊小尺寸推荐"
          data-testid="gallery-suggestion-sm"
        />
        <FitAiSuggestion
          :items="suggestions.slice(0, 2)"
          size="lg"
          label="画廊大尺寸推荐"
          data-testid="gallery-suggestion-lg"
        />
        <FitAiSuggestion
          :items="suggestions"
          label="画廊自定义推荐"
          data-testid="gallery-suggestion-custom"
        >
          <template #item="{ item, index, disabled }">
            <span class="gallery-a05-index" aria-hidden="true">{{ index + 1 }}</span>
            <span class="gallery-a05-label">{{ item.label }}</span>
            <span v-if="item.description" class="gallery-a05-desc">{{ item.description }}</span>
            <span v-if="disabled" class="gallery-a05-tag">禁用</span>
          </template>
        </FitAiSuggestion>
        <FitAiSuggestion :items="[]" label="画廊空推荐" data-testid="gallery-suggestion-empty">
          <template #empty>
            <span class="gallery-a05-empty">暂无推荐操作</span>
          </template>
        </FitAiSuggestion>
      </div>
    </section>
  </div>
</template>

<style>
.gallery-a05-conversations,
.gallery-a05-suggestions {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: start;
}
.gallery-a05-welcome {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--fit-space-12);
  align-items: start;
}
.gallery-a05-panel {
  min-width: 0;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.gallery-a05-header {
  color: var(--fit-color-text-primary);
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}
.gallery-a05-new {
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
.gallery-a05-empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.gallery-a05-suggestions [data-testid='gallery-suggestion-custom'] .fit-ai-suggestion__item {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
.gallery-a05-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--fit-icon-size-20);
  height: var(--fit-icon-size-20);
  border-radius: var(--fit-radius-pill);
  background: color-mix(in srgb, var(--fit-color-primary) 12%, var(--fit-color-bg-surface));
  color: var(--fit-color-primary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-medium);
}
.gallery-a05-label {
  color: var(--fit-color-text-primary);
  font-weight: var(--fit-font-weight-medium);
}
.gallery-a05-desc {
  flex-basis: 100%;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.gallery-a05-tag {
  padding: 0 var(--fit-space-8);
  border-radius: var(--fit-radius-pill);
  background: color-mix(in srgb, var(--fit-color-danger) 12%, var(--fit-color-bg-surface));
  color: var(--fit-color-danger);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
