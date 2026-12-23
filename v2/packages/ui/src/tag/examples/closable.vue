<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTag } from '../index'

const tags = ref(['标签一', '标签二', '标签三'])
function remove(index: number) {
  tags.value.splice(index, 1)
}
</script>

<template>
  <div class="tag-closable-example">
    <FitTag
      v-for="(tag, index) in tags"
      :key="tag"
      closable
      color="primary"
      variant="soft"
      :label="tag"
      @close="remove(index)"
    />
    <FitTag closable disabled color="danger" label="禁用不可关闭" />
    <FitTag color="success" variant="outline" label="带图标">
      <template #icon>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 13l4 4L19 7"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </template>
    </FitTag>
  </div>
</template>

<style>
.tag-closable-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  align-items: center;
}
</style>
