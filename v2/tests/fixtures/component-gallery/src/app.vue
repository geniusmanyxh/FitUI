<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitButton, FitButtonGroup, FitDivider, FitIcon, registerIcons } from '@geniusmanyxh/fit-ui'
import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'
// pnpm 严格隔离：画廊未声明 @fit-internal/icons 依赖（锁文件冻结），
// 与单测同策略经相对路径按需消费单图标模块，禁止全量导入。
import { checkIcon } from '../../../../packages/icons/src/icons/check'
import { closeIcon } from '../../../../packages/icons/src/icons/close'
import { searchIcon } from '../../../../packages/icons/src/icons/search'
import { plusIcon } from '../../../../packages/icons/src/icons/plus'
import { minusIcon } from '../../../../packages/icons/src/icons/minus'
import { downloadIcon } from '../../../../packages/icons/src/icons/download'
import { trashIcon } from '../../../../packages/icons/src/icons/trash'
import { editIcon } from '../../../../packages/icons/src/icons/edit'
import { settingsIcon } from '../../../../packages/icons/src/icons/settings'
import { userIcon } from '../../../../packages/icons/src/icons/user'
import { arrowLeftIcon } from '../../../../packages/icons/src/icons/arrow-left'
import { arrowRightIcon } from '../../../../packages/icons/src/icons/arrow-right'

registerIcons({ search: searchIcon })

// 初始主题读 URL ?theme=（ADR-003 第 2/4 节），供视觉基准与 e2e 驱动
const initialTheme =
  new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light'
const theme = ref<'light' | 'dark'>(initialTheme)
function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

const clicks = ref(0)
const loading = ref(false)

const colors: FitColor[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info']
const variants: FitVariant[] = ['solid', 'outline', 'soft', 'ghost', 'text']
const sizes: FitSize[] = ['sm', 'md', 'lg']
const iconSizes = [14, 16, 20, 24] as const
const iconSet = [
  { name: 'check', icon: checkIcon },
  { name: 'close', icon: closeIcon },
  { name: 'search', icon: searchIcon },
  { name: 'plus', icon: plusIcon },
  { name: 'minus', icon: minusIcon },
  { name: 'download', icon: downloadIcon },
  { name: 'trash', icon: trashIcon },
  { name: 'edit', icon: editIcon },
  { name: 'settings', icon: settingsIcon },
  { name: 'user', icon: userIcon },
  { name: 'arrow-left', icon: arrowLeftIcon },
  { name: 'arrow-right', icon: arrowRightIcon },
]
</script>

<template>
  <main class="fit-gallery" :data-fit-theme="theme">
    <header class="fit-gallery__header">
      <h1 class="fit-gallery__title">FitUI 组件画廊</h1>
      <FitButton
        data-testid="gallery-theme-toggle"
        color="primary"
        variant="outline"
        @click="toggleTheme"
      >
        {{ theme === 'light' ? '切换暗色' : '切换亮色' }}
      </FitButton>
    </header>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Button 变体 × 语义色</h2>
      <div v-for="variant in variants" :key="variant" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ variant }}</span>
        <FitButton v-for="color in colors" :key="color" :variant="variant" :color="color">
          {{ color }}
        </FitButton>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Button 尺寸与图标插槽</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">size</span>
        <FitButton
          v-for="s in sizes"
          :key="s"
          :size="s"
          :data-testid="`gallery-size-${s}`"
          variant="solid"
          color="primary"
        >
          <template #icon><FitIcon :icon="plusIcon" /></template>
          {{ s }}
        </FitButton>
        <FitButton aria-label="下载" variant="outline">
          <template #icon><FitIcon :icon="downloadIcon" /></template>
        </FitButton>
        <FitButton dashed variant="outline">虚线边框</FitButton>
      </div>
      <div class="fit-gallery__block">
        <FitButton block variant="soft" color="primary">块级按钮</FitButton>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Button 交互状态</h2>
      <div class="fit-gallery__row">
        <FitButton data-testid="gallery-counter" color="primary" @click="clicks++">
          点击次数：{{ clicks }}
        </FitButton>
        <FitButton
          data-testid="gallery-disabled"
          variant="solid"
          color="primary"
          disabled
          @click="clicks++"
        >
          禁用
        </FitButton>
        <FitButton
          data-testid="gallery-loading-target"
          variant="solid"
          color="primary"
          :loading="loading"
          @click="clicks++"
        >
          提交
        </FitButton>
        <FitButton data-testid="gallery-loading-toggle" @click="loading = !loading">
          {{ loading ? '取消加载' : '触发加载' }}
        </FitButton>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">ButtonGroup 上下文继承</h2>
      <div class="fit-gallery__row">
        <FitButtonGroup size="sm" color="primary" variant="outline">
          <FitButton data-testid="gallery-group-sm">左</FitButton>
          <FitButton>中</FitButton>
          <FitButton data-testid="gallery-group-lg" size="lg">右</FitButton>
        </FitButtonGroup>
        <FitButtonGroup disabled variant="soft" color="danger">
          <FitButton>整组禁用</FitButton>
          <FitButton>确认</FitButton>
        </FitButtonGroup>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Icon 尺寸 / 可访问名称 / 注册表</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">size</span>
        <FitIcon
          v-for="s in iconSizes"
          :key="s"
          :icon="checkIcon"
          :size="s"
          :data-testid="`gallery-icon-${s}`"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">label</span>
        <FitIcon :icon="searchIcon" :size="20" label="搜索" data-testid="gallery-icon-labeled" />
        <FitIcon name="search" :size="20" label="注册表搜索" data-testid="gallery-icon-registry" />
        <span class="fit-gallery__primary-text">
          <FitIcon :icon="checkIcon" :size="20" />
          currentColor 继承
        </span>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">icon set</span>
        <FitIcon v-for="item in iconSet" :key="item.name" :icon="item.icon" :size="20" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Divider 方向 / 线型 / 文字位置</h2>
      <FitDivider />
      <FitDivider line-style="dashed">虚线居中</FitDivider>
      <FitDivider line-style="dotted" content-position="left">点线居左</FitDivider>
      <FitDivider content-position="right">实线居右</FitDivider>
      <p class="fit-gallery__inline">
        行内操作
        <FitDivider direction="vertical" />
        编辑
        <FitDivider direction="vertical" line-style="dashed" />
        删除
        <FitDivider direction="vertical" line-style="dotted" />
        更多
      </p>
    </section>
  </main>
</template>

<style>
.fit-gallery {
  box-sizing: border-box;
  min-height: 100vh;
  padding: var(--fit-space-32);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.fit-gallery__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-16);
}
.fit-gallery__title {
  margin: 0;
  font-size: var(--fit-font-size-page-title);
  line-height: var(--fit-line-height-page-title);
}
.fit-gallery__section {
  margin-top: var(--fit-space-24);
  padding: var(--fit-space-20);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.fit-gallery__section-title {
  margin: 0 0 var(--fit-space-16);
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.fit-gallery__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
}
.fit-gallery__row + .fit-gallery__row {
  margin-top: var(--fit-space-12);
}
.fit-gallery__label {
  flex: none;
  width: 64px;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
.fit-gallery__block {
  max-width: 320px;
  margin-top: var(--fit-space-12);
}
.fit-gallery__primary-text {
  display: inline-flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-primary);
}
.fit-gallery__inline {
  margin: var(--fit-space-16) 0 0;
}
</style>
