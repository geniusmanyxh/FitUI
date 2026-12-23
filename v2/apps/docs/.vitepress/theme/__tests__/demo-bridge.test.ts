import { afterEach, describe, expect, it, vi } from 'vitest'
import { FIT_DEMO_PROTOCOL_VERSION, FIT_DEMO_SOURCE } from '@fit-internal/shared'
import {
  createDemoBridge,
  registerDemoBridge,
  sendDemoCommand,
  unregisterDemoBridge,
  type DemoBridge,
  type DemoBridgeOptions,
} from '../demo-bridge'

const ORIGIN = 'http://localhost:5100'
const DEMO = 'core/button/basic'

let bridges: DemoBridge[] = []

function setup(overrides: Partial<DemoBridgeOptions> = {}) {
  const callbacks = {
    onReady: vi.fn(),
    onResize: vi.fn(),
    onError: vi.fn(),
  }
  const bridge = createDemoBridge({
    demo: DEMO,
    origin: ORIGIN,
    getFrameWindow: () => window,
    ...callbacks,
    ...overrides,
  })
  bridges.push(bridge)
  return { bridge, ...callbacks }
}

afterEach(() => {
  for (const bridge of bridges) bridge.dispose()
  bridges = []
  vi.restoreAllMocks()
})

function dispatch(data: unknown, init: { origin?: string; source?: Window | null } = {}) {
  window.dispatchEvent(
    new MessageEvent('message', {
      data,
      origin: init.origin ?? ORIGIN,
      source: init.source === undefined ? window : init.source,
    }),
  )
}

function demoMessage(type: string, extra: Record<string, unknown> = {}) {
  return {
    source: FIT_DEMO_SOURCE,
    version: FIT_DEMO_PROTOCOL_VERSION,
    id: DEMO,
    type,
    ...extra,
  }
}

