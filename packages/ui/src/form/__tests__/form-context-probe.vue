<script setup lang="ts" vapor>
import { inject } from 'vue'
import { FORM_CONTEXT_KEY, type FitFormContext, type FitFormField } from '../context'

// 测试探针：位于 FitForm 内部，读取 provide 的表单上下文派生值并驱动 removeField 边界
const ctx = inject(FORM_CONTEXT_KEY, null) as FitFormContext | null
const fakeField: FitFormField = {
  prop: 'ghost',
  validate: async () => true,
  resetField: () => {},
  clearValidate: () => {},
  getMessage: () => '',
  scrollToField: () => {},
  getElement: () => null,
}
function removeUnknown() {
  ctx?.removeField(fakeField)
}
</script>

<template>
  <p class="ctx-values">
    {{ ctx?.labelPosition.value }}|{{ ctx?.inline.value }}|{{ ctx?.labelWidth.value }}|{{
      ctx?.labelSuffix.value
    }}|{{ ctx?.disabled.value }}|{{ ctx?.size.value }}|{{ ctx?.hideRequiredAsterisk.value }}|{{
      ctx?.showMessage.value
    }}
  </p>
  <button class="remove-unknown" type="button" @click="removeUnknown">removeUnknown</button>
</template>
