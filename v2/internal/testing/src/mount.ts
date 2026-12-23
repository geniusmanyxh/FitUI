import {
  createComponent,
  createTextNode,
  createVaporApp,
  defineVaporComponent,
  nextTick,
  reactive,
} from 'vue'
import type { Block, VaporComponent } from 'vue'
import { setTheme } from './theme'
import type { FitTestThemeMode } from './theme'

/** 插槽内容：字符串（文本节点）、Vapor 组件，或返回 Block 的原始插槽函数。 */
export type VaporSlotInput = string | VaporComponent | (() => Block)

/** mountVapor 选项。 */
export interface MountVaporOptions {
  /** 初始 props；on* 键视为事件处理器，与 emitted 记录同时生效。 */
  props?: Record<string, unknown>
  /** 透传 attrs（单根组件自动落到根元素）。 */
  attrs?: Record<string, unknown>
  /** 插槽：默认插槽键为 default，具名插槽用插槽名。 */
  slots?: Record<string, VaporSlotInput>
  /** 应用级 provide，支持 Symbol 键。 */
  provide?: Record<string | symbol, unknown>
  /** 在容器上设置 data-fit-theme 主题约定属性。 */
  theme?: FitTestThemeMode
  /** 容器挂载的父节点，默认 document.body。 */
  attachTo?: HTMLElement
}

/** mountVapor 返回的测试句柄。 */
export interface VaporMountResult {
  /** 挂载容器（unmount 后从 DOM 移除）。 */
  container: HTMLElement
  /**
   * 合并更新 props 并等待渲染。支持组件声明的全部 prop 键（含初始未传者）；
   * 未声明的全新键需重新挂载（Vapor props 源在挂载时初始化）。
   */
  setProps: (props: Record<string, unknown>) => Promise<void>
  /** Vapor 更新由响应式驱动；rerender 仅等待并刷新待处理更新。 */
  rerender: () => Promise<void>
  /** 事件记录：事件名 → 每次触发的参数数组。含受控 model 的 update:* 事件。 */
  emitted: () => Record<string, unknown[][]>
  /** 卸载应用并移除容器，触发组件清理钩子。 */
  unmount: () => void
}

function isEventProp(key: string): boolean {
  return /^on[A-Z]/.test(key)
}

function toHandlerKey(event: string): string {
  return `on${event.charAt(0).toUpperCase()}${event.slice(1)}`
}

function toEventName(handlerKey: string): string {
  const body = handlerKey.slice(2)
  return `${body.charAt(0).toLowerCase()}${body.slice(1)}`
}

/** 读取组件公开 emits 声明（defineEmits/defineModel 编译产物），不触碰实例私有结构。 */
function collectEmitNames(component: VaporComponent): string[] {
  const raw = (component as { emits?: string[] | Record<string, unknown> }).emits
  if (!raw) return []
  return Array.isArray(raw) ? raw : Object.keys(raw)
}

/** 读取组件公开 props 声明键，保证初始未传的声明 prop 也能被 setProps 响应式更新。 */
function collectPropKeys(component: VaporComponent): string[] {
  const raw = (component as { props?: string[] | Record<string, unknown> }).props
  if (!raw) return []
  return Array.isArray(raw) ? raw : Object.keys(raw)
}

function isVaporComponent(value: unknown): value is VaporComponent {
  return (
    (typeof value === 'object' &&
      value !== null &&
      (value as { __vapor?: boolean }).__vapor === true) ||
    (typeof value === 'function' && (value as { __vapor?: boolean }).__vapor === true)
  )
}

function buildSlots(slots: Record<string, VaporSlotInput>): Record<string, () => Block> {
  const rawSlots: Record<string, () => Block> = {}
  for (const [name, value] of Object.entries(slots)) {
    if (typeof value === 'string') {
      rawSlots[name] = () => createTextNode(value)
    } else if (isVaporComponent(value)) {
      rawSlots[name] = () => createComponent(value, null, null, true)
    } else {
      rawSlots[name] = value
    }
  }
  return rawSlots
}

/**
 * 用真实 createVaporApp 挂载 Vapor 组件的测试宿主。
 * props 以响应式 getter 传入（与 Vapor 编译产物同形态），支持 setProps 响应式更新；
 * 声明事件自动记录到 emitted()，用户 on* 处理器同时透传。
 * 受控 model：传入 modelValue 时记录 update:modelValue，需 setProps 回流；
 * 未传 modelValue 时不注入 update 监听，保持组件本地 model 语义。
 */
export function mountVapor(
  Component: VaporComponent,
  options: MountVaporOptions = {},
): VaporMountResult {
  const state = reactive({
    props: { ...options.props } as Record<string, unknown>,
    attrs: { ...options.attrs } as Record<string, unknown>,
  })
  const events: Record<string, unknown[][]> = {}

  const rawProps: Record<string, unknown> = {}
  const propKeys = new Set([...Object.keys(state.props), ...collectPropKeys(Component)])
  for (const key of propKeys) {
    if (!isEventProp(key)) rawProps[key] = () => state.props[key]
  }
  for (const key of Object.keys(state.attrs)) {
    rawProps[key] = () => state.attrs[key]
  }

  const handlerKeys = new Set(Object.keys(state.props).filter(isEventProp))
  for (const name of collectEmitNames(Component)) {
    // update:* 仅在受控（父级传入对应 prop 或 on* 处理器）时注入记录器，
    // 避免把非受控 model 误判为父级控制
    if (name.startsWith('update:')) {
      const propKey = name.slice('update:'.length)
      const controlled = propKey in state.props || toHandlerKey(name) in state.props
      if (!controlled) continue
    }
    handlerKeys.add(toHandlerKey(name))
  }
  for (const key of handlerKeys) {
    const name = toEventName(key)
    rawProps[key] = (...args: unknown[]) => {
      ;(events[name] ??= []).push(args)
      const user = state.props[key]
      if (typeof user === 'function') user(...args)
    }
  }

  const rawSlots = options.slots ? buildSlots(options.slots) : null
  // 函数式 Vapor 宿主：setup 直接返回目标组件 Block，与编译产物 createComponent 同形态
  const Host = defineVaporComponent(() => createComponent(Component, rawProps, rawSlots, true))
  const app = createVaporApp(Host)
  const provide = options.provide
  if (provide) {
    for (const key of Reflect.ownKeys(provide)) {
      app.provide(key, provide[key as string | symbol])
    }
  }

  const container = document.createElement('div')
  if (options.theme) setTheme(container, options.theme)
  ;(options.attachTo ?? document.body).appendChild(container)
  app.mount(container)

  return {
    container,
    async setProps(props) {
      Object.assign(state.props, props)
      await nextTick()
    },
    async rerender() {
      await nextTick()
    },
    // 返回浅拷贝快照，防止调用方修改返回值污染内部事件记录
    emitted: () => ({ ...events }),
    unmount() {
      app.unmount()
      container.remove()
    },
  }
}
