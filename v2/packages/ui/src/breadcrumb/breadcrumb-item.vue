<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onUnmounted } from 'vue'
import { BREADCRUMB_CONTEXT_KEY, breadcrumbHref, isBreadcrumbLink } from './context'
import type { FitBreadcrumbItemProps } from './types'

const { label, to, href, replace = false, disabled = false } = defineProps<FitBreadcrumbItemProps>()
const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const breadcrumb = hasInjectionContext() ? inject(BREADCRUMB_CONTEXT_KEY, null) : null

// 注册进 FitBreadcrumb（provide/inject，禁 VNode 插槽解析）；卸载即注销
const entry = Symbol('fit-breadcrumb-item')
if (breadcrumb) {
  breadcrumb.register(entry)
  onUnmounted(() => breadcrumb.unregister(entry))
}

const index = computed(() => breadcrumb?.indexOf(entry) ?? 0)
const isLast = computed(() => breadcrumb?.isLast(entry) ?? true)
const isLink = computed(() => isBreadcrumbLink({ to, href }, breadcrumb?.router.value))
const hrefAttr = computed(() => breadcrumbHref({ to, href }))

function onClick(event: MouseEvent) {
  if (disabled) {
    event.preventDefault()
    return
  }
  if (to && !href && breadcrumb?.router.value) {
    event.preventDefault()
    if (replace) breadcrumb.router.value.replace(to)
    else breadcrumb.router.value.push(to)
  }
  emit('click', event)
  breadcrumb?.onItemClick({ label, to, href, replace, disabled }, index.value)
}

// 无 href 链接（对象 to 无 path）的键盘激活：合成 click 保持 click(event) 契约
function onEnter(event: KeyboardEvent) {
  if (disabled || hrefAttr.value) return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).click()
}
</script>

<template>
  <li class="fit-breadcrumb__item" :class="{ 'is-disabled': disabled, 'is-last': isLast }">
    <a
      v-if="isLink"
      class="fit-breadcrumb__link"
      :href="hrefAttr"
      :aria-current="isLast ? 'page' : undefined"
      :aria-disabled="disabled ? 'true' : undefined"
      :role="hrefAttr ? undefined : 'link'"
      :tabindex="disabled ? -1 : hrefAttr ? undefined : 0"
      @click="onClick"
      @keydown.enter="onEnter"
    >
      <slot>{{ label }}</slot>
    </a>
    <span
      v-else
      class="fit-breadcrumb__text"
      :aria-current="isLast ? 'page' : undefined"
      :aria-disabled="disabled ? 'true' : undefined"
      @click="onClick"
    >
      <slot>{{ label }}</slot>
    </span>
    <span v-if="!isLast" class="fit-breadcrumb__separator" aria-hidden="true">
      <component v-if="breadcrumb?.separatorComp" :is="breadcrumb.separatorComp" />
      <template v-else>{{ breadcrumb?.separator.value ?? '/' }}</template>
    </span>
  </li>
</template>
