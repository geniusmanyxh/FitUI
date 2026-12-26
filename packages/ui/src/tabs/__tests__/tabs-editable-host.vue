<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTabs from '../tabs.vue'
import FitTabPane from '../tab-pane.vue'
import type { FitTabItem, FitTabName } from '../types'

// 测试宿主：注册模式编辑态（closable/addable + 动态 v-for pane），对齐 features 示例
let seed = 2
const list = ref<FitTabItem[]>([
  { name: 't1', label: '标签一' },
  { name: 't2', label: '标签二' },
])
const active = ref<string | number>('t1')
function add() {
  const name = `t${++seed}`
  list.value = [...list.value, { name, label: `标签${seed}` }]
  active.value = name
}
function remove(name: FitTabName) {
  const index = list.value.findIndex((tab) => tab.name === name)
  if (index < 0) return
  list.value = list.value.filter((tab) => tab.name !== name)
  if (active.value === name) {
    active.value = list.value[Math.max(0, index - 1)]?.name ?? ''
  }
}
</script>

<template>
  <FitTabs v-model="active" closable addable @tab-add="add" @tab-remove="remove">
    <FitTabPane v-for="tab in list" :key="tab.name" :name="tab.name" :label="tab.label">
      {{ tab.label }}的内容
    </FitTabPane>
  </FitTabs>
  <span class="count">{{ list.length }}</span>
  <span class="active-state">{{ active }}</span>
</template>
