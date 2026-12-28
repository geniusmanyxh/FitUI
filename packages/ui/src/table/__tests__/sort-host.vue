<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：命令式排序入口与 sort/sort-change 事件记录
const props = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
  remoteSort?: boolean
  defaultSort?: { prop: string; order: 'ascending' | 'descending' }
}>()
const emit = defineEmits<{
  sort: [prop: string, order: 'ascending' | 'descending']
  'sort-change': [state: { prop: string; order: 'ascending' | 'descending' } | null]
}>()

const table = ref<FitTableExpose | null>(null)
</script>

<template>
  <FitTable
    ref="table"
    :data="props.data"
    :columns="props.columns"
    :remote-sort="props.remoteSort"
    :default-sort="props.defaultSort"
    row-key="id"
    @sort="(prop, order) => emit('sort', prop, order)"
    @sort-change="(state) => emit('sort-change', state)"
  />
  <button class="sort-asc" type="button" @click="table?.sort('age', 'ascending')">asc</button>
  <button class="sort-desc" type="button" @click="table?.sort('age', 'descending')">desc</button>
  <button class="clear-sort" type="button" @click="table?.clearSort()">clearSort</button>
</template>
