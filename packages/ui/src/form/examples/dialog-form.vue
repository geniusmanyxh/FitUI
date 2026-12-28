<script setup lang="ts" vapor>
import { reactive, ref, watch } from 'vue'
import { FitButton } from '../../button'
import { FitDialog } from '../../dialog'
import { FitInput } from '../../input'
import { FitForm, FitFormItem, type FitFormRule } from '../index'

interface FormHandle {
  validate: () => Promise<boolean>
  resetFields: (props?: string | string[]) => void
}

const open = ref(false)
const formRef = ref<FormHandle | null>(null)
const result = ref('')
const model = reactive({
  name: '张三',
  phone: '13800000000',
  email: '',
  company: '',
  department: '',
  title: '',
  province: '',
  city: '',
  district: '',
  address: '',
  zip: '',
  remark: '',
  source: '',
  owner: '',
})
type FieldKey = keyof typeof model
const fields: { key: FieldKey; label: string }[] = [
  { key: 'name', label: '姓名' },
  { key: 'phone', label: '手机号' },
  { key: 'email', label: '邮箱' },
  { key: 'company', label: '公司' },
  { key: 'department', label: '部门' },
  { key: 'title', label: '职位' },
  { key: 'province', label: '省份' },
  { key: 'city', label: '城市' },
  { key: 'district', label: '区县' },
  { key: 'address', label: '详细地址' },
  { key: 'zip', label: '邮编' },
  { key: 'remark', label: '备注' },
  { key: 'source', label: '来源' },
  { key: 'owner', label: '负责人' },
]
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名', trigger: 'change' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'change' }],
}

watch(open, (isOpen) => {
  if (isOpen) {
    result.value = ''
  } else {
    formRef.value?.resetFields()
  }
})

async function submit() {
  const ok = await formRef.value?.validate()
  result.value = ok ? '校验通过' : '校验失败'
  if (ok) open.value = false
}
function cancel() {
  open.value = false
}
</script>

<template>
  <div class="form-dialog-example" data-testid="form-dialog-example">
    <div class="form-example__actions">
      <FitButton
        color="primary"
        variant="solid"
        data-testid="form-dialog-open"
        @click="open = true"
      >
        编辑联系人
      </FitButton>
      <span data-testid="form-dialog-state">{{ open ? '打开' : '关闭' }} / {{ result }}</span>
    </div>
    <FitDialog v-model:open="open" title="编辑联系人">
      <FitForm ref="formRef" :model="model" :rules="rules" label-width="90px">
        <FitFormItem
          v-for="field in fields"
          :key="field.key"
          :label="field.label"
          :prop="field.key"
        >
          <FitInput
            v-model="model[field.key]"
            :label="field.label"
            :placeholder="`请输入${field.label}`"
            :data-testid="`form-dialog-field-${field.key}`"
          />
        </FitFormItem>
      </FitForm>
      <template #footer>
        <FitButton data-testid="form-dialog-cancel" @click="cancel">取消</FitButton>
        <FitButton color="primary" variant="solid" data-testid="form-dialog-submit" @click="submit">
          保存
        </FitButton>
      </template>
    </FitDialog>
  </div>
</template>

<style>
.form-dialog-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.form-example__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
</style>
