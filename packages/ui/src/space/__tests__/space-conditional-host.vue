<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitSpace from '../space.vue'

const show = ref(true)
const items = ref(['甲', '乙', '丙'])
</script>

<template>
  <div>
    <button class="toggle" type="button" @click="show = !show">toggle</button>
    <FitSpace split="/" data-testid="conditional">
      <span class="item-a">A</span>
      <span v-if="show" class="item-b">B</span>
      <span class="item-c">C</span>
    </FitSpace>
    <FitSpace split="|" data-testid="vfor">
      <span v-for="item in items" :key="item" class="vfor-item">{{ item }}</span>
    </FitSpace>
  </div>
</template>
