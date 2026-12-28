<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitConfigProvider } from '../../config-provider'
import { FitSpace } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  direction = 'horizontal',
  size = 'md',
  wrap = false,
  align = '',
  justify = 'start',
  split = '',
  block = false,
} = defineProps<{
  direction?: 'horizontal' | 'vertical'
  size?: 'sm' | 'md' | 'lg'
  wrap?: boolean
  align?: '' | 'start' | 'center' | 'end' | 'baseline' | 'stretch'
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
  split?: string
  block?: boolean
}>()
</script>

<template>
  <FitConfigProvider>
    <div class="space-basic" data-testid="space-basic-example">
      <section class="space-basic__section">
        <h3 class="space-basic__title">水平间距（可实时调试）</h3>
        <FitSpace
          :direction="direction"
          :size="size"
          :wrap="wrap"
          :align="align || undefined"
          :justify="justify"
          :split="split || undefined"
          :block="block"
          data-testid="space-basic"
        >
          <FitButton>按钮一</FitButton>
          <FitButton>按钮二</FitButton>
          <FitButton>按钮三</FitButton>
        </FitSpace>
      </section>
      <section class="space-basic__section">
        <h3 class="space-basic__title">垂直间距</h3>
        <FitSpace direction="vertical" size="sm" data-testid="space-basic-vertical">
          <FitButton>垂直一</FitButton>
          <FitButton>垂直二</FitButton>
          <FitButton>垂直三</FitButton>
        </FitSpace>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.space-basic {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.space-basic__section {
  display: grid;
  gap: var(--fit-space-8);
}
.space-basic__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
</style>
