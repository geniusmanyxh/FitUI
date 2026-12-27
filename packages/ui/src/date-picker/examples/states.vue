<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitDatePicker, type FitDateValue } from '../index'

const model = reactive<{ date: FitDateValue }>({ date: null })
const rules: Record<string, FitFormRule[]> = {
  date: [
    { required: true, message: '请选择日期', trigger: 'change' },
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (typeof value === 'string' && value < '2026-01-01') {
          callback('日期不能早于 2026-01-01')
        } else {
          callback()
        }
      },
    },
  ],
}
const disabledModel = reactive<{ date: FitDateValue }>({ date: '2026-12-28' })
const form = ref<{ validate: () => Promise<boolean> } | null>(null)
const result = ref('')

async function validateForm() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitConfigProvider>
    <div class="date-picker-states" data-testid="date-picker-states">
      <section class="date-picker-states__section">
        <h3 class="date-picker-states__title">尺寸</h3>
        <div class="date-picker-states__row">
          <FitDatePicker
            model-value="2026-12-28"
            size="sm"
            label="小尺寸"
            data-testid="date-picker-sm"
          />
          <FitDatePicker
            model-value="2026-12-28"
            size="md"
            label="中尺寸"
            data-testid="date-picker-md"
          />
          <FitDatePicker
            model-value="2026-12-28"
            size="lg"
            label="大尺寸"
            data-testid="date-picker-lg"
          />
        </div>
      </section>
      <section class="date-picker-states__section">
        <h3 class="date-picker-states__title">状态</h3>
        <div class="date-picker-states__row">
          <FitDatePicker
            model-value="2026-12-28"
            disabled
            label="禁用"
            data-testid="date-picker-disabled"
          />
          <FitDatePicker
            model-value="2026-12-28"
            readonly
            label="只读"
            data-testid="date-picker-readonly"
          />
          <FitDatePicker
            model-value="2026-12-28"
            status="error"
            label="错误"
            data-testid="date-picker-error"
          />
          <FitDatePicker
            model-value="2026-12-28"
            status="success"
            label="成功"
            data-testid="date-picker-success"
          />
          <FitDatePicker
            model-value="2026-12-28"
            status="warning"
            label="警告"
            data-testid="date-picker-warning"
          />
        </div>
      </section>
      <section class="date-picker-states__section">
        <h3 class="date-picker-states__title">表单校验</h3>
        <FitForm
          ref="form"
          :model="model"
          :rules="rules"
          label-width="72px"
          data-testid="date-picker-form"
        >
          <FitFormItem label="日期" prop="date" for="date-picker-form-date">
            <FitDatePicker
              id="date-picker-form-date"
              v-model="model.date"
              label="日期"
              clearable
              data-testid="date-picker-form-date"
            />
          </FitFormItem>
        </FitForm>
        <div class="date-picker-states__row">
          <button
            type="button"
            class="date-picker-states__button"
            data-testid="date-picker-form-validate"
            @click="validateForm"
          >
            校验表单
          </button>
          <span class="date-picker-states__state" data-testid="date-picker-form-result">
            {{ result }}
          </span>
        </div>
        <FitForm
          :model="disabledModel"
          disabled
          label-width="72px"
          data-testid="date-picker-form-disabled"
        >
          <FitFormItem label="禁用表单" prop="date" for="date-picker-form-disabled-date">
            <FitDatePicker
              id="date-picker-form-disabled-date"
              v-model="disabledModel.date"
              label="禁用表单日期"
              data-testid="date-picker-form-disabled-date"
            />
          </FitFormItem>
        </FitForm>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-picker-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-picker-states__section {
  display: grid;
  gap: var(--fit-space-12);
}
.date-picker-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.date-picker-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.date-picker-states__row .fit-date-picker {
  width: 220px;
}
.date-picker-states__button {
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
.date-picker-states__button:hover {
  background: var(--fit-color-primary-hover);
}
.date-picker-states__button:active {
  background: var(--fit-color-primary-active);
}
.date-picker-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
