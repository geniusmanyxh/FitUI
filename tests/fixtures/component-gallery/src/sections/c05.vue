<script setup lang="ts" vapor>
// C05 分片：Input / InputNumber / Textarea 展示矩阵（类型 × 尺寸 × 状态 × 明暗）。
// 主题由外层 app.vue 驱动；共享布局样式（.fit-gallery__*）留在 app.vue。
// 单根包裹（data-testid=gallery-c05）供视觉基准按 locator 截图，避免整页基准随他任务漂移。
import { onMounted, reactive, ref } from 'vue'
import {
  FitForm,
  FitFormItem,
  FitInput,
  FitInputNumber,
  FitTextarea,
  type FitFormRule,
  type FitInputType,
} from '@geniusmanyxh/fit-ui'
import type { FitSize } from '@fit-internal/theme'
import { searchIcon } from '../../../../../packages/icons/src/icons/search'
import { userIcon } from '../../../../../packages/icons/src/icons/user'

const sizes: FitSize[] = ['sm', 'md', 'lg']
const statuses = ['error', 'success', 'warning'] as const
const types: FitInputType[] = ['text', 'password', 'number', 'email', 'url', 'tel', 'search']

const inputValue = ref('')
const clearable = ref('可清空内容')
const password = ref('secret')
const limited = ref('abcde')
const amount = ref('1000')
const formatter = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const parser = (value: string) => value.replace(/,/g, '')

const inValue = ref<number | null>(1)
const inRight = ref<number | null>(5)
const inStrict = ref<number | null>(3)

const taValue = ref('')
const taLimited = ref('字数统计')
const taAutosize = ref('第一行\n第二行\n第三行\n第四行\n第五行\n第六行')

interface FormHandle {
  validate: () => Promise<boolean>
}
const errorForm = ref<FormHandle | null>(null)
const errorModel = reactive<{ name: string; count: number | null; remark: string }>({
  name: '',
  count: 2.5,
  remark: '',
})
const errorRules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名' }],
  count: [{ type: 'integer', message: '数量应为整数' }],
  remark: [{ required: true, message: '请输入备注' }],
}
// 错误态表单：挂载即校验，展示错误提示与 aria 接线
onMounted(() => {
  void errorForm.value?.validate()
})
</script>

