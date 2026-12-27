<script setup lang="ts" vapor>
import { reactive, ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitForm, FitFormItem, type FitFormRule } from '../../form'
import { FitTimePicker, type FitTimeValue } from '../index'

const model = reactive<{ time: FitTimeValue }>({ time: null })
const rules: Record<string, FitFormRule[]> = {
  time: [
    { required: true, message: '请选择时间', trigger: 'change' },
    {
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (typeof value === 'string' && value < '09:00:00') {
          callback('时间不能早于 09:00:00')
        } else {
          callback()
        }
      },
    },
  ],
}
const disabledModel = reactive<{ time: FitTimeValue }>({ time: '09:30:00' })
const form = ref<{ validate: () => Promise<boolean> } | null>(null)
const result = ref('')

async function validateForm() {
  result.value = String(await form.value?.validate())
}
</script>

<template>
  <FitConfigProvider>
    <div class="time-picker-states" data-testid="time-picker-states">
      <section class="time-picker-states__section">
        <h3 class="time-picker-states__title">尺寸</h3>
        <div class="time-picker-states__row">
          <FitTimePicker
            model-value="09:30:00"
            size="sm"
            label="小尺寸"
            data-testid="time-picker-sm"
          />
          <FitTimePicker
            model-value="09:30:00"
            size="md"
            label="中尺寸"
            data-testid="time-picker-md"
          />
          <FitTimePicker
            model-value="09:30:00"
            size="lg"
            label="大尺寸"
            data-testid="time-picker-lg"
          />
        </div>
      </section>
      <section class="time-picker-states__section">
        <h3 class="time-picker-states__title">状态</h3>
        <div class="time-picker-states__row">
          <FitTimePicker
            model-value="09:30:00"
            disabled
            label="禁用"
            data-testid="time-picker-disabled"
          />
          <FitTimePicker
            model-value="09:30:00"
            readonly
            label="只读"
            data-testid="time-picker-readonly"
          />
          <FitTimePicker
            model-value="09:30:00"
            status="error"
            label="错误"
            data-testid="time-picker-error"
          />
          <FitTimePicker
            model-value="09:30:00"
            status="success"
            label="成功"
            data-testid="time-picker-success"
          />
          <FitTimePicker
            model-value="09:30:00"
            status="warning"
            label="警告"
            data-testid="time-picker-warning"
          />
        </div>
      </section>
      <section class="time-picker-states__section">
        <h3 class="time-picker-states__title">表单校验</h3>
        <FitForm
          ref="form"
          :model="model"
          :rules="rules"
          label-width="72px"
          data-testid="time-picker-form"
        >
          <FitFormItem label="时间" prop="time" for="time-picker-form-time">
            <FitTimePicker
              id="time-picker-form-time"
              v-model="model.time"
              label="时间"
              clearable
              data-testid="time-picker-form-time"
            />
          </FitFormItem>
        </FitForm>
        <div class="time-picker-states__row">
          <button
            type="button"
            class="time-picker-states__button"
            data-testid="time-picker-form-validate"
            @click="validateForm"
          >
            校验表单
          </button>
          <span class="time-picker-states__state" data-testid="time-picker-form-result">
            {{ result }}
          </span>
        </div>
        <FitForm
          :model="disabledModel"
          disabled
          label-width="72px"
          data-testid="time-picker-form-disabled"
        >
          <FitFormItem label="禁用表单" prop="time" for="time-picker-form-disabled-time">
            <FitTimePicker
              id="time-picker-form-disabled-time"
              v-model="disabledModel.time"
              label="禁用表单时间"
              data-testid="time-picker-form-disabled-time"
            />
          </FitFormItem>
        </FitForm>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.time-picker-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.time-picker-states__section {
  display: grid;
  gap: var(--fit-space-12);
}
.time-picker-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.time-picker-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.time-picker-states__row .fit-time-picker {
  width: 220px;
}
.time-picker-states__button {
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
.time-picker-states__button:hover {
  background: var(--fit-color-primary-hover);
}
.time-picker-states__button:active {
  background: var(--fit-color-primary-active);
}
.time-picker-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
