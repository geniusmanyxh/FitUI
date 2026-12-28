<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitCheckbox } from '../../checkbox'
import { FitDatePicker } from '../../date-picker'
import { FitDateRangePicker } from '../../date-range-picker'
import { FitInput } from '../../input'
import { FitInputNumber } from '../../input-number'
import { FitRadio } from '../../radio'
import { FitSwitch } from '../../switch'
import { FitTextarea } from '../../textarea'
import { FitTimePicker } from '../../time-picker'
import { FitUpload, type FitUploadFile } from '../../upload'
import { FitForm, FitFormItem } from '../index'

interface ReadonlyModel {
  name: string
  bio: string
  age: number
  agree: boolean
  plan: string
  notify: boolean
  date: string | null
  range: [string, string] | null
  time: string | null
  files: FitUploadFile[]
}

const readonly = ref(true)
const model = reactive<ReadonlyModel>({
  name: '张三',
  bio: '负责企业级表单与数据表格设计。',
  age: 28,
  agree: true,
  plan: 'pro',
  notify: true,
  date: '2026-01-15',
  range: ['2026-01-15', '2026-01-20'],
  time: '09:30:00',
  files: [{ id: 'file-1', name: '合同.pdf', size: 2048, status: 'success', progress: 100 }],
})
</script>

<template>
  <div class="form-readonly-example" data-testid="form-readonly-example">
    <div class="form-readonly-example__toolbar">
      <FitSwitch v-model="readonly" aria-label="只读模式" data-testid="form-readonly-toggle" />
      <span data-testid="form-readonly-state">{{ readonly ? '只读模式' : '可编辑模式' }}</span>
    </div>
    <FitForm :model="model" :readonly="readonly" label-width="90px" data-testid="form-readonly">
      <FitFormItem label="姓名" prop="name">
        <FitInput v-model="model.name" label="姓名" data-testid="form-readonly-input" />
      </FitFormItem>
      <FitFormItem label="简介" prop="bio">
        <FitTextarea v-model="model.bio" label="简介" data-testid="form-readonly-textarea" />
      </FitFormItem>
      <FitFormItem label="年龄" prop="age">
        <FitInputNumber v-model="model.age" label="年龄" data-testid="form-readonly-number" />
      </FitFormItem>
      <FitFormItem label="同意" prop="agree">
        <FitCheckbox v-model="model.agree" label="同意条款" data-testid="form-readonly-checkbox" />
      </FitFormItem>
      <FitFormItem label="方案" prop="plan">
        <FitRadio
          v-model="model.plan"
          value="pro"
          label="专业版"
          data-testid="form-readonly-radio"
        />
      </FitFormItem>
      <FitFormItem label="通知" prop="notify">
        <FitSwitch v-model="model.notify" aria-label="通知" data-testid="form-readonly-switch" />
      </FitFormItem>
      <FitFormItem label="日期" prop="date">
        <FitDatePicker v-model="model.date" data-testid="form-readonly-date" />
      </FitFormItem>
      <FitFormItem label="日期范围" prop="range">
        <FitDateRangePicker v-model="model.range" data-testid="form-readonly-range" />
      </FitFormItem>
      <FitFormItem label="时间" prop="time">
        <FitTimePicker v-model="model.time" data-testid="form-readonly-time" />
      </FitFormItem>
      <FitFormItem label="附件" prop="files">
        <FitUpload v-model="model.files" :auto-upload="false" data-testid="form-readonly-upload" />
      </FitFormItem>
    </FitForm>
  </div>
</template>

<style>
.form-readonly-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.form-readonly-example__toolbar {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
</style>
