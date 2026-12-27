<script setup lang="ts" vapor>
import { computed, defineVaporComponent, provide, shallowRef, useSlots } from 'vue'
import { useLocale } from '../locale'
import FitBreadcrumbItem from './breadcrumb-item.vue'
import {
  BREADCRUMB_CONTEXT_KEY,
  breadcrumbHref,
  isBreadcrumbLink,
  type FitBreadcrumbContext,
} from './context'
import type { FitBreadcrumbItemData, FitBreadcrumbProps } from './types'

const { separator = '/', items, router, ariaLabel = undefined } = defineProps<FitBreadcrumbProps>()
const { messages } = useLocale()
const resolvedAriaLabel = computed(() => ariaLabel ?? messages.value.breadcrumb.ariaLabel)
const emit = defineEmits<{
  click: [item: FitBreadcrumbItemData, index: number]
}>()
defineSlots<{
  default?: () => unknown
  separator?: () => unknown
  item?: (props: { item: FitBreadcrumbItemData; index: number }) => unknown
}>()
const slots = useSlots()

// item 注册表：FitBreadcrumbItem 经 provide/inject 注册/注销（禁 VNode 插槽解析）
const entries = shallowRef<symbol[]>([])

// separator 插槽经 defineVaporComponent 包装，供 item 内 <component :is> 渲染
const separatorComp = slots.separator ? defineVaporComponent(() => slots.separator!()) : null

function navigate(event: MouseEvent, item: FitBreadcrumbItemData) {
  if (item.to && !item.href && router) {
    event.preventDefault()
    if (item.replace) router.replace(item.to)
    else router.push(item.to)
  }
}

// 无 href 链接（对象 to 无 path）的键盘激活：合成 click 保持 click(item, index) 契约
function onDataEnter(event: KeyboardEvent, item: FitBreadcrumbItemData) {
  if (item.disabled || breadcrumbHref(item)) return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).click()
}

// 数据模式：emit 携带原 item 对象
function onDataClick(event: MouseEvent, item: FitBreadcrumbItemData, index: number) {
  if (item.disabled) {
    event.preventDefault()
    return
  }
  navigate(event, item)
  emit('click', item, index)
}

const context: FitBreadcrumbContext = {
  separator: computed(() => separator),
  separatorComp,
  router: computed(() => router),
  register: (entry) => {
    entries.value = [...entries.value, entry]
  },
  unregister: (entry) => {
    entries.value = entries.value.filter((item) => item !== entry)
  },
  indexOf: (entry) => entries.value.indexOf(entry),
  isLast: (entry) => entries.value.indexOf(entry) === entries.value.length - 1,
  onItemClick: (item, index) => emit('click', item, index),
}
provide(BREADCRUMB_CONTEXT_KEY, context)
</script>

<template>
  <nav class="fit-breadcrumb" :aria-label="resolvedAriaLabel">
    <ol class="fit-breadcrumb__list" role="list">
      <template v-if="items?.length">
        <li
          v-for="(item, index) in items"
          :key="index"
          class="fit-breadcrumb__item"
          :class="{ 'is-disabled': item.disabled, 'is-last': index === items.length - 1 }"
        >
          <a
            v-if="isBreadcrumbLink(item, router)"
            class="fit-breadcrumb__link"
            :href="breadcrumbHref(item)"
            :aria-current="index === items.length - 1 ? 'page' : undefined"
            :aria-disabled="item.disabled ? 'true' : undefined"
            :role="breadcrumbHref(item) ? undefined : 'link'"
            :tabindex="item.disabled ? -1 : breadcrumbHref(item) ? undefined : 0"
            @click="onDataClick($event, item, index)"
            @keydown.enter="onDataEnter($event, item)"
          >
            <slot name="item" :item="item" :index="index">{{ item.label }}</slot>
          </a>
          <span
            v-else
            class="fit-breadcrumb__text"
            :aria-current="index === items.length - 1 ? 'page' : undefined"
            :aria-disabled="item.disabled ? 'true' : undefined"
            @click="onDataClick($event, item, index)"
          >
            <slot name="item" :item="item" :index="index">{{ item.label }}</slot>
          </span>
          <span
            v-if="index < items.length - 1"
            class="fit-breadcrumb__separator"
            aria-hidden="true"
          >
            <component v-if="separatorComp" :is="separatorComp" />
            <template v-else>{{ separator }}</template>
          </span>
        </li>
      </template>
      <slot v-else />
    </ol>
  </nav>
</template>
