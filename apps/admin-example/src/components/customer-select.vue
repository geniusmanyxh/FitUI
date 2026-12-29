<script setup lang="ts" vapor>
import { onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { FitSelect, type FitSelectOption } from '@geniusmanyxh/fit-ui/select'
import { adminStore } from '../store'
import type { Customer } from '../types'

const props = defineProps<{
  modelValue?: string
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  label?: string
  required?: boolean
  testId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const store = adminStore
const options = shallowRef<FitSelectOption[]>([])
const customerMeta = shallowRef<Record<string, string>>({})
const loading = ref(false)
const error = ref(false)
const lastQuery = ref('')
let debounceTimer: ReturnType<typeof setTimeout> | undefined
let requestSeq = 0
const disposeController = new AbortController()

function clearDebounce(): void {
  if (debounceTimer !== undefined) {
    clearTimeout(debounceTimer)
    debounceTimer = undefined
  }
}

function isAbortError(caught: unknown): boolean {
  return (
    typeof caught === 'object' &&
    caught !== null &&
    'name' in caught &&
    (caught as { name?: unknown }).name === 'AbortError'
  )
}

function toOptions(list: Customer[]): FitSelectOption[] {
  return list.map((customer) => ({ value: customer.id, label: customer.name }))
}

function toMeta(list: Customer[]): Record<string, string> {
  const meta: Record<string, string> = {}
  for (const customer of list) meta[customer.id] = `${customer.region} · ${customer.contact}`
  return meta
}

async function loadCustomers(query: string): Promise<void> {
  const seq = ++requestSeq
  loading.value = true
  error.value = false
  try {
    const list = await store.api.searchCustomers(query, disposeController.signal)
    if (seq !== requestSeq) {
      store.recordDiscarded('客户搜索', `请求 #${seq} 晚于 #${requestSeq} 返回`)
      return
    }
    options.value = toOptions(list)
    customerMeta.value = toMeta(list)
    loading.value = false
  } catch (caught) {
    if (isAbortError(caught)) return
    if (seq !== requestSeq) {
      store.recordDiscarded('客户搜索', `请求 #${seq} 迟到失败`)
      return
    }
    loading.value = false
    error.value = true
  }
}

function onSearch(query: string): void {
  lastQuery.value = query
  clearDebounce()
  requestSeq += 1
  loading.value = true
  error.value = false
  debounceTimer = setTimeout(() => {
    debounceTimer = undefined
    void loadCustomers(query)
  }, 250)
}

function onRetry(): void {
  clearDebounce()
  void loadCustomers(lastQuery.value)
}

function onUpdate(value: string | number | (string | number)[]): void {
  const next = typeof value === 'string' || typeof value === 'number' ? String(value) : ''
  const hadPendingSearch = debounceTimer !== undefined || loading.value
  clearDebounce()
  if (hadPendingSearch) void loadCustomers('')
  emit('update:modelValue', next)
  emit('change', next)
}

onMounted(() => {
  void loadCustomers('')
})

onUnmounted(() => {
  clearDebounce()
  requestSeq += 1
  disposeController.abort()
})
</script>

<template>
  <FitSelect
    :model-value="props.modelValue ?? ''"
    :options="options"
    remote
    :clearable="props.clearable ?? true"
    :loading="loading"
    :error="error"
    error-text="客户列表加载失败"
    :placeholder="props.placeholder ?? '搜索并选择客户'"
    :disabled="props.disabled ?? false"
    :label="props.label ?? '客户'"
    :required="props.required ?? false"
    :data-testid="props.testId"
    @search="onSearch"
    @retry="onRetry"
    @update:model-value="onUpdate"
  >
    <template #option="{ option }">
      <span class="customer-option">
        <span class="customer-option__name">{{ option.label }}</span>
        <span class="customer-option__meta">{{ customerMeta[String(option.value)] ?? '' }}</span>
      </span>
    </template>
  </FitSelect>
</template>

<style scoped>
.customer-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
  width: 100%;
  min-width: 0;
}

.customer-option__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-option__meta {
  flex: none;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
