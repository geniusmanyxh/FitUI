<script setup lang="ts" vapor>
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import { MIGRATION_ITEMS, STYLE_CONTRACTS } from '../data/migration-comparison'
</script>

<template>
  <FitCard class="mig-card mig-compare" shadow="always" data-testid="mig-compare">
    <div class="mig-card__head">
      <div>
        <h2 class="mig-section-title">迁移对照：1.x → 2.0</h2>
        <p class="mig-section-desc">
          逐项列出组件前缀、导入路径、样式引入、属性与事件改名、Vapor 约束、Table 浅层响应式与主题
          Provider；内容与迁移指南及 RC.1 迁移核对保持一致。
        </p>
      </div>
      <span class="mig-chip" data-testid="mig-compare-count">
        共 {{ MIGRATION_ITEMS.length }} 项对照
      </span>
    </div>

    <div class="mig-style-contracts" data-testid="mig-style-contracts">
      <h3 class="mig-subtitle">样式引入方式（本应用实际演示）</h3>
      <div class="mig-style-contracts__grid">
        <article
          v-for="contract in STYLE_CONTRACTS"
          :key="contract.id"
          class="mig-style-card"
          :data-testid="`mig-style-${contract.id}`"
        >
          <div class="mig-style-card__head">
            <h4 class="mig-style-card__title">{{ contract.title }}</h4>
            <FitTag
              :label="contract.usedInApp ? '本应用已使用' : '参考写法'"
              :color="contract.usedInApp ? 'success' : 'neutral'"
              variant="soft"
              size="sm"
            />
          </div>
          <p class="mig-style-card__summary">{{ contract.summary }}</p>
          <pre class="mig-code" tabindex="0"><code>{{ contract.code }}</code></pre>
          <p class="mig-style-card__usage">{{ contract.usage }}</p>
        </article>
      </div>
    </div>

    <div class="mig-compare__list">
      <article
        v-for="item in MIGRATION_ITEMS"
        :key="item.id"
        class="mig-compare__item"
        :data-testid="`mig-item-${item.id}`"
      >
        <header class="mig-compare__header">
          <h3 class="mig-compare__title">{{ item.title }}</h3>
          <FitTag :label="item.category" color="info" variant="soft" size="sm" />
        </header>
        <p class="mig-compare__summary">{{ item.summary }}</p>
        <div class="mig-compare__codes">
          <div class="mig-code-block" :data-testid="`mig-old-${item.id}`">
            <span class="mig-code-block__label mig-code-block__label--old">1.x</span>
            <pre class="mig-code" tabindex="0"><code>{{ item.oldCode }}</code></pre>
          </div>
          <div class="mig-code-block" :data-testid="`mig-new-${item.id}`">
            <span class="mig-code-block__label mig-code-block__label--new">2.0</span>
            <pre class="mig-code" tabindex="0"><code>{{ item.newCode }}</code></pre>
          </div>
        </div>
        <ul class="mig-compare__changes" :data-testid="`mig-changes-${item.id}`">
          <li v-for="change in item.changes" :key="change">{{ change }}</li>
        </ul>
      </article>
    </div>
  </FitCard>
</template>

<style scoped>
.mig-style-contracts {
  margin-bottom: var(--fit-space-20);
}

.mig-style-contracts__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--fit-space-12);
}

.mig-style-card {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
  padding: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-elevated);
}

.mig-style-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-8);
}

.mig-style-card__title {
  margin: 0;
  font-size: var(--fit-text-body-size);
  line-height: var(--fit-text-body-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-style-card__summary,
.mig-style-card__usage {
  margin: 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-compare__list {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

.mig-compare__item {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  padding-top: var(--fit-space-16);
  border-top: var(--fit-border-width) solid var(--fit-color-border);
}

.mig-compare__item:first-child {
  padding-top: 0;
  border-top: none;
}

.mig-compare__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

.mig-compare__title {
  margin: 0;
  font-size: var(--fit-text-body-size);
  line-height: var(--fit-text-body-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-compare__summary {
  margin: 0;
  color: var(--fit-color-text-secondary);
}

.mig-compare__codes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--fit-space-12);
}

.mig-code-block {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  min-width: 0;
}

.mig-code-block__label {
  align-self: flex-start;
  padding: 0 var(--fit-space-8);
  border-radius: var(--fit-radius-pill);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-code-block__label--old {
  background: var(--fit-color-bg-elevated);
  color: var(--fit-color-text-secondary);
}

.mig-code-block__label--new {
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
}

.mig-compare__changes {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  margin: 0;
  padding-left: var(--fit-space-20);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

@media (max-width: 959px) {
  .mig-style-contracts__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .mig-compare__codes {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
