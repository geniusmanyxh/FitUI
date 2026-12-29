<script setup lang="ts" vapor>
import { computed, provide, ref, shallowRef, watch } from 'vue'
import { useLocale } from '../locale'
import MenuItems from './menu-items.vue'
import { MENU_CONTEXT_KEY, type FitMenuContext, type FitMenuEntry } from './context'
import type { FitMenuProps } from './types'

const {
  mode = 'vertical',
  collapse = false,
  items,
  modelValue,
  defaultOpeneds,
  uniqueOpened = false,
  menuTrigger = 'click',
  ariaLabel = undefined,
} = defineProps<FitMenuProps>()
const { messages } = useLocale()
const resolvedAriaLabel = computed(() => ariaLabel ?? messages.value.menu.ariaLabel)
const emit = defineEmits<{
  'update:modelValue': [key: string]
  select: [key: string]
  open: [key: string]
  close: [key: string]
}>()

// 菜单项注册表：FitMenuItem/FitSubMenu 经 provide/inject 注册/注销（禁 VNode 插槽解析）
const entries = shallowRef<FitMenuEntry[]>([])

// 非受控本地激活项；受控时 modelValue 优先
const localActive = ref<string | undefined>(undefined)
const activeIndex = computed(() => modelValue ?? localActive.value)

const opened = ref<string[]>([...(defaultOpeneds ?? [])])
watch(
  () => defaultOpeneds,
  (value) => {
    opened.value = [...(value ?? [])]
  },
)

function select(index: string) {
  const entry = entries.value.find((item) => item.index === index)
  if (entry?.disabled.value) return
  localActive.value = index
  emit('update:modelValue', index)
  emit('select', index)
  // horizontal：选中后收起全部已展开子菜单，避免下拉残留遮挡后续内容
  if (mode === 'horizontal') {
    // close() 以 filter 重赋值 opened，不改被迭代数组，直接迭代安全
    for (const key of opened.value) close(key)
  }
}

function close(index: string) {
  if (!opened.value.includes(index)) return
  opened.value = opened.value.filter((key) => key !== index)
  emit('close', index)
}

function open(index: string) {
  // 折叠态子菜单内容恒隐藏：不展开、不 emit open（事件与视觉状态一致）
  if (collapse) return
  if (opened.value.includes(index)) return
  const entry = entries.value.find((item) => item.index === index)
  if (entry?.disabled.value) return
  // uniqueOpened：关闭同级（同 parent）其他已展开子菜单
  if (uniqueOpened) {
    const parent = entry?.parent ?? null
    for (const other of entries.value) {
      if (
        other.type === 'submenu' &&
        other.index !== index &&
        other.parent === parent &&
        opened.value.includes(other.index)
      ) {
        close(other.index)
      }
    }
  }
  opened.value = [...opened.value, index]
  emit('open', index)
}

function toggle(index: string) {
  if (opened.value.includes(index)) close(index)
  else open(index)
}

// 键盘导航：可见且可用条目按 DOM 顺序排列（jsdom 无 offsetParent，visible 逻辑计算）
function visibleEntries(): FitMenuEntry[] {
  return entries.value
    .filter((entry) => entry.visible.value && !entry.disabled.value && entry.el())
    .sort((a, b) => {
      const ea = a.el() as HTMLButtonElement
      const eb = b.el() as HTMLButtonElement
      return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    })
}

function onKeydown(event: KeyboardEvent) {
  const list = visibleEntries()
  if (!list.length) return
  const active = document.activeElement
  const current = list.findIndex((entry) => entry.el() === active)
  const vertical = mode === 'vertical'
  const nextKey = vertical ? 'ArrowDown' : 'ArrowRight'
  const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft'
  const expandKey = vertical ? 'ArrowRight' : 'ArrowDown'
  const collapseKey = vertical ? 'ArrowLeft' : 'ArrowUp'
  let target: FitMenuEntry | undefined
  switch (event.key) {
    case nextKey:
      target = current < 0 ? list[0] : list[(current + 1) % list.length]
      break
    case prevKey:
      target = current < 0 ? list[list.length - 1] : list[(current - 1 + list.length) % list.length]
      break
    case 'Home':
      target = list[0]
      break
    case 'End':
      target = list[list.length - 1]
      break
    case expandKey: {
      const entry = list.find((item) => item.el() === active)
      if (entry?.type === 'submenu') {
        event.preventDefault()
        open(entry.index)
      }
      return
    }
    case collapseKey: {
      const entry = entries.value.find((item) => item.el() === active)
      if (!entry) return
      event.preventDefault()
      // 已展开的子菜单标题：收起自身；否则收起最近父级并聚焦父标题
      if (entry.type === 'submenu' && opened.value.includes(entry.index)) {
        close(entry.index)
        return
      }
      if (entry.parent) {
        close(entry.parent)
        entries.value
          .find((item) => item.index === entry.parent)
          ?.el()
          ?.focus()
      }
      return
    }
    default:
      return
  }
  event.preventDefault()
  target?.el()?.focus()
}

const context: FitMenuContext = {
  mode: computed(() => mode),
  collapse: computed(() => collapse),
  menuTrigger: computed(() => menuTrigger),
  activeIndex,
  openedKeys: computed(() => opened.value),
  select,
  toggle,
  open,
  close,
  register: (entry) => {
    entries.value = [...entries.value, entry]
  },
  unregister: (entry) => {
    entries.value = entries.value.filter((item) => item !== entry)
  },
}
provide(MENU_CONTEXT_KEY, context)
</script>

<template>
  <nav
    class="fit-menu"
    :class="[`fit-menu--${mode}`, { 'is-collapsed': collapse }]"
    :aria-label="resolvedAriaLabel"
    @keydown="onKeydown"
  >
    <ul class="fit-menu__list" role="list">
      <MenuItems v-if="items?.length" :items="items" />
      <slot v-else />
    </ul>
  </nav>
</template>
