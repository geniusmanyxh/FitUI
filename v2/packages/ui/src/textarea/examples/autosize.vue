<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTextarea } from '../index'

const free = ref('')
const bounded = ref(
  '第一行内容\n第二行内容\n第三行内容\n第四行内容\n第五行内容\n第六行内容\n第七行内容',
)
</script>

<template>
  <div class="ta-example">
    <FitTextarea
      v-model="free"
      autosize
      label="自适应高度"
      placeholder="随内容增高"
      data-testid="ta-autosize"
    />
    <FitTextarea
      v-model="bounded"
      :autosize="{ minRows: 2, maxRows: 4 }"
      label="行数范围"
      data-testid="ta-autosize-range"
    />
  </div>
</template>

<style>
.ta-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
