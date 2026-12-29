<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../index'
import { FitAlert } from '../../alert/index'
import { FitBreadcrumb } from '../../breadcrumb/index'
import { FitCodeBlock } from '../../code-block/index'
import { FitDialog } from '../../dialog/index'
import { FitDrawer } from '../../drawer/index'
import { FitEmpty } from '../../empty/index'
import { FitForm, FitFormItem } from '../../form/index'
import { FitInput } from '../../input/index'
import { FitInputNumber } from '../../input-number/index'
import { FitLoading } from '../../loading/index'
import { FitMenu } from '../../menu/index'
import { FitPagination } from '../../pagination/index'
import { FitProgress } from '../../progress/index'
import { FitSelect } from '../../select/index'
import { FitTable } from '../../table/index'
import { FitTabs } from '../../tabs/index'
import { FitTag } from '../../tag/index'
import type { FitFormRule } from '../../form/types'

const locale = ref<'zh-CN' | 'en-US'>('zh-CN')
const nestedLocale = ref<'zh-CN' | 'en-US'>('en-US')
const model = ref({ name: '', age: 0 })
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true }, { type: 'string', min: 3 }],
  age: [{ type: 'number', min: 18 }],
}
const options = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
]
const tableColumns = [
  { key: 'name', label: 'Full legal name of the primary account holder', sortable: true },
  { key: 'id', type: 'selection' as const },
]
const tableData = [{ id: 1, name: 'Alice' }]
const emptyData: Record<string, unknown>[] = []
const tabs = [{ name: 'a', label: 'Tab A' }]
const menuItems = [{ key: '1', label: 'Home' }]
const breadcrumbItems = [{ label: 'Home' }]
const formRef = ref<{ validate: () => Promise<boolean> } | null>(null)
const formResult = ref('')

async function validateForm() {
  formResult.value = String(await formRef.value?.validate())
}

function toggleLocale() {
  locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
}

function toggleNestedLocale() {
  nestedLocale.value = nestedLocale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
}
</script>

