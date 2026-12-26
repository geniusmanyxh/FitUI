<script setup lang="ts" vapor>
// C06 分片：Dialog / Drawer 内联打开态 + Loading 双形态。
// 主题由外层 app.vue 的 main[data-fit-theme] 驱动；inline 浮层不绑 teleportProps，继承 DOM 主题。
// 单根包裹（data-testid=gallery-c06）供视觉基准按 locator 截图。
import { FitDialog, FitDrawer, FitLoading, vLoading } from '@geniusmanyxh/fit-ui'
</script>

<template>
  <div data-testid="gallery-c06">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Dialog 内联打开态</h2>
      <div class="c06-stage">
        <FitDialog
          :open="true"
          :teleport="false"
          :lock-scroll="false"
          center
          title="内联对话框"
          width="320px"
          data-testid="gallery-dialog"
        >
          <p class="c06-stage__text">遮罩 / 面板 / 底部按钮（内联展示，不锁滚动不抢焦点）。</p>
        </FitDialog>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Drawer 内联打开态</h2>
      <div class="c06-stage">
        <FitDrawer
          :open="true"
          :teleport="false"
          :lock-scroll="false"
          position="right"
          size="sm"
          title="内联抽屉"
          show-footer
          data-testid="gallery-drawer"
        >
          <p class="c06-stage__text">右侧贴边滑出面板与底部关闭按钮。</p>
        </FitDrawer>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Loading 双形态</h2>
      <div class="fit-gallery__row">
        <FitLoading type="spin" text="spin" data-testid="gallery-loading-spin" />
        <FitLoading type="pulse" text="pulse" data-testid="gallery-loading-pulse" />
        <FitLoading type="dots" text="dots" data-testid="gallery-loading-dots" />
        <FitLoading size="sm" />
        <FitLoading size="lg" />
      </div>
      <div class="fit-gallery__row">
        <FitLoading text="覆盖容器" data-testid="gallery-loading-cover">
          <div class="c06-cover__content">覆盖容器业务内容</div>
        </FitLoading>
        <div v-loading class="c06-cover" data-testid="gallery-loading-directive">
          <div class="c06-cover__content">v-loading 指令宿主</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style>
.c06-stage {
  position: relative;
  height: 280px;
  overflow: hidden;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
.c06-stage__text {
  margin: 0;
}
.c06-cover {
  position: relative;
}
.c06-cover__content {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 240px;
  height: 120px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
}
</style>
