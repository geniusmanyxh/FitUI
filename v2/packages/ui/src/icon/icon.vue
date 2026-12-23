<script setup lang="ts" vapor>
import { computed, useTemplateRef, watchEffect } from 'vue'
import { getRegisteredIcon } from './registry'
import { sanitizeSvgBody } from './sanitize'
import type { FitIconProps } from './types'

const { icon, name, size = 16, label } = defineProps<FitIconProps>()

// icon 对象优先；name 走显式注册表（未注册告警并渲染空图标）
const data = computed(() => icon ?? (name ? getRegisteredIcon(name) : undefined))
const nodes = computed(() => (data.value ? sanitizeSvgBody(data.value.body) : []))

const rootRef = useTemplateRef<SVGSVGElement>('root')
// sync flush：模板 ref 在 post-render 队列写入，pre-flush 会晚一拍导致首帧空图标
watchEffect(
  () => {
    const svg = rootRef.value
    if (!svg) return
    // importNode 跨 document 深拷贝清洗后的节点，响应式替换全部内容
    svg.replaceChildren(...nodes.value.map((node) => document.importNode(node, true)))
  },
  { flush: 'sync' },
)
</script>

<template>
  <svg
    ref="root"
    class="fit-icon"
    :data-size="size"
    :viewBox="data?.viewBox ?? '0 0 24 24'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  />
</template>
