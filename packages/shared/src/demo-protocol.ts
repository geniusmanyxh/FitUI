// DemoFrame ↔ Playground iframe postMessage 协议（Lead 冻结，D01/D02 共同遵守）。
// 事件名对齐开发计划 9.5；所有消息携带 source/version/id。
// 接收方必须先校验 event.origin，再校验结构；只传递可序列化属性，禁止执行消息中的代码。

export const FIT_DEMO_SOURCE = 'fit-demo' as const
export const FIT_DEMO_PROTOCOL_VERSION = 1 as const

/** iframe → 父页面：示例就绪 */
export interface FitDemoReadyEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:ready'
  height: number
}

/** iframe → 父页面：高度变化（ResizeObserver 驱动） */
export interface FitDemoResizeEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:resize'
  height: number
}

/** iframe → 父页面：运行时错误（父页面展示错误态而非白屏） */
export interface FitDemoErrorEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:error'
  message: string
}

/** 父页面 → iframe：更新示例 Props（可序列化键值） */
export interface FitDemoUpdatePropsEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:update-props'
  props: Record<string, unknown>
}

/** 父页面 → iframe：切换主题 */
export interface FitDemoUpdateThemeEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:update-theme'
  theme: 'light' | 'dark'
}

/** 父页面 → iframe：重置示例到初始状态 */
export interface FitDemoResetEvent {
  source: typeof FIT_DEMO_SOURCE
  version: typeof FIT_DEMO_PROTOCOL_VERSION
  id: string
  type: 'demo:reset'
}

export type FitDemoEvent = FitDemoReadyEvent | FitDemoResizeEvent | FitDemoErrorEvent
export type FitDemoCommand = FitDemoUpdatePropsEvent | FitDemoUpdateThemeEvent | FitDemoResetEvent
export type FitDemoMessage = FitDemoEvent | FitDemoCommand

/** 结构校验（不校验 origin，调用方须先核对 event.origin）。 */
export function isFitDemoMessage(data: unknown): data is FitDemoMessage {
  if (typeof data !== 'object' || data === null) return false
  const m = data as Record<string, unknown>
  if (m.source !== FIT_DEMO_SOURCE || m.version !== FIT_DEMO_PROTOCOL_VERSION) return false
  if (typeof m.id !== 'string' || m.id.length === 0) return false
  switch (m.type) {
    case 'demo:ready':
    case 'demo:resize':
      return typeof m.height === 'number'
    case 'demo:error':
      return typeof m.message === 'string'
    case 'demo:update-props':
      return typeof m.props === 'object' && m.props !== null
    case 'demo:update-theme':
      return m.theme === 'light' || m.theme === 'dark'
    case 'demo:reset':
      return true
    default:
      return false
  }
}
