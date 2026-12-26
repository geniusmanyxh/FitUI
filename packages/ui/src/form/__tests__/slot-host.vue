<script setup lang="ts" vapor>
import FitFormItem from '../form-item.vue'

// 测试宿主：验证 label / error（作用域 message）插槽的编译期契约
</script>

<template>
  <FitFormItem label="属性标签" prop="p" error="外部错误">
    <template #label>自定义标签</template>
    <template #error="{ message }">错误：{{ message }}</template>
    <input />
  </FitFormItem>
</template>
