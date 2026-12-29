<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitDateRangePicker, type FitDateRangeValue } from '../index'

const model = reactive<{ range: FitDateRangeValue }>({ range: null })
const rules: Record<string, FitFormRule[]> = {
  range: [
    { required: true, message: '请选择日期范围', trigger: 'change' },
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (Array.isArray(value) && typeof value[0] === 'string' && value[0] < '2026-01-01') {
          callback('开始日期不能早于 2026-01-01')
        } else {
          callback()
        }
      },
    },
  ],
}
const disabledModel = reactive<{ range: FitDateRangeValue }>({
  range: ['2026-12-08', '2026-12-18'],
})
const form = ref<{ validate: () => Promise<boolean> } | null>(null)
const result = ref('')

async function validateForm() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitConfigProvider>
    <div class="date-range-picker-states" data-testid="date-range-picker-states">
      <section class="date-range-picker-states__section">
        <h3 class="date-range-picker-states__title">尺寸</h3>
        <div class="date-range-picker-states__row">
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            size="sm"
            label="小尺寸"
            data-testid="date-range-picker-sm"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            size="md"
            label="中尺寸"
            data-testid="date-range-picker-md"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            size="lg"
            label="大尺寸"
            data-testid="date-range-picker-lg"
          />
        </div>
      </section>
      <section class="date-range-picker-states__section">
        <h3 class="date-range-picker-states__title">状态</h3>
        <div class="date-range-picker-states__row">
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            disabled
            label="禁用"
            data-testid="date-range-picker-disabled"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            readonly
            label="只读"
            data-testid="date-range-picker-readonly"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            status="error"
            label="错误"
            data-testid="date-range-picker-error"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            status="success"
            label="成功"
            data-testid="date-range-picker-success"
          />
          <FitDateRangePicker
            :model-value="['2026-12-08', '2026-12-18']"
            status="warning"
            label="警告"
            data-testid="date-range-picker-warning"
          />
        </div>
      </section>
      <section class="date-range-picker-states__section">
        <h3 class="date-range-picker-states__title">表单校验</h3>
        <FitForm
          ref="form"
          :model="model"
          :rules="rules"
          label-width="72px"
          data-testid="date-range-picker-form"
        >
          <FitFormItem label="日期范围" prop="range" for="date-range-picker-form-range">
            <FitDateRangePicker
              id="date-range-picker-form-range"
              v-model="model.range"
              label="日期范围"
              clearable
              data-testid="date-range-picker-form-range"
            />
          </FitFormItem>
        </FitForm>
        <div class="date-range-picker-states__row">
          <button
            type="button"
            class="date-range-picker-states__button"
            data-testid="date-range-picker-form-validate"
            @click="validateForm"
          >
            校验表单
          </button>
          <span class="date-range-picker-states__state" data-testid="date-range-picker-form-result">
            {{ result }}
          </span>
        </div>
        <FitForm
          :model="disabledModel"
          disabled
          label-width="72px"
          data-testid="date-range-picker-form-disabled"
        >
          <FitFormItem label="禁用表单" prop="range" for="date-range-picker-form-disabled-range">
            <FitDateRangePicker
              id="date-range-picker-form-disabled-range"
              v-model="disabledModel.range"
              label="禁用表单日期范围"
              data-testid="date-range-picker-form-disabled-range"
            />
          </FitFormItem>
        </FitForm>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-range-picker-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-range-picker-states__section {
  display: grid;
  gap: var(--fit-space-12);
}
.date-range-picker-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.date-range-picker-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.date-range-picker-states__row .fit-date-range-picker {
  width: 280px;
}
.date-range-picker-states__button {
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: 0;
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  font-family: inherit;
  font-size: var(--fit-text-body-size);
  cursor: pointer;
}
.date-range-picker-states__button:hover {
  background: var(--fit-color-primary-hover);
}
.date-range-picker-states__button:active {
  background: var(--fit-color-primary-active);
}
.date-range-picker-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
