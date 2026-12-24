<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitTooltip } from '../index'
import type { FitPlacement } from '../index'

const placements: FitPlacement[] = [
  'top-start',
  'top',
  'top-end',
  'left-start',
  'left',
  'left-end',
  'right-start',
  'right',
  'right-end',
  'bottom-start',
  'bottom',
  'bottom-end',
]
</script>

<template>
  <FitConfigProvider>
    <div class="tooltip-placement-example">
      <FitTooltip
        v-for="p in placements"
        :key="p"
        :content="`方位 ${p}`"
        :placement="p"
        :data-testid="`tip-pl-${p}`"
      >
        <FitButton :data-testid="`tip-pl-${p}-trigger`">{{ p }}</FitButton>
      </FitTooltip>
    </div>
  </FitConfigProvider>
</template>

<style>
.tooltip-placement-example {
  display: grid;
  grid-template-columns: repeat(3, max-content);
  gap: var(--fit-space-16);
  justify-content: center;
  padding: var(--fit-space-48) var(--fit-space-16);
  font-family: var(--fit-font-family);
}
</style>
