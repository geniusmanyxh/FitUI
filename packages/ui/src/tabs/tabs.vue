<script setup lang="ts" vapor>
import { computed, provide, ref, shallowRef, watch } from 'vue'
import { FitIcon } from '../icon'
import { useLocale } from '../locale'
import { TABS_CONTEXT_KEY, nextTabsId, type FitTabPaneEntry, type FitTabsContext } from './context'
import { tabsAddIcon, tabsCloseIcon } from './icons'
import type { FitTabItem, FitTabName, FitTabsProps } from './types'

const {
  tabs,
  modelValue,
  type = 'line',
  closable = false,
  addable = false,
  editable = false,
  scrollable = false,
  stretch = false,
  ariaLabel = undefined,
  beforeLeave,
} = defineProps<FitTabsProps>()
const { messages } = useLocale()
const resolvedAriaLabel = computed(() => ariaLabel ?? messages.value.tabs.ariaLabel)
const emit = defineEmits<{
  'update:modelValue': [value: FitTabName]
  change: [name: FitTabName]
  'tab-click': [name: FitTabName]
  'tab-add': []
  'tab-remove': [name: FitTabName]
}>()

const uid = nextTabsId()

// pane 注册表：FitTabPane 经 provide/inject 注册/注销（禁 VNode 插槽解析）
const panes = shallowRef<FitTabPaneEntry[]>([])
const dataMode = computed(() => (tabs?.length ?? 0) > 0)
const tabList = computed<FitTabItem[]>(() =>
  dataMode.value
    ? (tabs ?? [])
    : panes.value.map((pane) => ({
        name: pane.name.value,
        label: pane.label.value,
        disabled: pane.disabled.value,
        closable: pane.closable.value,
        lazy: pane.lazy.value,
      })),
)

// 非受控本地激活名；受控时 modelValue 优先
const localName = ref<FitTabName | undefined>(undefined)
const activeName = computed<FitTabName | undefined>(
  () => modelValue ?? localName.value ?? tabList.value[0]?.name,
)

// 数据模式 lazy：记录已激活过的标签，首次激活后保持挂载
const activated = shallowRef<Set<FitTabName>>(new Set())
watch(
  activeName,
  (name) => {
    if (name !== undefined && !activated.value.has(name)) {
      activated.value = new Set(activated.value).add(name)
    }
  },
  { immediate: true },
)

let pending = false
async function select(name: FitTabName) {
  if (pending) return
  const tab = tabList.value.find((item) => item.name === name)
  if (!tab || tab.disabled) return
  emit('tab-click', name)
  const old = activeName.value
  if (name === old) return
  if (beforeLeave) {
    pending = true
    try {
      if (!(await beforeLeave(name, old ?? name))) return
    } finally {
      pending = false
    }
  }
  localName.value = name
  emit('update:modelValue', name)
  emit('change', name)
}

function showClose(tab: FitTabItem): boolean {
  return tab.closable ?? (closable || editable)
}

function remove(name: FitTabName) {
  emit('tab-remove', name)
}

function tabId(name: FitTabName): string {
  return `${uid}-tab-${name}`
}
function panelId(name: FitTabName): string {
  return `${uid}-panel-${name}`
}

// 键盘：Left/Right 循环、Home/End 首尾（跳过 disabled）、Delete 移除可关闭标签
function onKeydown(event: KeyboardEvent) {
  const enabled = tabList.value.filter((tab) => !tab.disabled)
  if (!enabled.length) return
  const current = Math.max(
    0,
    enabled.findIndex((tab) => tab.name === activeName.value),
  )
  let target: FitTabItem | undefined
  switch (event.key) {
    case 'ArrowLeft':
      target = enabled[(current - 1 + enabled.length) % enabled.length]
      break
    case 'ArrowRight':
      target = enabled[(current + 1) % enabled.length]
      break
    case 'Home':
      target = enabled[0]
      break
    case 'End':
      target = enabled[enabled.length - 1]
      break
    case 'Delete':
    case 'Backspace': {
      const active = enabled.find((tab) => tab.name === activeName.value)
      if (active && showClose(active)) {
        event.preventDefault()
        remove(active.name)
      }
      return
    }
    default:
      return
  }
  event.preventDefault()
  if (target) {
    void select(target.name)
    document.getElementById(tabId(target.name))?.focus()
  }
}

const context: FitTabsContext = {
  uid,
  activeName,
  registerPane: (pane) => {
    panes.value = [...panes.value, pane]
  },
  unregisterPane: (pane) => {
    panes.value = panes.value.filter((item) => item !== pane)
  },
}
provide(TABS_CONTEXT_KEY, context)
</script>

<template>
  <div class="fit-tabs" :class="[`fit-tabs--${type}`, { 'is-stretch': stretch }]">
    <div class="fit-tabs__header">
      <div
        class="fit-tabs__nav"
        :class="{ 'is-scrollable': scrollable }"
        role="tablist"
        :aria-label="resolvedAriaLabel"
        @keydown="onKeydown"
      >
        <button
          v-for="tab in tabList"
          :key="tab.name"
          type="button"
          class="fit-tabs__tab"
          :class="{ 'is-active': tab.name === activeName }"
          role="tab"
          :id="tabId(tab.name)"
          :aria-selected="tab.name === activeName"
          :aria-controls="!tab.lazy || activated.has(tab.name) ? panelId(tab.name) : undefined"
          :tabindex="tab.name === activeName ? 0 : -1"
          :disabled="tab.disabled"
          @click="select(tab.name)"
        >
          <span class="fit-tabs__label">{{ tab.label }}</span>
          <span
            v-if="showClose(tab)"
            class="fit-tabs__close"
            aria-hidden="true"
            @click.stop="remove(tab.name)"
          >
            <FitIcon :icon="tabsCloseIcon" :size="14" />
          </span>
        </button>
      </div>
      <button
        v-if="addable || editable"
        type="button"
        class="fit-tabs__add"
        :aria-label="messages.tabs.add"
        @click="emit('tab-add')"
      >
        <FitIcon :icon="tabsAddIcon" :size="14" />
      </button>
    </div>
    <div class="fit-tabs__content">
      <template v-if="dataMode">
        <template v-for="tab in tabList">
          <div
            v-if="!tab.lazy || activated.has(tab.name)"
            :key="tab.name"
            v-show="tab.name === activeName"
            class="fit-tabs__pane"
            :class="{ 'is-active': tab.name === activeName }"
            role="tabpanel"
            :id="panelId(tab.name)"
            :aria-labelledby="tabId(tab.name)"
            tabindex="0"
          >
            <slot :name="tab.name" />
          </div>
        </template>
      </template>
      <slot v-else />
    </div>
  </div>
</template>
