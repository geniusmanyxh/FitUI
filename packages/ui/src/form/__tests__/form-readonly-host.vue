<script setup lang="ts" vapor>
import { reactive } from 'vue'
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
import FitForm from '../form.vue'
import FitFormItem from '../form-item.vue'
import ReadonlyProbe from './form-item-readonly-probe.vue'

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
  override: string
  explicit: string
  explicitTrue: string
}

const { readonly = false } = defineProps<{ readonly?: boolean }>()

const model = reactive<ReadonlyModel>({
  name: '张三',
  bio: '个人简介',
  age: 18,
  agree: true,
  plan: 'a',
  notify: true,
  date: '2026-01-01',
  range: ['2026-01-01', '2026-01-02'],
  time: '10:00:00',
  files: [],
  override: '可编辑',
  explicit: '可编辑',
  explicitTrue: '只读',
})
</script>

<template>
  <FitForm :model="model" :readonly="readonly" label-width="90px" data-testid="form-readonly">
    <FitFormItem label="输入" prop="name">
      <FitInput v-model="model.name" data-testid="ro-input" />
    </FitFormItem>
    <FitFormItem label="文本域" prop="bio">
      <FitTextarea v-model="model.bio" data-testid="ro-textarea" />
    </FitFormItem>
    <FitFormItem label="数字" prop="age">
      <FitInputNumber v-model="model.age" data-testid="ro-number" />
    </FitFormItem>
    <FitFormItem label="勾选" prop="agree">
      <FitCheckbox v-model="model.agree" label="同意" data-testid="ro-checkbox" />
    </FitFormItem>
    <FitFormItem label="单选" prop="plan">
      <FitRadio v-model="model.plan" value="a" label="A" data-testid="ro-radio" />
    </FitFormItem>
    <FitFormItem label="开关" prop="notify">
      <FitSwitch v-model="model.notify" data-testid="ro-switch" />
    </FitFormItem>
    <FitFormItem label="日期" prop="date">
      <FitDatePicker v-model="model.date" data-testid="ro-date" />
    </FitFormItem>
    <FitFormItem label="日期范围" prop="range">
      <FitDateRangePicker v-model="model.range" data-testid="ro-range" />
    </FitFormItem>
    <FitFormItem label="时间" prop="time">
      <FitTimePicker v-model="model.time" data-testid="ro-time" />
    </FitFormItem>
    <FitFormItem label="上传" prop="files">
      <FitUpload v-model="model.files" :auto-upload="false" data-testid="ro-upload" />
    </FitFormItem>
    <FitFormItem label="项覆盖" prop="override" :readonly="false">
      <FitInput v-model="model.override" data-testid="ro-item-override" />
      <ReadonlyProbe data-testid="ro-probe-override" />
    </FitFormItem>
    <FitFormItem label="控件覆盖" prop="explicit">
      <FitInput v-model="model.explicit" :readonly="false" data-testid="ro-control-override" />
    </FitFormItem>
    <FitFormItem label="显式只读" prop="explicitTrue">
      <FitInput v-model="model.explicitTrue" :readonly="true" data-testid="ro-control-explicit" />
    </FitFormItem>
    <FitFormItem label="探针" prop="probe">
      <ReadonlyProbe data-testid="ro-probe" />
    </FitFormItem>
  </FitForm>
</template>
