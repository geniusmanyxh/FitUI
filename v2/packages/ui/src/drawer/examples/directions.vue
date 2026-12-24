<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDrawer } from '../index'
import type { FitDrawerPosition, FitDrawerSize } from '../types'

const open = ref(false)
const position = ref<FitDrawerPosition>('right')
const size = ref<FitDrawerSize>('md')
const positions: FitDrawerPosition[] = ['left', 'right', 'top', 'bottom']
function openAt(pos: FitDrawerPosition): void {
  position.value = pos
  open.value = true
}
</script>

<template>
  <FitConfigProvider>
    <div class="drawer-example">
      <FitButton
        v-for="pos in positions"
        :key="pos"
        :data-testid="`drw-dir-open-${pos}`"
        @click="openAt(pos)"
      >
        {{ pos }}
      </FitButton>
      <FitButton data-testid="drw-dir-size" @click="size = size === 'sm' ? 'lg' : 'sm'">
        尺寸 {{ size }}
      </FitButton>
      <span data-testid="drw-dir-state">{{ position }}/{{ size }}/{{ open ? '开' : '关' }}</span>
      <FitDrawer
        v-model:open="open"
        :position="position"
        :size="size"
        :title="`${position} 抽屉`"
        data-testid="drw-dir"
      >
        <p class="drawer-example__text">
          四方向贴边滑出：left/right 控制宽度，top/bottom 控制高度。
        </p>
      </FitDrawer>
    </div>
  </FitConfigProvider>
</template>
