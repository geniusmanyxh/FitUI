<script setup lang="ts" vapor>
import { computed, defineVaporComponent, useSlots, type Block } from 'vue'
import type { FitSize } from '@fit-internal/theme'
import type { FitSpaceAlign, FitSpaceJustify, FitSpaceProps } from './types'

const {
  direction = 'horizontal',
  size: sizeProp = 'md',
  wrap = false,
  align,
  justify = 'start',
  split,
  block = false,
} = defineProps<FitSpaceProps>()
defineSlots<{
  default?: () => Block
  split?: () => Block
}>()
const slots = useSlots() as unknown as {
  default?: () => Block
  split?: () => Block
}

// 内部块渲染器：将默认插槽返回的 Vapor Block 渲染进子项容器（不解析 VNode）
const BlockRenderer = defineVaporComponent((props: { block: Block }) => props.block, {
  props: ['block'],
})

function flattenBlocks(block: Block | undefined): Block[] {
  if (!block) return []
  if (Array.isArray(block)) return block.flatMap((item) => flattenBlocks(item))
  return [block]
}

// 调用默认插槽一次生成块列表；Vapor 插槽函数返回 Block（节点/片段/组件实例/数组）
const blocks = flattenBlocks(slots.default?.())

const resolvedDirection = computed(() => (direction === 'vertical' ? 'vertical' : 'horizontal'))

const resolvedSize = computed<FitSize | number>(() => {
  if (typeof sizeProp === 'number') return Number.isFinite(sizeProp) ? Math.max(0, sizeProp) : 'md'
  return sizeProp === 'sm' || sizeProp === 'lg' ? sizeProp : 'md'
})

const resolvedAlign = computed<FitSpaceAlign>(() => {
  if (
    align === 'start' ||
    align === 'center' ||
    align === 'end' ||
    align === 'baseline' ||
    align === 'stretch'
  ) {
    return align
  }
  return resolvedDirection.value === 'vertical' ? 'stretch' : 'center'
})

const resolvedJustify = computed<FitSpaceJustify>(() => {
  if (
    justify === 'center' ||
    justify === 'end' ||
    justify === 'between' ||
    justify === 'around' ||
    justify === 'evenly'
  ) {
    return justify
  }
  return 'start'
})

const hasSplit = computed(() => !!slots.split || (split !== undefined && split !== ''))

const rootClass = computed(() => [
  'fit-space',
  `fit-space--${resolvedDirection.value}`,
  typeof resolvedSize.value === 'string' ? `fit-space--${resolvedSize.value}` : undefined,
  `fit-space--align-${resolvedAlign.value}`,
  `fit-space--justify-${resolvedJustify.value}`,
  {
    'is-wrap': wrap,
    'is-block': block,
  },
])

const rootStyle = computed(() =>
  typeof resolvedSize.value === 'number'
    ? { '--_fit-space-gap': `${resolvedSize.value}px` }
    : undefined,
)
</script>

<template>
  <div :class="rootClass" :style="rootStyle">
    <template v-for="(block, index) in blocks" :key="index">
      <div class="fit-space__item">
        <BlockRenderer :block="block" />
      </div>
      <span
        v-if="hasSplit && index < blocks.length - 1"
        class="fit-space__split"
        aria-hidden="true"
      >
        <slot name="split">{{ split }}</slot>
      </span>
    </template>
  </div>
</template>
