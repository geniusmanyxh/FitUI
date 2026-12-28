<script setup lang="ts" vapor>
import FitButton from '../../button/button.vue'
import FitGrid from '../grid.vue'
import FitGridItem from '../grid-item.vue'

const list = ['甲', '乙', '丙']
</script>

<template>
  <div>
    <FitGrid :cols="3" gap="sm" data-testid="multi">
      <FitGridItem data-testid="multi-a"><span class="item-a">A</span></FitGridItem>
      <FitGridItem data-testid="multi-b"><span class="item-b">B</span></FitGridItem>
      <FitGridItem data-testid="multi-c"><span class="item-c">C</span></FitGridItem>
    </FitGrid>
    <FitGrid :cols="2" data-testid="text-mixed">文本一<span class="item-x">X</span></FitGrid>
    <FitGrid :cols="3" data-testid="empty" />
    <FitGrid :cols="3" data-testid="single">
      <FitGridItem><span class="only">唯一</span></FitGridItem>
    </FitGrid>
    <FitGrid :cols="2" data-testid="nested">
      <FitGridItem data-testid="nested-outer">
        <FitGrid :cols="2" gap="sm" data-testid="nested-inner">
          <FitGridItem><span class="nested-a">A</span></FitGridItem>
          <FitGridItem><span class="nested-b">B</span></FitGridItem>
        </FitGrid>
      </FitGridItem>
      <FitGridItem><span class="nested-c">C</span></FitGridItem>
    </FitGrid>
    <FitGrid :cols="4" data-testid="vfor">
      <FitGridItem v-for="item in list" :key="item">
        <span class="vfor-item">{{ item }}</span>
      </FitGridItem>
    </FitGrid>
    <FitGrid :cols="2" data-testid="component">
      <FitGridItem><FitButton size="sm">按钮一</FitButton></FitGridItem>
      <FitGridItem><FitButton size="sm">按钮二</FitButton></FitGridItem>
    </FitGrid>
  </div>
</template>
