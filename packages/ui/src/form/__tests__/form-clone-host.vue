<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'

// 测试宿主：不可克隆值的 resetField 快照回退
const { model } = defineProps<{ model: Record<string, unknown> }>()
const item = ref<{ resetField: () => void } | null>(null)
</script>

<template>
  <FitForm :model="model">
    <FitFormItem ref="item" label="函数" prop="fn">
      <input class="fn-input" />
    </FitFormItem>
  </FitForm>
  <button class="reset-trigger" type="button" @click="item?.resetField()">reset</button>
</template>
