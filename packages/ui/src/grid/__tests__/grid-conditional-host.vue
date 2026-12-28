<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitGrid from '../grid.vue'
import FitGridItem from '../grid-item.vue'

const show = ref(true)
const items = ref(['甲', '乙', '丙'])
</script>

<template>
  <div>
    <button class="toggle" type="button" @click="show = !show">toggle</button>
    <FitGrid :cols="3" gap="sm" data-testid="conditional">
      <FitGridItem data-testid="cond-a"><span class="item-a">A</span></FitGridItem>
      <FitGridItem v-if="show" data-testid="cond-b"><span class="item-b">B</span></FitGridItem>
      <FitGridItem data-testid="cond-c"><span class="item-c">C</span></FitGridItem>
    </FitGrid>
    <FitGrid :cols="4" data-testid="vfor">
      <FitGridItem v-for="item in items" :key="item">
        <span class="vfor-item">{{ item }}</span>
      </FitGridItem>
    </FitGrid>
  </div>
</template>
