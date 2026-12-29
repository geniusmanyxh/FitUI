<script setup lang="ts" vapor>
import { FitTable } from '../../../../packages/ui/src/table/index'
import { batchColumns, batchRows, onBatchSelectionChange } from '../scenarios/table-batch-state'
</script>

<template>
  <FitTable
    :data="batchRows"
    :columns="batchColumns"
    row-key="id"
    @selection-change="onBatchSelectionChange"
  />
</template>