<template>
  <section class="i18n-example" data-testid="i18n-example">
    <header class="i18n-example__header">
      <h2 class="i18n-example__title">Locale: {{ locale }}</h2>
      <button
        type="button"
        class="i18n-example__toggle"
        data-testid="locale-toggle"
        @click="toggleLocale"
      >
        {{ locale === 'zh-CN' ? 'Switch to English' : '切换到中文' }}
      </button>
    </header>

    <FitConfigProvider :locale="locale">
      <div class="i18n-example__grid">
        <div class="i18n-example__block i18n-example__block--narrow" data-testid="pagination-block">
          <FitPagination
            :total="1234"
            :current-page="2"
            :layout="['total', 'prev', 'pager', 'next', 'jumper', 'sizes']"
          />
        </div>
        <div class="i18n-example__block i18n-example__block--narrow" data-testid="table-block">
          <FitTable
            :data="tableData"
            :columns="tableColumns"
            row-key="id"
            show-summary
            :summary-method="() => ['', '']"
          />
        </div>
        <div class="i18n-example__block" data-testid="table-empty-block">
          <FitTable :data="emptyData" :columns="[{ key: 'name', label: 'Name' }]" />
        </div>
        <div class="i18n-example__block i18n-example__block--narrow" data-testid="select-block">
          <FitSelect
            :options="options"
            :model-value="'a'"
            label="Example select"
            clearable
            filterable
            :teleport="false"
          />
        </div>
        <div class="i18n-example__block" data-testid="select-empty-block">
          <FitSelect :options="[]" label="Empty select" :teleport="false" />
        </div>
        <div class="i18n-example__block" data-testid="form-block">
          <FitForm ref="formRef" :model="model" :rules="rules" label-position="top">
            <FitFormItem label="Full name" prop="name">
              <FitInput v-model="model.name" label="Full name" />
            </FitFormItem>
            <FitFormItem label="Age" prop="age">
              <FitInputNumber v-model="model.age" label="Age" />
            </FitFormItem>
          </FitForm>
          <button
            type="button"
            class="i18n-example__validate"
            data-testid="form-validate"
            @click="validateForm"
          >
            Validate
          </button>
          <p class="i18n-example__result" data-testid="form-result">{{ formResult }}</p>
        </div>
        <div
          class="i18n-example__block i18n-example__block--narrow i18n-example__block--dialog"
          data-testid="dialog-block"
        >
          <FitDialog
            :open="true"
            :teleport="false"
            :lock-scroll="false"
            top="0"
            title="Confirm changes"
            cancel-text="Cancel and discard all unsaved changes"
            confirm-text="Save and continue editing"
          />
        </div>
        <div class="i18n-example__block i18n-example__block--drawer" data-testid="drawer-block">
          <FitDrawer
            :open="true"
            :teleport="false"
            :lock-scroll="false"
            title="Details"
            show-footer
          />
        </div>
        <div class="i18n-example__block" data-testid="empty-block"><FitEmpty /></div>
        <div class="i18n-example__block" data-testid="loading-block"><FitLoading /></div>
        <div class="i18n-example__block" data-testid="input-block">
          <FitInput :model-value="'secret'" label="Example input" clearable show-password />
        </div>
        <div class="i18n-example__block" data-testid="input-number-block">
          <FitInputNumber :model-value="1" label="Example number" />
        </div>
        <div class="i18n-example__block" data-testid="tabs-block">
          <FitTabs :tabs="tabs" addable />
        </div>
        <div class="i18n-example__block" data-testid="menu-block">
          <FitMenu :items="menuItems" />
        </div>
        <div class="i18n-example__block" data-testid="progress-block">
          <FitProgress :percentage="40" />
        </div>
        <div class="i18n-example__block" data-testid="breadcrumb-block">
          <FitBreadcrumb :items="breadcrumbItems" />
        </div>
        <div class="i18n-example__block" data-testid="code-block-block">
          <FitCodeBlock code="const answer = 42" />
        </div>
        <div class="i18n-example__block" data-testid="alert-block">
          <FitAlert closable title="Notice" />
        </div>
        <div class="i18n-example__block" data-testid="tag-block">
          <FitTag label="Tag" closable />
        </div>
      </div>

      <div class="i18n-example__nested" data-testid="nested-provider">
        <h3 class="i18n-example__subtitle">Nested provider: {{ nestedLocale }}</h3>
        <button type="button" data-testid="nested-toggle" @click="toggleNestedLocale">
          Toggle nested locale
        </button>
        <FitConfigProvider :locale="nestedLocale">
          <FitPagination :total="5" :layout="['total', 'prev', 'next']" />
          <FitEmpty />
        </FitConfigProvider>
      </div>

      <div class="i18n-example__fallback" data-testid="fallback-provider">
        <h3 class="i18n-example__subtitle">Unknown locale fallback: fr-FR</h3>
        <FitConfigProvider locale="fr-FR">
          <FitPagination :total="5" :layout="['total', 'prev', 'next']" />
          <FitEmpty />
        </FitConfigProvider>
      </div>
    </FitConfigProvider>
  </section>
</template>

<style>
.i18n-example {
  padding: var(--fit-space-16);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  line-height: var(--fit-line-height-body);
}
.i18n-example__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
  margin-bottom: var(--fit-space-16);
}
.i18n-example__title {
  margin: 0;
  font-size: var(--fit-font-size-title);
  line-height: var(--fit-line-height-title);
}
.i18n-example__toggle,
.i18n-example__validate,
.i18n-example__nested button {
  min-height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-16);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font: inherit;
  cursor: pointer;
}
.i18n-example__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--fit-space-16);
  align-items: start;
}
.i18n-example__block {
  min-width: 0;
  padding: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.i18n-example__block--narrow {
  max-width: 360px;
}
.i18n-example__block--dialog {
  position: relative;
  min-height: 300px;
}
.i18n-example__block--drawer {
  position: relative;
  min-height: 220px;
}
.i18n-example__result {
  margin: var(--fit-space-8) 0 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
}
.i18n-example__nested,
.i18n-example__fallback {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-12);
  margin-top: var(--fit-space-16);
  padding: var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.i18n-example__subtitle {
  margin: 0;
  font-size: var(--fit-font-size-body);
}
</style>
