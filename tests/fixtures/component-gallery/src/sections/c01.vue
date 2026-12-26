<script setup lang="ts" vapor>
// C01 分片：Button / ButtonGroup / Icon / Divider 展示矩阵（ADR-004 第 2 节）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
import { ref } from 'vue'
import { FitButton, FitButtonGroup, FitDivider, FitIcon, registerIcons } from '@geniusmanyxh/fit-ui'
import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'
// pnpm 严格隔离：画廊未声明 @fit-internal/icons 依赖（锁文件冻结），
// 与单测同策略经相对路径按需消费单图标模块，禁止全量导入。
import { checkIcon } from '../../../../../packages/icons/src/icons/check'
import { closeIcon } from '../../../../../packages/icons/src/icons/close'
import { searchIcon } from '../../../../../packages/icons/src/icons/search'
import { plusIcon } from '../../../../../packages/icons/src/icons/plus'
import { minusIcon } from '../../../../../packages/icons/src/icons/minus'
import { downloadIcon } from '../../../../../packages/icons/src/icons/download'
import { trashIcon } from '../../../../../packages/icons/src/icons/trash'
import { editIcon } from '../../../../../packages/icons/src/icons/edit'
import { settingsIcon } from '../../../../../packages/icons/src/icons/settings'
import { userIcon } from '../../../../../packages/icons/src/icons/user'
import { arrowLeftIcon } from '../../../../../packages/icons/src/icons/arrow-left'
import { arrowRightIcon } from '../../../../../packages/icons/src/icons/arrow-right'

registerIcons({ search: searchIcon })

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
</template>
