<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { FitPaginationEmits, FitPaginationProps } from './types'

const {
  total = 0,
  pageCount: pageCountProp = undefined,
  pagerCount = 7,
  pageSizeOptions = [10, 20, 30, 50, 100],
  layout = ['prev', 'pager', 'next', 'jumper', 'sizes', 'total'],
  prevText = '<',
  nextText = '>',
  disabled = false,
  hideOnSinglePage = false,
  size = 'md',
  background = false,
  ariaLabel = '分页',
} = defineProps<FitPaginationProps>()
const currentPage = defineModel<number>('currentPage', { default: 1 })
const pageSize = defineModel<number>('pageSize', { default: 10 })
const emit = defineEmits<FitPaginationEmits>()

// 显式 pageCount 优先（旧版忽略此 prop，新版生效，见迁移报告）
const pageCount = computed(() => pageCountProp ?? Math.ceil(total / pageSize.value))
const shouldHide = computed(() => hideOnSinglePage && pageCount.value <= 1)

const rootClass = computed(() => [
  'fit-pagination',
  `fit-pagination--${size}`,
  { 'is-disabled': disabled, 'is-background': background },
])

/** 滑窗折叠（无省略号，旧版契约）。 */
const pages = computed<number[]>(() => {
  const count = pageCount.value
  if (count <= pagerCount) return Array.from({ length: count }, (_, i) => i + 1)
  const half = Math.floor(pagerCount / 2)
  const current = currentPage.value
  if (current <= half) return Array.from({ length: pagerCount }, (_, i) => i + 1)
  if (current >= count - half) {
    return Array.from({ length: pagerCount }, (_, i) => count - pagerCount + i + 1)
  }
  return Array.from({ length: pagerCount }, (_, i) => current - half + i + 1)
})

// Vapor 受控 model 赋值后同步读回仍为旧值：先算 next 局部变量，赋值后再以局部变量 emit
function handlePrev() {
  if (currentPage.value <= 1 || disabled) return
  const next = currentPage.value - 1
  currentPage.value = next
  emit('current-change', next)
  emit('prev-click', next)
}
function handleNext() {
  if (currentPage.value >= pageCount.value || disabled) return
  const next = currentPage.value + 1
  currentPage.value = next
  emit('current-change', next)
  emit('next-click', next)
}
function handlePageClick(page: number) {
  if (disabled || page === currentPage.value) return
  currentPage.value = page
  emit('current-change', page)
}

/** jumper 提交：floor + 钳制 [1, max(1, pageCount)]，非法输入回退当前页；同页仍 emit（旧版契约）。 */
function onJumperCommit(event: Event) {
  const input = event.target as HTMLInputElement
  const raw = Math.floor(Number(input.value))
  const max = Math.max(1, pageCount.value)
  const page = Number.isFinite(raw) ? Math.min(Math.max(raw, 1), max) : currentPage.value
  input.value = String(page)
  currentPage.value = page
  emit('current-change', page)
}

function onSizeChange(event: Event) {
  const size = Number((event.target as HTMLSelectElement).value)
  pageSize.value = size
  // 旧版契约：携带变化时当前页，不重置页码
  emit('size-change', currentPage.value, size)
}

defineExpose({ handlePrev, handleNext })
</script>

<template>
  <nav v-if="!shouldHide" :class="rootClass" :aria-label="ariaLabel">
    <template v-for="item in layout" :key="item">
      <span v-if="item === 'total'" class="fit-pagination__total">共 {{ total }} 条</span>
      <button
        v-else-if="item === 'prev'"
        type="button"
        class="fit-pagination__prev"
        :disabled="currentPage <= 1 || disabled"
        aria-label="上一页"
        @click="handlePrev"
      >
        <slot name="prev">{{ prevText }}</slot>
      </button>
      <ul v-else-if="item === 'pager'" class="fit-pagination__pager">
        <li v-for="page in pages" :key="page" class="fit-pagination__pager-item">
          <button
            type="button"
            class="fit-pagination__item"
            :class="{ 'is-active': page === currentPage }"
            :aria-current="page === currentPage ? 'page' : undefined"
            :aria-label="`第 ${page} 页`"
            :disabled="disabled"
            @click="handlePageClick(page)"
          >
            {{ page }}
          </button>
        </li>
      </ul>
      <button
        v-else-if="item === 'next'"
        type="button"
        class="fit-pagination__next"
        :disabled="currentPage >= pageCount || disabled"
        aria-label="下一页"
        @click="handleNext"
      >
        <slot name="next">{{ nextText }}</slot>
      </button>
      <span v-else-if="item === 'jumper'" class="fit-pagination__jumper">
        前往
        <input
          class="fit-pagination__input"
          type="number"
          :value="currentPage"
          :min="1"
          :max="pageCount"
          :disabled="disabled"
          aria-label="前往页码"
          @change="onJumperCommit"
          @keydown.enter="onJumperCommit"
        />
        页
      </span>
      <span v-else-if="item === 'sizes'" class="fit-pagination__sizes">
        <select
          class="fit-pagination__select"
          :disabled="disabled"
          aria-label="每页条数"
          @change="onSizeChange"
        >
          <option
            v-for="option in pageSizeOptions"
            :key="option"
            :value="option"
            :selected="option === pageSize"
          >
            {{ option }} 条/页
          </option>
        </select>
      </span>
    </template>
  </nav>
</template>
