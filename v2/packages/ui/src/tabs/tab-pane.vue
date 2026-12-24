<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onUnmounted, ref, watch } from 'vue'
import { TABS_CONTEXT_KEY, type FitTabPaneEntry } from './context'
import type { FitTabPaneProps } from './types'

// closable 显式默认 undefined：禁用 boolean prop 缺省铸造 false，保留"undefined 继承 FitTabs"契约
const {
  label,
  name,
  disabled = false,
  closable = undefined,
  lazy = false,
} = defineProps<FitTabPaneProps>()

const tabs = hasInjectionContext() ? inject(TABS_CONTEXT_KEY, null) : null

const paneName = computed(() => name ?? label)
const isActive = computed(() => tabs?.activeName.value === paneName.value)

// lazy：首次激活前不渲染，激活后保持挂载（v-show 切换显隐）
const activated = ref(false)
watch(
  isActive,
  (active) => {
    if (active) activated.value = true
  },
  { immediate: true },
)
const rendered = computed(() => !lazy || activated.value)

// 注册进 FitTabs（provide/inject，禁 VNode 插槽解析）；卸载即注销
const entry: FitTabPaneEntry = {
  name: paneName,
  label: computed(() => label),
  disabled: computed(() => disabled),
  closable: computed(() => closable),
  lazy: computed(() => lazy),
}
if (tabs) {
  tabs.registerPane(entry)
  onUnmounted(() => tabs.unregisterPane(entry))
}
</script>

<template>
  <div
    v-if="rendered"
    v-show="isActive"
    class="fit-tabs__pane"
    :class="{ 'is-active': isActive }"
    role="tabpanel"
    :id="tabs ? `${tabs.uid}-panel-${paneName}` : undefined"
    :aria-labelledby="tabs ? `${tabs.uid}-tab-${paneName}` : undefined"
    tabindex="0"
  >
    <slot />
  </div>
</template>