<template>
  <div data-testid="gallery-c05">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Input 类型 × 尺寸</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitInput
          v-for="t in types"
          :key="t"
          class="c05-cell"
          :type="t"
          :size="s"
          :label="`${t} ${s}`"
          :placeholder="t"
        />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Input 状态 × 尺寸</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitInput
          v-for="st in statuses"
          :key="st"
          class="c05-cell"
          :model-value="st"
          :size="s"
          :status="st"
          :label="`状态 ${st} ${s}`"
        />
        <FitInput class="c05-cell" model-value="禁用" :size="s" disabled :label="`禁用 ${s}`" />
        <FitInput class="c05-cell" model-value="只读" :size="s" readonly :label="`只读 ${s}`" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">特性</span>
        <FitInput
          v-model="clearable"
          class="c05-cell"
          clearable
          label="可清空"
          data-testid="gallery-input-clearable"
        />
        <FitInput
          v-model="password"
          class="c05-cell"
          show-password
          label="密码"
          data-testid="gallery-input-password"
        />
        <FitInput
          v-model="limited"
          class="c05-cell"
          maxlength="10"
          show-word-limit
          label="字数限制"
        />
        <FitInput class="c05-cell" :prefix-icon="searchIcon" label="搜索" placeholder="搜索" />
        <FitInput class="c05-cell" :suffix-icon="userIcon" label="用户" placeholder="用户" />
        <FitInput class="c05-cell" label="网址" placeholder="example">
          <template #prepend>https://</template>
          <template #append>.com</template>
        </FitInput>
        <FitInput
          v-model="amount"
          class="c05-cell"
          :formatter="formatter"
          :parser="parser"
          label="金额"
        />
        <FitInput v-model="inputValue" class="c05-cell" label="基础输入" placeholder="请输入" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">InputNumber 尺寸 × 状态</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitInputNumber
          v-model="inValue"
          :size="s"
          :min="0"
          :max="10"
          :label="`计数 ${s}`"
          :data-testid="s === 'md' ? 'gallery-in-basic' : undefined"
        />
        <FitInputNumber
          v-model="inRight"
          :size="s"
          controls-position="right"
          :label="`右侧按钮 ${s}`"
        />
        <FitInputNumber :model-value="2" :size="s" :controls="false" :label="`无按钮 ${s}`" />
        <FitInputNumber :model-value="3" :size="s" disabled :label="`禁用 ${s}`" />
        <FitInputNumber :model-value="3" :size="s" readonly :label="`只读 ${s}`" />
        <FitInputNumber
          v-for="st in statuses"
          :key="st"
          :model-value="3"
          :size="s"
          :status="st"
          :label="`状态 ${st} ${s}`"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">步进</span>
        <FitInputNumber
          v-model="inStrict"
          :step="3"
          step-strictly
          :min="0"
          :max="12"
          label="严格步进"
        />
        <FitInputNumber :model-value="1.25" :step="0.1" :precision="2" label="精度" />
        <FitInputNumber :model-value="1" value-on-clear="min" :min="1" label="清空取下限" />
        <span data-testid="gallery-in-state">{{ inValue ?? '空' }}</span>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Textarea 尺寸 × 状态</h2>
      <div v-for="s in sizes" :key="s" class="fit-gallery__row">
        <span class="fit-gallery__label">{{ s }}</span>
        <FitTextarea
          v-model="taValue"
          class="c05-ta-cell"
          :size="s"
          :label="`文本域 ${s}`"
          placeholder="请输入"
        />
        <FitTextarea
          v-model="taLimited"
          class="c05-ta-cell"
          :size="s"
          :maxlength="100"
          show-word-limit
          :label="`字数统计 ${s}`"
        />
        <FitTextarea
          class="c05-ta-cell"
          model-value="禁用"
          :size="s"
          disabled
          :label="`禁用 ${s}`"
        />
        <FitTextarea
          class="c05-ta-cell"
          model-value="只读"
          :size="s"
          readonly
          :label="`只读 ${s}`"
        />
        <FitTextarea
          v-for="st in statuses"
          :key="st"
          class="c05-ta-cell"
          :model-value="st"
          :size="s"
          :status="st"
          :label="`状态 ${st} ${s}`"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">autosize</span>
        <FitTextarea
          v-model="taAutosize"
          class="c05-ta-cell"
          :autosize="{ minRows: 2, maxRows: 4 }"
          label="行数范围"
          data-testid="gallery-ta-autosize"
        />
        <FitTextarea class="c05-ta-cell" autosize label="自适应" placeholder="随内容增高" />
        <FitTextarea class="c05-ta-cell" resize="vertical" label="纵向缩放" placeholder="可缩放" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Form 错误态（挂载即校验）</h2>
      <div class="fit-gallery__block">
        <FitForm
          ref="errorForm"
          :model="errorModel"
          :rules="errorRules"
          label-width="72px"
          data-testid="gallery-c05-form-error"
        >
          <FitFormItem label="姓名" prop="name" for="gallery-c05-name">
            <FitInput id="gallery-c05-name" v-model="errorModel.name" placeholder="请输入姓名" />
          </FitFormItem>
          <FitFormItem label="数量" prop="count" for="gallery-c05-count">
            <FitInputNumber id="gallery-c05-count" v-model="errorModel.count" :min="1" :max="99" />
          </FitFormItem>
          <FitFormItem label="备注" prop="remark" for="gallery-c05-remark">
            <FitTextarea
              id="gallery-c05-remark"
              v-model="errorModel.remark"
              :maxlength="200"
              show-word-limit
              placeholder="请输入备注"
            />
          </FitFormItem>
        </FitForm>
      </div>
    </section>
  </div>
</template>

<style>
.c05-cell {
  flex: none;
  width: 160px;
}
.c05-ta-cell {
  flex: none;
  width: 220px;
}
</style>
