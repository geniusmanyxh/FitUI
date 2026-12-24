<script setup lang="ts" vapor>
// C08 分片：Alert 矩阵 + Message/Notification 静态展示态。
// 主题由外层 app.vue 驱动；Message/Notification 此处为单条静态摆拍（不挂宿主，
// 队列/计时器/四象限行为由 playground 演示页 e2e 覆盖），保证视觉基准稳定。
import { FitAlert, FitMessage, FitNotification } from '@geniusmanyxh/fit-ui'

const types = ['success', 'warning', 'danger', 'info'] as const
</script>

<template>
  <div data-testid="gallery-c08">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Alert 语义 × 形态</h2>
      <div v-for="t in types" :key="t" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ t }}</span>
        <div class="c08-alert-cell">
          <FitAlert :type="t" :title="`${t} 提示`" show-icon :data-testid="`gallery-alert-${t}`" />
        </div>
        <div class="c08-alert-cell">
          <FitAlert
            :type="t"
            :title="`${t} 带描述`"
            description="描述文字支持较长的文本内容，可关闭。"
            show-icon
            closable
          />
        </div>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">plain</span>
        <div class="c08-alert-cell">
          <FitAlert type="info" title="无图标提示" />
        </div>
        <div class="c08-alert-cell">
          <FitAlert type="success" description="仅描述，无标题。" />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Message 静态展示</h2>
      <div v-for="t in types" :key="t" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ t }}</span>
        <FitMessage :type="t" :content="`${t} 消息`" :data-testid="`gallery-message-${t}`" />
        <FitMessage :type="t" content="可关闭消息" show-close />
        <FitMessage :type="t" content="合并计数" :count="3" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Notification 静态展示</h2>
      <div v-for="t in types" :key="t" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ t }}</span>
        <FitNotification
          :type="t"
          :title="`${t} 通知`"
          content="通知正文支持较长的文本内容。"
          :data-testid="`gallery-notification-${t}`"
        />
        <FitNotification :type="t" content="无标题通知" :count="2" />
      </div>
    </section>
  </div>
</template>

<style>
.c08-alert-cell {
  flex: 1 1 320px;
  max-width: 480px;
}
</style>
