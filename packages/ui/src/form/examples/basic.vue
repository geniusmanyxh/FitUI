<script setup lang="ts" vapor>
import { reactive } from 'vue'
import { FitCheckbox } from '../../checkbox'
import { FitSwitch } from '../../switch'
import { FitForm, FitFormItem } from '../index'

const model = reactive({ name: '', delivery: false, agree: false })
</script>

<template>
  <FitForm :model="model" label-width="90px" label-suffix=":" data-testid="form-basic">
    <FitFormItem label="收货人" prop="name" for="form-basic-name">
      <input
        id="form-basic-name"
        v-model="model.name"
        class="form-example__input"
        data-testid="form-basic-name"
      />
    </FitFormItem>
    <FitFormItem label="送货上门" prop="delivery">
      <FitSwitch v-model="model.delivery" aria-label="送货上门" data-testid="form-basic-delivery" />
    </FitFormItem>
    <FitFormItem label="同意条款" prop="agree">
      <FitCheckbox v-model="model.agree" label="我已阅读并同意" data-testid="form-basic-agree" />
    </FitFormItem>
  </FitForm>
</template>

<style>
.form-example__input {
  box-sizing: border-box;
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font: inherit;
}
.form-example__input:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
