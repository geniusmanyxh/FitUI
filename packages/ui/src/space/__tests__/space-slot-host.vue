<script setup lang="ts" vapor>
import FitButton from '../../button/button.vue'
import FitSpace from '../space.vue'
</script>

<template>
  <div>
    <FitSpace split="/" data-testid="multi">
      <span class="item-a">A</span>
      <span class="item-b">B</span>
      <span class="item-c">C</span>
    </FitSpace>
    <FitSpace split="·" data-testid="text-mixed"
      >文本一<span class="item-x">X</span>文本二</FitSpace
    >
    <FitSpace split="/" data-testid="empty" />
    <FitSpace split="/" data-testid="single"><span class="only">唯一</span></FitSpace>
    <FitSpace data-testid="split-slot">
      <template #split><span class="custom-split">~</span></template>
      <span class="item-a">A</span>
      <span class="item-b">B</span>
    </FitSpace>
    <FitSpace split="-" data-testid="component">
      <FitButton size="sm">按钮一</FitButton>
      <FitButton size="sm">按钮二</FitButton>
    </FitSpace>
  </div>
</template>
