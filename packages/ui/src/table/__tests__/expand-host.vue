<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：v-model:expandedRowKeys 受控展开与外部键集合更新
const props = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
  initialKeys?: (string | number)[]
  defaultExpandedRowKeys?: (string | number)[]
  tree?: {
    childrenKey?: string
    hasChildrenKey?: string
    lazy?: boolean
    load?: (row: FitTableRow) => Promise<FitTableRow[]> | FitTableRow[]
  }
}>()
const emit = defineEmits<{
  'expand-change': [keys: (string | number)[], row: FitTableRow, expanded: boolean]
  'update:expandedRowKeys': [keys: (string | number)[]]
}>()

const keys = ref<(string | number)[]>(props.initialKeys ?? [])
const table = ref<FitTableExpose | null>(null)

function setKeys(next: (string | number)[]) {
  keys.value = next
}
</script>

<template>
  <FitTable
    ref="table"
    v-model:expanded-row-keys="keys"
    :data="props.data"
    :columns="props.columns"
    :tree="props.tree"
    :default-expanded-row-keys="props.defaultExpandedRowKeys"
    row-key="id"
    @expand-change="(next, row, expanded) => emit('expand-change', next, row, expanded)"
    @update:expanded-row-keys="(next) => emit('update:expandedRowKeys', next)"
  >
    <template #expand="{ row, index }">
      <span class="expand-detail">{{ String(row.name) }}#{{ index }}</span>
    </template>
  </FitTable>
  <span class="keys-state">{{ keys.join(',') }}</span>
  <button class="set-keys-2" type="button" @click="setKeys([2])">set2</button>
  <button class="set-keys-empty" type="button" @click="setKeys([])">setEmpty</button>
</template>
