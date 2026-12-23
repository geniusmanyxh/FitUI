<script setup lang="ts" vapor>
// C02 分片：Tag / Badge / Avatar / Progress 展示矩阵（ADR-004 第 2 节）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
import { ref } from 'vue'
import { FitAvatar, FitBadge, FitProgress, FitTag } from '@geniusmanyxh/fit-ui'
import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'
// pnpm 严格隔离：经相对路径按需消费单图标模块（与 c01 同策略，禁全量导入）。
import { userIcon } from '../../../../../packages/icons/src/icons/user'
import { checkIcon } from '../../../../../packages/icons/src/icons/check'

const colors: FitColor[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info']
const variants: FitVariant[] = ['solid', 'outline', 'soft', 'ghost', 'text']
const sizes: FitSize[] = ['sm', 'md', 'lg']

const tags = ref(['标签一', '标签二', '标签三'])
function removeTag(index: number) {
  tags.value.splice(index, 1)
}
const tagClicks = ref(0)

const badgeCount = ref(10)

// 成功头像用内联 data URI（确定性、零网络依赖）
const avatarSrc = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0f766e"/><circle cx="20" cy="15" r="7" fill="#ffffff"/><path d="M6 36c2-8 8-11 14-11s12 3 14 11z" fill="#ffffff"/></svg>',
)}`

const percentage = ref(40)
</script>

<template>
  <section class="fit-gallery__section" data-testid="gallery-c02-section-tag">
    <h2 class="fit-gallery__section-title">Tag 变体 × 语义色 / 尺寸 / 状态</h2>
    <div v-for="variant in variants" :key="variant" class="fit-gallery__row">
      <span class="fit-gallery__label">{{ variant }}</span>
      <FitTag
        v-for="color in colors"
        :key="color"
        :variant="variant"
        :color="color"
        :label="color"
      />
    </div>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">size</span>
      <FitTag
        v-for="s in sizes"
        :key="s"
        :size="s"
        color="primary"
        :label="s"
        :data-testid="`gallery-c02-tag-size-${s}`"
      />
      <FitTag round color="success" label="round" />
      <FitTag hit variant="outline" color="warning" label="hit" />
      <FitTag custom-color="#409eff" label="custom" />
      <FitTag color="success" variant="outline" label="icon">
        <template #icon>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 13l4 4L19 7"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </template>
      </FitTag>
    </div>
    <div class="fit-gallery__row" data-testid="gallery-c02-tags">
      <span class="fit-gallery__label">closable</span>
      <FitTag
        v-for="(tag, index) in tags"
        :key="tag"
        closable
        color="primary"
        variant="soft"
        :label="tag"
        data-testid="gallery-c02-tag"
        @close="removeTag(index)"
      />
      <FitTag
        closable
        disabled
        color="danger"
        label="禁用"
        data-testid="gallery-c02-tag-disabled"
      />
      <FitTag
        color="info"
        variant="outline"
        data-testid="gallery-c02-tag-click"
        @click="tagClicks++"
      >
        点击次数：{{ tagClicks }}
      </FitTag>
    </div>
  </section>

  <section class="fit-gallery__section" data-testid="gallery-c02-section-badge">
    <h2 class="fit-gallery__section-title">Badge 数值 / 溢出 / 小红点 / 包裹模式</h2>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">colors</span>
      <FitBadge v-for="color in colors" :key="color" :value="6" :color="color" />
    </div>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">wrap</span>
      <FitBadge :value="badgeCount" data-testid="gallery-c02-badge">
        <FitTag color="neutral" variant="outline" label="消息" />
      </FitBadge>
      <FitBadge :value="badgeCount" :max="10" color="warning" data-testid="gallery-c02-badge-max">
        <FitTag color="neutral" variant="outline" label="上限 10" />
      </FitBadge>
      <FitBadge is-dot data-testid="gallery-c02-badge-dot">
        <FitTag color="neutral" variant="outline" label="小红点" />
      </FitBadge>
      <FitBadge value="new" color="success">
        <FitTag color="neutral" variant="outline" label="字符串" />
      </FitBadge>
      <FitBadge :value="0" color="info" />
      <button
        type="button"
        class="fit-gallery__c02-btn"
        data-testid="gallery-c02-badge-add"
        @click="badgeCount += 90"
      >
        +90
      </button>
    </div>
  </section>

  <section class="fit-gallery__section" data-testid="gallery-c02-section-avatar">
    <h2 class="fit-gallery__section-title">Avatar 图片 / 图标 / 文字回退链</h2>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">size</span>
      <FitAvatar
        v-for="s in sizes"
        :key="s"
        :size="s"
        :src="avatarSrc"
        alt="示例用户头像"
        :data-testid="`gallery-c02-avatar-${s}`"
      />
      <FitAvatar
        :size="64"
        :src="avatarSrc"
        alt="大号用户头像"
        data-testid="gallery-c02-avatar-img"
      />
      <FitAvatar shape="square" text="方" />
      <FitAvatar :size="48" text="文字" />
    </div>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">fallback</span>
      <FitAvatar
        src="/c02-broken-avatar.png"
        :icon="userIcon"
        :size="48"
        data-testid="gallery-c02-avatar-icon-fallback"
      />
      <FitAvatar
        src="/c02-broken-avatar.png"
        text="回退"
        :size="48"
        data-testid="gallery-c02-avatar-fallback"
      />
      <FitAvatar :icon="checkIcon" :size="40" />
      <FitAvatar :size="40">槽</FitAvatar>
    </div>
  </section>

  <section class="fit-gallery__section" data-testid="gallery-c02-section-progress">
    <h2 class="fit-gallery__section-title">Progress 线形 / 环形 / 仪表盘 / 状态</h2>
    <div class="fit-gallery__block">
      <FitProgress
        :percentage="percentage"
        aria-label="任务进度"
        data-testid="gallery-c02-progress"
      />
    </div>
    <div class="fit-gallery__row">
      <button
        type="button"
        class="fit-gallery__c02-btn"
        data-testid="gallery-c02-progress-sub"
        @click="percentage = Math.max(0, percentage - 10)"
      >
        -10
      </button>
      <button
        type="button"
        class="fit-gallery__c02-btn"
        data-testid="gallery-c02-progress-add"
        @click="percentage = Math.min(100, percentage + 10)"
      >
        +10
      </button>
    </div>
    <div class="fit-gallery__block">
      <FitProgress :percentage="100" status="success" aria-label="成功进度" />
    </div>
    <div class="fit-gallery__block">
      <FitProgress :percentage="60" status="warning" aria-label="警告进度" />
    </div>
    <div class="fit-gallery__block">
      <FitProgress :percentage="30" status="exception" aria-label="异常进度" />
    </div>
    <div class="fit-gallery__block">
      <FitProgress :percentage="50" text-inside :stroke-width="18" aria-label="内部文本进度" />
    </div>
    <div class="fit-gallery__block">
      <FitProgress :percentage="60" striped striped-flow :stroke-width="14" aria-label="条纹进度" />
    </div>
    <div class="fit-gallery__block">
      <FitProgress indeterminate aria-label="加载中进度" />
    </div>
    <div class="fit-gallery__row">
      <span class="fit-gallery__label">circle</span>
      <FitProgress type="circle" :percentage="70" aria-label="环形进度" />
      <FitProgress
        type="circle"
        :percentage="100"
        status="success"
        :width="100"
        aria-label="完成进度"
      />
      <FitProgress type="dashboard" :percentage="60" status="warning" aria-label="仪表盘进度" />
      <FitProgress type="circle" indeterminate :width="80" aria-label="环形加载进度" />
    </div>
  </section>
</template>

<style>
/* C02 分片局部：原生小按钮（共享 .fit-gallery__* 由 app.vue 提供，禁改） */
.fit-gallery__c02-btn {
  padding: var(--fit-space-4) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-aux);
  cursor: pointer;
}
</style>
