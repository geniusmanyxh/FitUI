<script setup lang="ts" vapor>
import FitSelect from '../select.vue'
import type { FitSelectOption } from '../types'

// 测试宿主：虚拟滚动 + #option 作用域插槽（真实 Vapor 模板插槽响应式更新）
const options: FitSelectOption[] = Array.from({ length: 10000 }, (_, index) => ({
  value: index + 1,
  label: `选项 ${index + 1}`,
}))
</script>

<template>
  <FitSelect
    :options="options"
    virtual
    :option-height="32"
    label="虚拟插槽"
    data-testid="host-virtual-option"
  >
    <template #option="{ option, selected, active }">
      <span class="virtual-custom-option"
        >{{ option.label }}|{{ selected ? 'sel' : 'unsel' }}|{{ active ? 'active' : 'idle' }}</span
      >
    </template>
  </FitSelect>
</template>
