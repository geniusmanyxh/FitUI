<script setup lang="ts" vapor>
// C03 分片：Card / Empty / Skeleton / SkeletonItem / Result 展示矩阵（ADR-004 第 2 节）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
// 单根容器供 visual 按 locator 截图，避免整页基准随其他分片漂移。
import { ref } from 'vue'
import {
  FitButton,
  FitCard,
  FitEmpty,
  FitResult,
  FitSkeleton,
  FitSkeletonItem,
} from '@geniusmanyxh/fit-ui'
import { searchIcon } from '../../../../../packages/icons/src/icons/search'

const cardClicks = ref(0)
const skeletonLoading = ref(true)

const shadows = ['always', 'hover', 'never'] as const
const statuses = ['success', 'warning', 'danger', 'info'] as const
const itemVariants = ['text', 'h1', 'h3', 'p', 'caption', 'button', 'circle', 'rect'] as const
</script>

<template>
  <div data-testid="c03-sections">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Card 阴影时机 / hover 抬升 / 完整插槽</h2>
      <div class="fit-gallery__row c03-gallery__cards">
        <FitCard
          v-for="s in shadows"
          :key="s"
          :shadow="s"
          :header="`shadow=${s}`"
          class="c03-gallery__card"
          :data-testid="`c03-card-${s}`"
        >
          内容区
        </FitCard>
        <FitCard
          header="hoverable"
          shadow="hover"
          hoverable
          class="c03-gallery__card"
          data-testid="c03-card-hoverable"
          @click="cardClicks++"
        >
          点击次数：{{ cardClicks }}
        </FitCard>
        <FitCard shadow="never" class="c03-gallery__card" data-testid="c03-card-slots">
          <template #cover>
            <svg viewBox="0 0 240 64" aria-hidden="true" class="c03-gallery__cover">
              <rect width="240" height="64" fill="currentColor" opacity="0.12" />
              <circle cx="120" cy="32" r="16" fill="currentColor" opacity="0.3" />
            </svg>
          </template>
          <template #header>插槽标题</template>
          <template #extra>
            <FitButton size="sm" variant="ghost" data-testid="c03-card-extra">更多</FitButton>
          </template>
          封面 / 标题 / 额外操作 / 底部齐备。
          <template #footer>
            <FitButton size="sm" color="primary" variant="soft">操作</FitButton>
          </template>
        </FitCard>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Empty 默认 / 自定义描述与尺寸 / 插槽</h2>
      <div class="fit-gallery__row c03-gallery__empties">
        <FitEmpty data-testid="c03-empty-default" class="c03-gallery__empty" />
        <FitEmpty
          description="没有找到相关内容"
          :image-size="72"
          data-testid="c03-empty-custom-size"
          class="c03-gallery__empty"
        />
        <FitEmpty data-testid="c03-empty-slots" class="c03-gallery__empty">
          <template #image>
            <svg
              viewBox="0 0 48 48"
              width="64"
              height="64"
              aria-hidden="true"
              class="c03-gallery__search"
            >
              <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="21" cy="21" r="12" />
                <path d="M30 30 L40 40" />
              </g>
            </svg>
          </template>
          <template #description>换个关键词试试</template>
          <FitButton color="primary" variant="soft" size="sm">重新搜索</FitButton>
        </FitEmpty>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Skeleton 形态 / 加载切换</h2>
      <div class="fit-gallery__row">
        <FitButton
          size="sm"
          color="primary"
          variant="soft"
          data-testid="c03-skeleton-toggle"
          @click="skeletonLoading = !skeletonLoading"
        >
          {{ skeletonLoading ? '加载完成' : '重新加载' }}
        </FitButton>
      </div>
      <div class="fit-gallery__row c03-gallery__skeletons">
        <div class="c03-gallery__skeleton">
          <FitSkeleton :loading="skeletonLoading" :rows="3" data-testid="c03-skeleton-target">
            实际内容：加载完成后骨架让位，aria-live 通知屏幕阅读器。
          </FitSkeleton>
        </div>
        <div class="c03-gallery__skeleton">
          <FitSkeleton type="image" avatar data-testid="c03-skeleton-image" />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">SkeletonItem 变体与尺寸</h2>
      <div class="fit-gallery__row c03-gallery__items">
        <FitSkeletonItem
          v-for="v in itemVariants"
          :key="v"
          :variant="v"
          :width="v === 'rect' ? 120 : undefined"
          :height="v === 'rect' ? 48 : undefined"
          :class="`c03-gallery__item c03-gallery__item--${v}`"
          :data-testid="`c03-item-${v}`"
        />
        <FitSkeletonItem variant="text" :width="120" :height="40" data-testid="c03-item-sized" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Result 四状态 / 操作与内容插槽</h2>
      <div class="fit-gallery__row c03-gallery__results">
        <FitResult
          v-for="s in statuses"
          :key="s"
          :status="s"
          :title="`状态 ${s}`"
          :sub-title="`status=${s}`"
          class="c03-gallery__result"
          :data-testid="`c03-result-${s}`"
        />
      </div>
      <FitResult
        status="danger"
        title="提交失败"
        sub-title="请核对信息后重新提交。"
        :icon="searchIcon"
        data-testid="c03-result-custom"
      >
        <template #extra>
          <FitButton color="primary" variant="solid" size="sm">重新提交</FitButton>
        </template>
        错误码：E1024 · 字段「金额」超出限额
      </FitResult>
    </section>
  </div>
</template>

<style>
.c03-gallery__cards {
  align-items: stretch;
}
.c03-gallery__card {
  width: 240px;
}
.c03-gallery__cover {
  display: block;
  width: 100%;
  color: var(--fit-color-primary);
}
.c03-gallery__empties {
  align-items: flex-start;
}
.c03-gallery__empty {
  width: 240px;
}
.c03-gallery__search {
  color: var(--fit-color-primary);
}
.c03-gallery__skeletons {
  align-items: flex-start;
  margin-top: var(--fit-space-12);
}
.c03-gallery__skeleton {
  width: 320px;
}
.c03-gallery__items {
  align-items: center;
}
.c03-gallery__item--text,
.c03-gallery__item--h1,
.c03-gallery__item--h3,
.c03-gallery__item--p,
.c03-gallery__item--caption {
  width: 120px;
}
.c03-gallery__results {
  align-items: stretch;
}
.c03-gallery__result {
  width: 240px;
}
</style>
