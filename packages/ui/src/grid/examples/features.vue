<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitGrid, FitGridItem } from '../index'

const colItems = ['一', '二', '三', '四', '五', '六']
const spanItems = ['A', 'B', 'C']
const gapItems = ['1', '2', '3', '4']
</script>

<template>
  <FitConfigProvider>
    <div class="grid-features" data-testid="grid-features">
      <section class="grid-features__section">
        <h3 class="grid-features__title">响应式列数（base 1 / sm 2 / md 3 / lg 4 / xl 6）</h3>
        <FitGrid
          :cols="{ base: 1, sm: 2, md: 3, lg: 4, xl: 6 }"
          gap="sm"
          data-testid="grid-features-cols"
        >
          <FitGridItem v-for="item in colItems" :key="item" data-testid="grid-features-cols-item">
            <div class="grid-features__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-features__section">
        <h3 class="grid-features__title">响应式跨列（base 12 / md 6 / lg 4）</h3>
        <FitGrid :cols="12" gap="sm" data-testid="grid-features-span">
          <FitGridItem
            v-for="item in spanItems"
            :key="item"
            :span="{ base: 12, md: 6, lg: 4 }"
            data-testid="grid-features-span-item"
          >
            <div class="grid-features__cell">span {{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-features__section">
        <h3 class="grid-features__title">响应式偏移（base 0 / md 6）</h3>
        <FitGrid :cols="12" gap="sm" data-testid="grid-features-offset">
          <FitGridItem :span="{ base: 12, md: 6 }" data-testid="grid-features-offset-a">
            <div class="grid-features__cell">左半区（md 起 span 6）</div>
          </FitGridItem>
          <FitGridItem
            :span="{ base: 12, md: 6 }"
            :offset="{ base: 0, md: 6 }"
            data-testid="grid-features-offset-b"
          >
            <div class="grid-features__cell">右半区（md 起 offset 6）</div>
          </FitGridItem>
          <FitGridItem :span="4" :offset="4" data-testid="grid-features-offset-c">
            <div class="grid-features__cell">居中（span 4 / offset 4）</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-features__section">
        <h3 class="grid-features__title">间距（gap / rowGap / columnGap）</h3>
        <div class="grid-features__gaps">
          <div class="grid-features__gap-item">
            <span class="grid-features__caption">gap="sm"（8px）</span>
            <FitGrid :cols="2" gap="sm" data-testid="grid-features-gap-sm">
              <FitGridItem v-for="item in gapItems" :key="item">
                <div class="grid-features__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <div class="grid-features__gap-item">
            <span class="grid-features__caption">gap="lg"（16px）</span>
            <FitGrid :cols="2" gap="lg" data-testid="grid-features-gap-lg">
              <FitGridItem v-for="item in gapItems" :key="item">
                <div class="grid-features__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <div class="grid-features__gap-item">
            <span class="grid-features__caption">gap="sm" + rowGap="lg"</span>
            <FitGrid
              :cols="2"
              gap="sm"
              row-gap="lg"
              column-gap="sm"
              data-testid="grid-features-gap-mixed"
            >
              <FitGridItem v-for="item in gapItems" :key="item">
                <div class="grid-features__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <div class="grid-features__gap-item">
            <span class="grid-features__caption">:gap="20"（数值 20px）</span>
            <FitGrid :cols="2" :gap="20" data-testid="grid-features-gap-num">
              <FitGridItem v-for="item in gapItems" :key="item">
                <div class="grid-features__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <div class="grid-features__gap-item">
            <span class="grid-features__caption">:row-gap="24" :column-gap="8"</span>
            <FitGrid
              :cols="2"
              :row-gap="24"
              :column-gap="8"
              data-testid="grid-features-gap-num-mixed"
            >
              <FitGridItem v-for="item in gapItems" :key="item">
                <div class="grid-features__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </div>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.grid-features {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.grid-features__section {
  display: grid;
  gap: var(--fit-space-8);
}
.grid-features__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.grid-features__cell {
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
.grid-features__gaps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--fit-space-16);
}
.grid-features__gap-item {
  display: grid;
  gap: var(--fit-space-4);
  align-content: start;
}
.grid-features__caption {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
