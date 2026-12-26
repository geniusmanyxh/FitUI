<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTabs from '../tabs.vue'
import FitTabPane from '../tab-pane.vue'

// 测试宿主：pane 注册/注销（v-if）、受控 v-model 回流、lazy 渲染策略
const active = ref<string | number>('a')
const showB = ref(true)
</script>

<template>
  <FitTabs v-model="active" data-testid="host-tabs">
    <FitTabPane label="甲" name="a">甲内容</FitTabPane>
    <FitTabPane v-if="showB" label="乙" name="b">乙内容</FitTabPane>
    <FitTabPane label="丙" name="c" lazy>丙内容</FitTabPane>
  </FitTabs>
  <button class="toggle-b" type="button" @click="showB = !showB">toggle</button>
  <span class="active-state">{{ active }}</span>
</template>
