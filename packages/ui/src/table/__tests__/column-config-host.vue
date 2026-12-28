<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableExpose, FitTableRow } from '../types'

// 测试宿主：列配置 expose 方法（显示隐藏 / 顺序调整）
const props = defineProps<{
  data?: FitTableRow[]
  columns?: FitTableColumn[]
}>()
const table = ref<FitTableExpose | null>(null)
</script>

<template>
  <FitTable ref="table" :data="props.data" :columns="props.columns" row-key="id" />
  <button class="hide-age" type="button" @click="table?.setColumnVisible('age', false)">
    hideAge
  </button>
  <button class="show-age" type="button" @click="table?.setColumnVisible('age', true)">
    showAge
  </button>
  <button class="hide-missing" type="button" @click="table?.setColumnVisible('missing', false)">
    hideMissing
  </button>
  <button class="show-city" type="button" @click="table?.setColumnVisible('city', true)">
    showCity
  </button>
  <button class="hide-city" type="button" @click="table?.setColumnVisible('city', false)">
    hideCity
  </button>
  <button class="order-city-first" type="button" @click="table?.setColumnOrder(['city', 'name'])">
    cityFirst
  </button>
  <button
    class="order-default"
    type="button"
    @click="table?.setColumnOrder(['id', 'name', 'age', 'city'])"
  >
    defaultOrder
  </button>
  <button class="order-unknown" type="button" @click="table?.setColumnOrder(['missing', 'city'])">
    unknownOrder
  </button>
</template>
