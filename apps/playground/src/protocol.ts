import {
  FIT_DEMO_PROTOCOL_VERSION,
  FIT_DEMO_SOURCE,
  isFitDemoMessage,
  type FitDemoCommand,
  type FitDemoEvent,
} from '../../../packages/shared/src/demo-protocol'

// DemoFrame ↔ Playground postMessage 协议（ADR-003 第 1 节）。
// 仅接受 ?parentOrigin= 声明的父页面来源；先校验 origin/source，再校验结构与演示 ID。

/** 规范化 parentOrigin：仅接受 http/https 绝对来源；'*' 或不可解析串视为未声明（null）。 */
function resolveParentOrigin(raw: string | null): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

const parentOrigin = resolveParentOrigin(
  new URLSearchParams(window.location.search).get('parentOrigin'),
)

let currentId = ''
let ready = false
let lastHeight = -1
let commandHandler: ((command: FitDemoCommand) => void) | null = null

/** 切换当前演示 ID（进入演示页/返回首页时调用），并复位就绪与高度去重状态。 */
export function setDemoId(id: string): void {
  currentId = id
  ready = false
  lastHeight = -1
}

function sendEvent(event: FitDemoEvent): void {
  if (!parentOrigin) return
  window.parent.postMessage(event, parentOrigin)
}

function measureHeight(): number {
  // 用 body 内容高度而非 documentElement（后者被视口高度钳制，iframe 场景会失真）
  return Math.ceil(document.body.scrollHeight)
}

/** 示例挂载完成后发送 demo:ready（含当前内容高度）。 */
export function notifyReady(): void {
  if (!currentId) return
  ready = true
  lastHeight = measureHeight()
  sendEvent({
    source: FIT_DEMO_SOURCE,
    version: FIT_DEMO_PROTOCOL_VERSION,
    id: currentId,
    type: 'demo:ready',
    height: lastHeight,
  })
}

/** 加载失败/运行时错误发送 demo:error（父页面展示错误态而非白屏）。 */
export function notifyError(message: string): void {
  if (!currentId) return
  sendEvent({
    source: FIT_DEMO_SOURCE,
    version: FIT_DEMO_PROTOCOL_VERSION,
    id: currentId,
    type: 'demo:error',
    message,
  })
}

/** 注册命令处理器（app.vue 挂接 update-props / update-theme / reset）。 */
export function onDemoCommand(handler: (command: FitDemoCommand) => void): void {
  commandHandler = handler
}

window.addEventListener('message', (event) => {
  if (!parentOrigin || event.origin !== parentOrigin || event.source !== window.parent) return
  if (!isFitDemoMessage(event.data)) return
  const message = event.data
  if (message.id !== currentId) return
  if (
    message.type !== 'demo:update-props' &&
    message.type !== 'demo:update-theme' &&
    message.type !== 'demo:reset'
  ) {
    return
  }
  commandHandler?.(message)
})

// 内容高度变化驱动 demo:resize（就绪后才上报，同值去重避免消息风暴）
const observer = new ResizeObserver(() => {
  if (!currentId || !ready) return
  const height = measureHeight()
  if (height === lastHeight) return
  lastHeight = height
  sendEvent({
    source: FIT_DEMO_SOURCE,
    version: FIT_DEMO_PROTOCOL_VERSION,
    id: currentId,
    type: 'demo:resize',
    height,
  })
})
observer.observe(document.body)
