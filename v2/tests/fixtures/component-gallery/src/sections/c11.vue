<script setup lang="ts" vapor>
// C11 分片：Select 单选/多选/过滤 × 尺寸 × 明暗 + CodeBlock 多语言 × 明暗。
// 主题由外层 app.vue 驱动；全部为静态摆拍（受控固定值、浮层默认关闭、无计时器），保证视觉基准稳定。
import { ref } from 'vue'
import { FitCodeBlock, FitSelect } from '@geniusmanyxh/fit-ui'
import type { FitSelectOption } from '@geniusmanyxh/fit-ui'

// md 档受控初始值（e2e 交互用）；初始摆拍值固定，视觉基准不受影响
const mdValue = ref('sh')

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳', disabled: true },
]
const grouped: FitSelectOption[] = [
  {
    value: 'north',
    label: '华北',
    children: [
      { value: 'bj', label: '北京' },
      { value: 'tj', label: '天津' },
    ],
  },
  {
    value: 'east',
    label: '华东',
    children: [
      { value: 'sh', label: '上海' },
      { value: 'hz', label: '杭州' },
    ],
  },
]

const jsCode = `// 计算斐波那契数列
function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}`
const tsCode = `interface User {
  name: string
  age: number
}`
const htmlCode = `<div class="card">
  <a href="#top">返回顶部</a>
</div>`
const cssCode = `.card {
  padding: 12px;
  color: #0f766e;
}`
const plainCode = `纯文本不高亮
const x = 1`
</script>

<template>
  <div data-testid="gallery-c11">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Select 单选 × 尺寸</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">sm</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="sh"
            :options="cities"
            size="sm"
            clearable
            label="单选小尺寸"
            data-testid="gallery-select-sm"
          />
        </div>
        <span class="fit-gallery__label">md</span>
        <div class="c11-select-cell">
          <FitSelect
            v-model="mdValue"
            :options="cities"
            size="md"
            clearable
            label="单选中尺寸"
            data-testid="gallery-select-md"
          />
        </div>
        <span class="fit-gallery__label">lg</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="sh"
            :options="cities"
            size="lg"
            clearable
            label="单选大尺寸"
            data-testid="gallery-select-lg"
          />
        </div>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">占位</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value=""
            :options="cities"
            placeholder="请选择城市"
            label="空值占位"
            data-testid="gallery-select-placeholder"
          />
        </div>
        <span class="fit-gallery__label">禁用</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="sh"
            :options="cities"
            disabled
            label="禁用单选"
            data-testid="gallery-select-disabled"
          />
        </div>
        <span class="fit-gallery__label">error</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="sh"
            :options="cities"
            status="error"
            label="错误状态"
            data-testid="gallery-select-error"
          />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Select 多选与过滤</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">多选</span>
        <div class="c11-select-cell c11-select-cell--wide">
          <FitSelect
            :model-value="['bj', 'sh']"
            :options="cities"
            multiple
            clearable
            label="多选标签"
            data-testid="gallery-select-multiple"
          />
        </div>
        <span class="fit-gallery__label">过滤</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="sh"
            :options="cities"
            filterable
            label="可搜索"
            data-testid="gallery-select-filterable"
          />
        </div>
        <span class="fit-gallery__label">分组</span>
        <div class="c11-select-cell">
          <FitSelect
            model-value="bj"
            :options="grouped"
            label="分组选项"
            data-testid="gallery-select-group"
          />
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">CodeBlock 多语言</h2>
      <div class="fit-gallery__row c11-code-row">
        <div class="c11-code-cell">
          <FitCodeBlock
            :code="jsCode"
            language="js"
            title="JavaScript（行号）"
            line-numbers
            data-testid="gallery-code-js"
          />
        </div>
        <div class="c11-code-cell">
          <FitCodeBlock
            :code="tsCode"
            language="ts"
            title="TypeScript"
            data-testid="gallery-code-ts"
          />
        </div>
      </div>
      <div class="fit-gallery__row c11-code-row">
        <div class="c11-code-cell">
          <FitCodeBlock
            :code="htmlCode"
            language="html"
            title="HTML"
            data-testid="gallery-code-html"
          />
        </div>
        <div class="c11-code-cell">
          <FitCodeBlock :code="cssCode" language="css" title="CSS" data-testid="gallery-code-css" />
        </div>
        <div class="c11-code-cell">
          <FitCodeBlock
            :code="plainCode"
            language="plaintext"
            title="纯文本"
            data-testid="gallery-code-plain"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style>
.c11-select-cell {
  flex: 1 1 200px;
  max-width: 260px;
}
.c11-select-cell--wide {
  max-width: 320px;
}
.c11-code-row {
  align-items: stretch;
}
.c11-code-cell {
  flex: 1 1 320px;
  max-width: 480px;
}
</style>
