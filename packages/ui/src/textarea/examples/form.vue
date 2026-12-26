<script setup lang="ts" vapor>
import { reactive } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitTextarea } from '../index'

const model = reactive({ remark: '' })
const rules: Record<string, FitFormRule[]> = {
  remark: [
    { required: true, message: '请输入备注', trigger: 'blur' },
    { min: 5, message: '备注至少 5 个字符', trigger: 'change' },
  ],
}
</script>

<template>
  <FitForm :model="model" :rules="rules" label-width="72px" data-testid="ta-form">
    <FitFormItem label="备注" prop="remark" for="ta-form-remark">
      <FitTextarea
        id="ta-form-remark"
        v-model="model.remark"
        :maxlength="200"
        show-word-limit
        placeholder="请输入备注"
        data-testid="ta-form-remark"
      />
    </FitFormItem>
  </FitForm>
</template>
