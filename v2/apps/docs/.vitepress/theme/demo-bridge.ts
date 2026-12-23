// DemoFrame ↔ Playground postMessage 桥接（纯逻辑，无 Vue 依赖，jsdom 可单测）。
// 协议唯一事实源：packages/shared/src/demo-protocol.ts（ADR-003 第 1 节）。
// 入站校验顺序：event.origin → event.source → 结构（isFitDemoMessage）→ 示例 id。
import { FIT_DEMO_SOURCE, FIT_DEMO_PROTOCOL_VERSION, isFitDemoMessage } from '@fit-internal/shared'

/** 父页面 → iframe 命令载荷（source/version/id 由桥接补齐）。 */
export type DemoCommandPayload =
  | { type: 'demo:update-props'; props: Record<string, unknown> }
  | { type: 'demo:update-theme'; theme: 'light' | 'dark' }
  | { type: 'demo:reset' }

export interface DemoBridgeOptions {
  /** 演示 ID：基础 core/<dir>/<name>，AI ai/<dir>/<name> */
  demo: string
  /** Playground 基址的 origin，入站校验与出站 targetOrigin 共用 */
  origin: string
  /** 目标 iframe 的 contentWindow（可能尚未挂载，返回 null） */
  getFrameWindow: () => Window | null
  onReady?: (height: number) => void
  onResize?: (height: number) => void
  onError?: (message: string) => void
}

export interface DemoBridge {
  /** 发送命令到 iframe（窗口不可用时静默忽略） */
  send: (payload: DemoCommandPayload) => void
  /** 移除 message 监听（组件卸载时必须调用） */
  dispose: () => void
}

export function createDemoBridge(options: DemoBridgeOptions): DemoBridge {
  const { demo, origin, getFrameWindow, onReady, onResize, onError } = options

  function handleMessage(event: MessageEvent) {
    if (event.origin !== origin) return
    const frameWindow = getFrameWindow()
    if (!frameWindow || event.source !== frameWindow) return
    if (!isFitDemoMessage(event.data)) return
    const message = event.data
    if (message.id !== demo) return
    switch (message.type) {
      case 'demo:ready':
        onReady?.(message.height)
        break
      case 'demo:resize':
        onResize?.(message.height)
        break
      case 'demo:error':
        onError?.(message.message)
        break
      default:
        // 命令类消息不属于入站事件，忽略
        break
    }
  }

  window.addEventListener('message', handleMessage)

  return {
    send(payload) {
      const frameWindow = getFrameWindow()
      if (!frameWindow) return
      frameWindow.postMessage(
        {
          source: FIT_DEMO_SOURCE,
          version: FIT_DEMO_PROTOCOL_VERSION,
          id: demo,
          ...payload,
        },
        origin,
      )
    },
    dispose() {
      window.removeEventListener('message', handleMessage)
    },
  }
}

// 模块级注册表：DemoPanel 按演示 ID 路由命令到页面内全部 DemoFrame。
const registry = new Map<string, Set<DemoBridge>>()

export function registerDemoBridge(demo: string, bridge: DemoBridge): void {
  let set = registry.get(demo)
  if (!set) {
    set = new Set()
    registry.set(demo, set)
  }
  set.add(bridge)
}

export function unregisterDemoBridge(demo: string, bridge: DemoBridge): void {
  const set = registry.get(demo)
  if (!set) return
  set.delete(bridge)
  if (set.size === 0) registry.delete(demo)
}

export function sendDemoCommand(demo: string, payload: DemoCommandPayload): void {
  const set = registry.get(demo)
  if (!set) return
  for (const bridge of set) bridge.send(payload)
}
