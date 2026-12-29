<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitTag } from '../../tag'
import { FitSpace } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="space-features" data-testid="space-features">
      <section class="space-features__section">
        <h3 class="space-features__title">间距尺寸（sm / md / lg / 数值）</h3>
        <div class="space-features__rows">
          <FitSpace size="sm" data-testid="space-features-size-sm">
            <FitTag color="primary" variant="soft">sm</FitTag>
            <FitTag color="primary" variant="soft">8px</FitTag>
            <FitTag color="primary" variant="soft">间距</FitTag>
          </FitSpace>
          <FitSpace size="md" data-testid="space-features-size-md">
            <FitTag color="primary" variant="soft">md</FitTag>
            <FitTag color="primary" variant="soft">12px</FitTag>
            <FitTag color="primary" variant="soft">间距</FitTag>
          </FitSpace>
          <FitSpace size="lg" data-testid="space-features-size-lg">
            <FitTag color="primary" variant="soft">lg</FitTag>
            <FitTag color="primary" variant="soft">16px</FitTag>
            <FitTag color="primary" variant="soft">间距</FitTag>
          </FitSpace>
          <FitSpace :size="24" data-testid="space-features-size-num">
            <FitTag color="primary" variant="soft">数值</FitTag>
            <FitTag color="primary" variant="soft">24px</FitTag>
            <FitTag color="primary" variant="soft">间距</FitTag>
          </FitSpace>
        </div>
      </section>

      <section class="space-features__section">
        <h3 class="space-features__title">换行（wrap）</h3>
        <div class="space-features__narrow">
          <FitSpace wrap size="sm" data-testid="space-features-wrap">
            <FitTag color="primary" variant="soft">标签一</FitTag>
            <FitTag color="primary" variant="soft">标签二</FitTag>
            <FitTag color="primary" variant="soft">标签三</FitTag>
            <FitTag color="primary" variant="soft">标签四</FitTag>
            <FitTag color="primary" variant="soft">标签五</FitTag>
            <FitTag color="primary" variant="soft">标签六</FitTag>
          </FitSpace>
        </div>
      </section>

      <section class="space-features__section">
        <h3 class="space-features__title">交叉轴对齐（align）</h3>
        <div class="space-features__rows">
          <div class="space-features__align-row">
            <span class="space-features__label">start</span>
            <FitSpace align="start" size="sm" data-testid="space-features-align-start">
              <span class="space-features__box space-features__box--sm">A</span>
              <span class="space-features__box space-features__box--lg">B</span>
              <span class="space-features__box space-features__box--md">C</span>
            </FitSpace>
          </div>
          <div class="space-features__align-row">
            <span class="space-features__label">center</span>
            <FitSpace align="center" size="sm" data-testid="space-features-align-center">
              <span class="space-features__box space-features__box--sm">A</span>
              <span class="space-features__box space-features__box--lg">B</span>
              <span class="space-features__box space-features__box--md">C</span>
            </FitSpace>
          </div>
          <div class="space-features__align-row">
            <span class="space-features__label">end</span>
            <FitSpace align="end" size="sm" data-testid="space-features-align-end">
              <span class="space-features__box space-features__box--sm">A</span>
              <span class="space-features__box space-features__box--lg">B</span>
              <span class="space-features__box space-features__box--md">C</span>
            </FitSpace>
          </div>
          <div class="space-features__align-row">
            <span class="space-features__label">baseline</span>
            <FitSpace align="baseline" size="sm" data-testid="space-features-align-baseline">
              <span class="space-features__box space-features__box--sm">A</span>
              <span class="space-features__box space-features__box--lg">B</span>
              <span class="space-features__box space-features__box--md">C</span>
            </FitSpace>
          </div>
          <div class="space-features__align-row">
            <span class="space-features__label">stretch</span>
            <FitSpace align="stretch" size="sm" data-testid="space-features-align-stretch">
              <span class="space-features__box">A</span>
              <span class="space-features__box">B</span>
              <span class="space-features__box">C</span>
            </FitSpace>
          </div>
        </div>
      </section>

      <section class="space-features__section">
        <h3 class="space-features__title">主轴对齐（justify + block）</h3>
        <div class="space-features__rows">
          <div class="space-features__track">
            <FitSpace block justify="start" size="sm" data-testid="space-features-justify-start">
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
          <div class="space-features__track">
            <FitSpace block justify="center" size="sm" data-testid="space-features-justify-center">
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
          <div class="space-features__track">
            <FitSpace block justify="end" size="sm" data-testid="space-features-justify-end">
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
          <div class="space-features__track">
            <FitSpace
              block
              justify="between"
              size="sm"
              data-testid="space-features-justify-between"
            >
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
          <div class="space-features__track">
            <FitSpace block justify="around" size="sm" data-testid="space-features-justify-around">
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
          <div class="space-features__track">
            <FitSpace block justify="evenly" size="sm" data-testid="space-features-justify-evenly">
              <span class="space-features__box">1</span>
              <span class="space-features__box">2</span>
              <span class="space-features__box">3</span>
            </FitSpace>
          </div>
        </div>
      </section>

      <section class="space-features__section">
        <h3 class="space-features__title">分隔符（split / split 插槽）</h3>
        <div class="space-features__rows">
          <FitSpace split="/" size="sm" data-testid="space-features-split">
            <FitTag color="primary" variant="soft">首页</FitTag>
            <FitTag color="primary" variant="soft">组件</FitTag>
            <FitTag color="primary" variant="soft">间距</FitTag>
          </FitSpace>
          <FitSpace
            direction="vertical"
            split="·"
            size="sm"
            data-testid="space-features-split-vertical"
          >
            <FitTag color="primary" variant="soft">第一行</FitTag>
            <FitTag color="primary" variant="soft">第二行</FitTag>
            <FitTag color="primary" variant="soft">第三行</FitTag>
          </FitSpace>
          <FitSpace size="sm" data-testid="space-features-split-slot">
            <template #split>
              <span class="space-features__custom-split">/</span>
            </template>
            <FitTag color="primary" variant="soft">自定义</FitTag>
            <FitTag color="primary" variant="soft">分隔符</FitTag>
            <FitTag color="primary" variant="soft">插槽</FitTag>
          </FitSpace>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.space-features {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.space-features__section {
  display: grid;
  gap: var(--fit-space-8);
}
.space-features__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.space-features__rows {
  display: grid;
  gap: var(--fit-space-12);
  justify-items: start;
}
.space-features__narrow {
  max-width: 220px;
}
.space-features__align-row {
  display: flex;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
.space-features__label {
  flex: none;
  width: 64px;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.space-features__box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--fit-space-8) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.space-features__box--sm {
  padding: var(--fit-space-4) var(--fit-space-8);
}
.space-features__box--md {
  padding: var(--fit-space-8) var(--fit-space-12);
}
.space-features__box--lg {
  padding: var(--fit-space-12) var(--fit-space-16);
}
.space-features__track {
  width: 260px;
  max-width: 100%;
  padding: var(--fit-space-8);
  border: var(--fit-border-width) dashed var(--fit-color-border);
  border-radius: var(--fit-radius-sm);
}
.space-features__custom-split {
  color: var(--fit-color-primary);
  font-weight: var(--fit-font-weight-semibold);
}
</style>
