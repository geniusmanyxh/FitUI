<script setup lang="ts" vapor>
import type { FitIconData } from '../../icon/types'
import { FitAlert } from '../index'

// 自定义图标数据对象（旧版字符串图标名已移除，见 ADR-005 破坏性变更表）
const bellIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/></g>',
}
</script>

<template>
  <div class="alert-custom-example">
    <FitAlert
      type="info"
      title="自定义图标对象"
      description="icon 属性接收 FitIconData 数据对象，替换默认状态图标。"
      show-icon
      :icon="bellIcon"
      data-testid="alert-custom-icon"
    />
    <FitAlert type="success" closable data-testid="alert-custom-slots">
      <template #icon>★</template>
      <template #title><strong>插槽标题</strong></template>
      默认插槽覆盖描述：支持<em>富文本</em>内容。
    </FitAlert>
  </div>
</template>

<style>
.alert-custom-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 480px;
}
</style>
