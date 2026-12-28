<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitGrid, FitGridItem } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  cols = 3,
  gap = 'md',
  span = 1,
} = defineProps<{
  cols?: number
  gap?: 'sm' | 'md' | 'lg'
  span?: number
}>()

const items = ['一', '二', '三', '四', '五', '六']
const gapItems = ['甲', '乙', '丙', '丁', '戊', '己']
</script>

<template>
  <FitConfigProvider>
    <div class="grid-basic" data-testid="grid-basic-example">
      <section class="grid-basic__section">
        <h3 class="grid-basic__title">基础栅格（可实时调试）</h3>
        <FitGrid :cols="cols" :gap="gap" data-testid="grid-basic">
          <FitGridItem v-for="item in items" :key="item" :span="span" data-testid="grid-basic-item">
            <div class="grid-basic__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-basic__section">
        <h3 class="grid-basic__title">跨列（12 列栅格）</h3>
        <FitGrid :cols="12" gap="sm" data-testid="grid-basic-span">
          <FitGridItem :span="12" data-testid="grid-basic-span-12">
            <div class="grid-basic__cell grid-basic__cell--primary">span 12</div>
          </FitGridItem>
          <FitGridItem :span="6" data-testid="grid-basic-span-6-a">
            <div class="grid-basic__cell">span 6</div>
          </FitGridItem>
          <FitGridItem :span="6" data-testid="grid-basic-span-6-b">
            <div class="grid-basic__cell">span 6</div>
          </FitGridItem>
          <FitGridItem :span="4" data-testid="grid-basic-span-4-a">
            <div class="grid-basic__cell">span 4</div>
          </FitGridItem>
          <FitGridItem :span="4" data-testid="grid-basic-span-4-b">
            <div class="grid-basic__cell">span 4</div>
          </FitGridItem>
          <FitGridItem :span="4" data-testid="grid-basic-span-4-c">
            <div class="grid-basic__cell">span 4</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-basic__section">
        <h3 class="grid-basic__title">偏移（offset）</h3>
        <FitGrid :cols="12" gap="sm" data-testid="grid-basic-offset">
          <FitGridItem :span="4" data-testid="grid-basic-offset-0">
            <div class="grid-basic__cell">span 4</div>
          </FitGridItem>
          <FitGridItem :span="4" :offset="4" data-testid="grid-basic-offset-4">
            <div class="grid-basic__cell">span 4 / offset 4</div>
          </FitGridItem>
          <FitGridItem :span="4" :offset="8" data-testid="grid-basic-offset-8">
            <div class="grid-basic__cell">span 4 / offset 8</div>
          </FitGridItem>
          <FitGridItem :span="6" :offset="3" data-testid="grid-basic-offset-center">
            <div class="grid-basic__cell">span 6 / offset 3</div>
          </FitGridItem>
          <FitGridItem :span="6" :offset="6" data-testid="grid-basic-offset-end">
            <div class="grid-basic__cell">span 6 / offset 6</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-basic__section">
        <h3 class="grid-basic__title">行间距与列间距</h3>
        <FitGrid :cols="3" gap="sm" row-gap="lg" column-gap="sm" data-testid="grid-basic-gap">
          <FitGridItem v-for="item in gapItems" :key="item">
            <div class="grid-basic__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
        <FitGrid :cols="3" :gap="20" data-testid="grid-basic-gap-num">
          <FitGridItem v-for="item in gapItems" :key="item">
            <div class="grid-basic__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.grid-basic {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.grid-basic__section {
  display: grid;
  gap: var(--fit-space-8);
}
.grid-basic__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.grid-basic__cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--fit-space-40);
  padding: var(--fit-space-8) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  text-align: center;
}
.grid-basic__cell--primary {
  border-color: var(--fit-color-primary);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  font-weight: var(--fit-font-weight-semibold);
}
</style>
