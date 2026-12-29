// E02 公共工具补测：DemoFrame ↔ Playground postMessage 协议结构校验。
// 覆盖全部合法消息类型、错误版本、错误来源字段与非法载荷。
import { describe, expect, it } from 'vitest'
import {
  FIT_DEMO_PROTOCOL_VERSION,
  FIT_DEMO_SOURCE,
  isFitDemoMessage,
  type FitDemoCommand,
  type FitDemoEvent,
  type FitDemoMessage,
} from '../demo-protocol'

const base = {
  source: FIT_DEMO_SOURCE,
  version: FIT_DEMO_PROTOCOL_VERSION,
  id: 'demo-1',
}

const validEvents: FitDemoEvent[] = [
  { ...base, type: 'demo:ready', height: 320 },
  { ...base, type: 'demo:resize', height: 0 },
  { ...base, type: 'demo:error', message: '渲染失败' },
]

const validCommands: FitDemoCommand[] = [
  { ...base, type: 'demo:update-props', props: { size: 'sm', count: 2, nested: { ok: true } } },
  { ...base, type: 'demo:update-props', props: {} },
  { ...base, type: 'demo:update-theme', theme: 'light' },
  { ...base, type: 'demo:update-theme', theme: 'dark' },
  { ...base, type: 'demo:reset' },
]

describe('demo-protocol 常量', () => {
  it('协议来源与版本号冻结', () => {
    expect(FIT_DEMO_SOURCE).toBe('fit-demo')
    expect(FIT_DEMO_PROTOCOL_VERSION).toBe(1)
  })
})

describe('isFitDemoMessage：合法消息类型', () => {
  it.each(validEvents)('接受合法事件 $type', (message) => {
    expect(isFitDemoMessage(message)).toBe(true)
  })

  it.each(validCommands)('接受合法命令 $type', (message) => {
    expect(isFitDemoMessage(message)).toBe(true)
  })

  it('全部合法消息集合均通过', () => {
    const all: FitDemoMessage[] = [...validEvents, ...validCommands]
    expect(all).toHaveLength(8)
    for (const message of all) {
      expect(isFitDemoMessage(message), JSON.stringify(message)).toBe(true)
    }
  })
})

describe('isFitDemoMessage：非对象与来源/版本/id 校验', () => {
  it('非对象与 null 拒绝', () => {
    for (const value of [null, undefined, 'demo:ready', 1, true, [], () => {}]) {
      expect(isFitDemoMessage(value)).toBe(false)
    }
  })

  it('错误来源字段拒绝', () => {
    expect(isFitDemoMessage({ ...base, source: 'other', type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, source: undefined, type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, source: 'FIT-DEMO', type: 'demo:reset' })).toBe(false)
  })

  it('错误版本拒绝（字符串、更高版本、缺失）', () => {
    expect(isFitDemoMessage({ ...base, version: 2, type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, version: '1', type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, version: 0, type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, version: undefined, type: 'demo:reset' })).toBe(false)
  })

  it('id 缺失、非字符串或空串拒绝', () => {
    expect(isFitDemoMessage({ ...base, id: undefined, type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, id: 1, type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, id: '', type: 'demo:reset' })).toBe(false)
    expect(isFitDemoMessage({ ...base, id: ' ', type: 'demo:reset' })).toBe(true)
  })

  it('未知 type 与缺失 type 拒绝', () => {
    expect(isFitDemoMessage({ ...base, type: 'demo:unknown' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: undefined })).toBe(false)
    expect(isFitDemoMessage({ ...base })).toBe(false)
  })
})

describe('isFitDemoMessage：非法载荷', () => {
  it('demo:ready / demo:resize 要求 height 为 number', () => {
    for (const type of ['demo:ready', 'demo:resize'] as const) {
      expect(isFitDemoMessage({ ...base, type, height: '320' })).toBe(false)
      expect(isFitDemoMessage({ ...base, type, height: null })).toBe(false)
      expect(isFitDemoMessage({ ...base, type })).toBe(false)
      expect(isFitDemoMessage({ ...base, type, height: Number.NaN })).toBe(true)
      expect(isFitDemoMessage({ ...base, type, height: 12.5 })).toBe(true)
    }
  })

  it('demo:error 要求 message 为 string（允许空串）', () => {
    expect(isFitDemoMessage({ ...base, type: 'demo:error', message: 1 })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:error', message: null })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:error' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:error', message: '' })).toBe(true)
  })

  it('demo:update-props 要求 props 为非 null 对象', () => {
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props', props: null })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props', props: 'x' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props', props: 1 })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props', props: [] })).toBe(true)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-props', props: { a: 1 } })).toBe(true)
  })

  it('demo:update-theme 仅接受 light / dark', () => {
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme', theme: 'system' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme', theme: 'LIGHT' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme', theme: null })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme' })).toBe(false)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme', theme: 'light' })).toBe(true)
    expect(isFitDemoMessage({ ...base, type: 'demo:update-theme', theme: 'dark' })).toBe(true)
  })

  it('demo:reset 不携带额外载荷也合法', () => {
    expect(isFitDemoMessage({ ...base, type: 'demo:reset', extra: 'ignored' })).toBe(true)
  })
})
