<script setup lang="ts" vapor>
// C04 分片：Checkbox / Radio / Switch / Form 展示矩阵（状态 × 尺寸 × 明暗）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
// 单根包裹（data-testid=gallery-c04）供视觉基准按 locator 截图，避免整页基准随他任务漂移。
import { computed, onMounted, reactive, ref } from 'vue'
import {
  FitCheckbox,
  FitCheckboxGroup,
  FitForm,
  FitFormItem,
  FitRadio,
  FitRadioGroup,
  FitSwitch,
  type FitFormRule,
} from '@geniusmanyxh/fit-ui'
import type { FitSize } from '@fit-internal/theme'

const sizes: FitSize[] = ['sm', 'md', 'lg']
const statuses = ['error', 'success', 'warning'] as const

const cbOn = ref(true)
const cbOff = ref(false)
const cities = ref(['北京'])
const cityOptions = ['北京', '上海', '广州']
const checkAll = computed(() => cities.value.length === cityOptions.length)
const checkIndeterminate = computed(() => cities.value.length > 0 && !checkAll.value)
function onCheckAll() {
  cities.value = checkAll.value ? [] : [...cityOptions]
}

const radioValue = ref('b')
const swOn = ref(true)
const swOff = ref(false)
const swBefore = ref(false)
function confirmChange(): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 200)
  })
}

interface FormHandle {
  validate: () => Promise<boolean>
}
const errorForm = ref<FormHandle | null>(null)
const errorModel = reactive({ name: '', email: 'not-an-email' })
const errorRules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名' }],
  email: [{ type: 'email', message: '邮箱格式不正确' }],
}
const inlineModel = reactive({ keyword: '', exact: false })
const disabledModel = reactive({ agree: true, notify: false, plan: 'a' })
// 错误态表单：挂载即校验，展示错误提示与 aria 接线
onMounted(() => {
  void errorForm.value?.validate()
})
</script>

<template>
  <div data-testid="gallery-c04">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Checkbox 状态 × 尺寸</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitCheckbox v-model="cbOff" :size="s" label="未选" />
        <FitCheckbox v-model="cbOn" :size="s" label="选中" :data-testid="`gallery-cb-on-${s}`" />
        <FitCheckbox :model-value="false" :size="s" indeterminate label="半选" />
        <FitCheckbox :model-value="true" :size="s" disabled label="禁用" />
        <FitCheckbox :model-value="false" :size="s" readonly label="只读" />
        <FitCheckbox :model-value="true" :size="s" border label="边框" />
        <FitCheckbox
          v-for="st in statuses"
          :key="st"
          :model-value="true"
          :size="s"
          :status="st"
          :label="st"
        />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">CheckboxGroup 与全选</h2>
      <div class="fit-gallery__row">
        <FitCheckbox
          :model-value="checkAll"
          :indeterminate="checkIndeterminate"
          label="全选"
          data-testid="gallery-cb-check-all"
          @change="onCheckAll"
        />
        <FitCheckboxGroup v-model="cities" data-testid="gallery-cb-group">
          <FitCheckbox v-for="city in cityOptions" :key="city" :value="city" :label="city" />
        </FitCheckboxGroup>
        <span data-testid="gallery-cb-group-state">{{ cities.join(',') || '空' }}</span>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">disabled</span>
        <FitCheckboxGroup :model-value="['x']" disabled>
          <FitCheckbox value="x" label="整组禁用 X" />
          <FitCheckbox value="y" label="整组禁用 Y" />
        </FitCheckboxGroup>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Radio 组互斥 × 尺寸</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitRadioGroup v-model="radioValue" :size="s">
          <FitRadio value="a" label="选项 A" />
          <FitRadio value="b" label="选项 B" />
          <FitRadio value="c" label="选项 C" disabled />
        </FitRadioGroup>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">state</span>
        <FitRadio
          :model-value="'b'"
          value="b"
          name="gallery-radio-state"
          status="error"
          label="错误态"
        />
        <FitRadioGroup :model-value="'a'" disabled>
          <FitRadio value="a" label="整组禁用 A" />
          <FitRadio value="b" label="整组禁用 B" />
        </FitRadioGroup>
        <span data-testid="gallery-radio-state">{{ radioValue }}</span>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Switch 状态 × 尺寸</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitSwitch v-model="swOff" :size="s" :aria-label="`关闭 ${s}`" />
        <FitSwitch
          v-model="swOn"
          :size="s"
          :aria-label="`打开 ${s}`"
          :data-testid="`gallery-sw-on-${s}`"
        />
        <FitSwitch :model-value="true" :size="s" disabled :aria-label="`禁用 ${s}`" />
        <FitSwitch :model-value="false" :size="s" loading :aria-label="`加载 ${s}`" />
        <FitSwitch :model-value="true" :size="s" readonly :aria-label="`只读 ${s}`" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">text</span>
        <FitSwitch v-model="swOn" active-text="开" inactive-text="关" aria-label="带文本开关" />
        <FitSwitch
          v-model="swBefore"
          :before-change="confirmChange"
          aria-label="异步确认开关"
          data-testid="gallery-sw-before"
        />
        <span data-testid="gallery-sw-before-state">{{ swBefore ? '开' : '关' }}</span>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Form 错误态 / 标签位 / 行内 / 禁用</h2>
      <div class="fit-gallery__block">
        <FitForm
          ref="errorForm"
          :model="errorModel"
          :rules="errorRules"
          label-width="72px"
          data-testid="gallery-form-error"
        >
          <FitFormItem label="姓名" prop="name" for="gallery-c04-name">
            <input id="gallery-c04-name" v-model="errorModel.name" class="fit-gallery__input" />
          </FitFormItem>
          <FitFormItem label="邮箱" prop="email" for="gallery-c04-email">
            <input id="gallery-c04-email" v-model="errorModel.email" class="fit-gallery__input" />
          </FitFormItem>
        </FitForm>
      </div>
      <div class="fit-gallery__block">
        <FitForm :model="inlineModel" label-position="top">
          <FitFormItem label="顶部标签" prop="keyword" for="gallery-c04-top">
            <input id="gallery-c04-top" v-model="inlineModel.keyword" class="fit-gallery__input" />
          </FitFormItem>
        </FitForm>
        <FitForm :model="inlineModel" inline>
          <FitFormItem label="关键词" prop="keyword" for="gallery-c04-inline">
            <input
              id="gallery-c04-inline"
              v-model="inlineModel.keyword"
              class="fit-gallery__input"
            />
          </FitFormItem>
          <FitFormItem label="精确匹配" prop="exact">
            <FitSwitch v-model="inlineModel.exact" aria-label="精确匹配" />
          </FitFormItem>
        </FitForm>
        <FitForm :model="disabledModel" disabled label-width="72px">
          <FitFormItem label="同意条款" prop="agree">
            <FitCheckbox v-model="disabledModel.agree" label="已同意" />
          </FitFormItem>
          <FitFormItem label="接收通知" prop="notify">
            <FitSwitch v-model="disabledModel.notify" aria-label="接收通知" />
          </FitFormItem>
          <FitFormItem label="方案" prop="plan">
            <FitRadioGroup v-model="disabledModel.plan">
              <FitRadio value="a" label="A" />
              <FitRadio value="b" label="B" />
            </FitRadioGroup>
          </FitFormItem>
        </FitForm>
      </div>
    </section>
  </div>
</template>

<style>
.fit-gallery__input {
  box-sizing: border-box;
  height: var(--fit-control-height-md);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font: inherit;
}
.fit-gallery__input:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
</style>
