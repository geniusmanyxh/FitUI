<script setup lang="ts" vapor>
import { FitTag } from '../index'
import type { FitSize, FitVariant } from '@geniusmanyxh/fit-ui'

const variants: FitVariant[] = ['solid', 'outline', 'soft', 'ghost', 'text']
const sizes: FitSize[] = ['sm', 'md', 'lg']
</script>

<template>
  <div class="tag-variants-example">
    <div class="tag-variants-example__row">
      <FitTag
        v-for="variant in variants"
        :key="variant"
        :variant="variant"
        color="primary"
        :label="variant"
      />
    </div>
    <div class="tag-variants-example__row">
      <FitTag v-for="size in sizes" :key="size" :size="size" color="info" :label="size" />
      <FitTag round color="success" label="圆角" />
      <FitTag hit variant="outline" color="warning" label="高亮边框" />
      <FitTag custom-color="#409eff" label="自定义色" />
    </div>
  </div>
</template>

<style>
.tag-variants-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
.tag-variants-example__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  align-items: center;
}
</style>