describe('createDemoBridge 入站事件校验', () => {
  it('合法 demo:ready 事件触发 onReady 并携带高度', () => {
    const { onReady } = setup()
    dispatch(demoMessage('demo:ready', { height: 320 }))
    expect(onReady).toHaveBeenCalledWith(320)
  })

  it('合法 demo:resize 事件触发 onResize', () => {
    const { onResize } = setup()
    dispatch(demoMessage('demo:resize', { height: 480 }))
    expect(onResize).toHaveBeenCalledWith(480)
  })

  it('合法 demo:error 事件触发 onError', () => {
    const { onError } = setup()
    dispatch(demoMessage('demo:error', { message: '渲染失败' }))
    expect(onError).toHaveBeenCalledWith('渲染失败')
  })

  it('错误 origin 必须拒绝', () => {
    const { onReady } = setup()
    dispatch(demoMessage('demo:ready', { height: 100 }), { origin: 'http://evil.example' })
    expect(onReady).not.toHaveBeenCalled()
  })

  it('错误 event.source（非目标 iframe 窗口）必须拒绝', () => {
    const { onReady } = setup()
    dispatch(demoMessage('demo:ready', { height: 100 }), { source: null })
    expect(onReady).not.toHaveBeenCalled()
  })

  it('错误示例 id 必须拒绝', () => {
    const { onReady } = setup()
    dispatch({ ...demoMessage('demo:ready', { height: 100 }), id: 'core/icon/basic' })
    expect(onReady).not.toHaveBeenCalled()
  })

  it('错误协议版本必须拒绝', () => {
    const { onReady } = setup()
    dispatch({ ...demoMessage('demo:ready', { height: 100 }), version: 2 })
    expect(onReady).not.toHaveBeenCalled()
  })

  it('错误 source 标记必须拒绝', () => {
    const { onReady } = setup()
    dispatch({ ...demoMessage('demo:ready', { height: 100 }), source: 'other-lib' })
    expect(onReady).not.toHaveBeenCalled()
  })

  it('非对象消息必须拒绝', () => {
    const { onReady, onError } = setup()
    dispatch('demo:ready')
    dispatch(null)
    expect(onReady).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('结构不完整（resize 缺 height）必须拒绝', () => {
    const { onResize } = setup()
    dispatch(demoMessage('demo:resize'))
    expect(onResize).not.toHaveBeenCalled()
  })

  it('命令类消息不作为事件处理', () => {
    const { onReady, onResize, onError } = setup()
    dispatch(demoMessage('demo:update-props', { props: {} }))
    expect(onReady).not.toHaveBeenCalled()
    expect(onResize).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('dispose 后不再响应消息', () => {
    const { bridge, onReady } = setup()
    bridge.dispose()
    dispatch(demoMessage('demo:ready', { height: 100 }))
    expect(onReady).not.toHaveBeenCalled()
  })
})

describe('createDemoBridge 出站命令', () => {
  it('update-props 携带 source/version/id 并以 iframe origin 为 targetOrigin', () => {
    const spy = vi.spyOn(window, 'postMessage').mockImplementation(() => {})
    const { bridge } = setup()
    bridge.send({ type: 'demo:update-props', props: { size: 'lg', loading: true } })
    expect(spy).toHaveBeenCalledWith(
      {
        source: FIT_DEMO_SOURCE,
        version: FIT_DEMO_PROTOCOL_VERSION,
        id: DEMO,
        type: 'demo:update-props',
        props: { size: 'lg', loading: true },
      },
      ORIGIN,
    )
  })

  it('update-theme 与 reset 命令按协议发送', () => {
    const spy = vi.spyOn(window, 'postMessage').mockImplementation(() => {})
    const { bridge } = setup()
    bridge.send({ type: 'demo:update-theme', theme: 'dark' })
    bridge.send({ type: 'demo:reset' })
    expect(spy).toHaveBeenNthCalledWith(
      1,
      {
        source: FIT_DEMO_SOURCE,
        version: FIT_DEMO_PROTOCOL_VERSION,
        id: DEMO,
        type: 'demo:update-theme',
        theme: 'dark',
      },
      ORIGIN,
    )
    expect(spy).toHaveBeenNthCalledWith(
      2,
      {
        source: FIT_DEMO_SOURCE,
        version: FIT_DEMO_PROTOCOL_VERSION,
        id: DEMO,
        type: 'demo:reset',
      },
      ORIGIN,
    )
  })

  it('iframe 窗口不可用时发送静默忽略', () => {
    const spy = vi.spyOn(window, 'postMessage').mockImplementation(() => {})
    const { bridge } = setup({ getFrameWindow: () => null })
    expect(() => bridge.send({ type: 'demo:reset' })).not.toThrow()
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('演示注册表（DemoPanel → DemoFrame 命令路由）', () => {
  function mockBridge(): DemoBridge {
    return { send: vi.fn(), dispose: vi.fn() }
  }

  it('sendDemoCommand 广播到同演示 ID 的全部桥接', () => {
    const a = mockBridge()
    const b = mockBridge()
    registerDemoBridge(DEMO, a)
    registerDemoBridge(DEMO, b)
    sendDemoCommand(DEMO, { type: 'demo:reset' })
    expect(a.send).toHaveBeenCalledWith({ type: 'demo:reset' })
    expect(b.send).toHaveBeenCalledWith({ type: 'demo:reset' })
    unregisterDemoBridge(DEMO, a)
    unregisterDemoBridge(DEMO, b)
  })

  it('注销后不再接收命令；未注册 ID 静默忽略', () => {
    const a = mockBridge()
    registerDemoBridge(DEMO, a)
    unregisterDemoBridge(DEMO, a)
    sendDemoCommand(DEMO, { type: 'demo:reset' })
    expect(a.send).not.toHaveBeenCalled()
    expect(() => sendDemoCommand('ai/unknown/demo', { type: 'demo:reset' })).not.toThrow()
  })
})
