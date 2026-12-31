// R05 迁移参考应用：本地模拟 API 单测（延迟/中止/一次性失败/重置/监听器清理）。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMockApi, DEFAULT_MOCK_CONFIG, type MockApiConfig } from '../api/mock-api'
import type { ProfileDraft } from '../types'

function draft(patch: Partial<ProfileDraft> = {}): ProfileDraft {
  return {
    name: '陈墨',
    email: 'chen.mo@fitui.example.com',
    phone: '13800138000',
    department: 'engineering',
    role: 'admin',
    permissions: ['user:manage', 'content:review'],
    notifications: true,
    bio: '负责组件库研发与发布流程。',
    ...patch,
  }
}

function config(patch: Partial<MockApiConfig> = {}): MockApiConfig {
  return { ...DEFAULT_MOCK_CONFIG, ...patch }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('模拟 API：默认配置与延迟响应', () => {
  it('默认延迟 240ms，一次性失败开关默认关闭', () => {
    expect(DEFAULT_MOCK_CONFIG).toEqual({
      delayMs: 240,
      failNextSave: false,
      failNextRemove: false,
    })
  })

  it('saveProfile 按配置延迟返回最新资料并盖时间戳', async () => {
    vi.useFakeTimers()
    const api = createMockApi(config({ delayMs: 120 }), { now: () => '2026-12-31 10:00' })
    const controller = new AbortController()
    let settled = false
    const pending = api.saveProfile({ id: 'm-001', draft: draft() }, controller.signal)
    void pending.then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(119)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await expect(pending).resolves.toEqual({
      id: 'm-001',
      ...draft(),
      updatedAt: '2026-12-31 10:00',
    })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('removeMember 延迟后返回被移除成员 id', async () => {
    vi.useFakeTimers()
    const api = createMockApi(config({ delayMs: 80 }))
    const pending = api.removeMember('m-002', new AbortController().signal)
    let settled = false
    void pending.then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(79)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await expect(pending).resolves.toEqual({ id: 'm-002' })
  })
})

describe('模拟 API：一次性失败与重置', () => {
  it('failNextSave 仅使下一次保存失败并自动复位，随后恢复成功', async () => {
    vi.useFakeTimers()
    const cfg = config({ delayMs: 10, failNextSave: true })
    const api = createMockApi(cfg, { now: () => '2026-12-31 10:00' })
    const signal = new AbortController().signal
    const first = api.saveProfile({ id: 'm-001', draft: draft() }, signal)
    const firstExpect = expect(first).rejects.toThrow('保存失败（模拟）')
    await vi.advanceTimersByTimeAsync(10)
    await firstExpect
    expect(cfg.failNextSave).toBe(false)
    const second = api.saveProfile({ id: 'm-001', draft: draft() }, signal)
    await vi.advanceTimersByTimeAsync(10)
    await expect(second).resolves.toMatchObject({ id: 'm-001', name: '陈墨' })
  })

  it('failNextRemove 仅使下一次移除失败并自动复位，随后恢复成功', async () => {
    vi.useFakeTimers()
    const cfg = config({ delayMs: 10, failNextRemove: true })
    const api = createMockApi(cfg)
    const signal = new AbortController().signal
    const first = api.removeMember('m-002', signal)
    const firstExpect = expect(first).rejects.toThrow('移除成员失败（模拟）')
    await vi.advanceTimersByTimeAsync(10)
    await firstExpect
    expect(cfg.failNextRemove).toBe(false)
    const second = api.removeMember('m-002', signal)
    await vi.advanceTimersByTimeAsync(10)
    await expect(second).resolves.toEqual({ id: 'm-002' })
  })

  it('reset 清除两个一次性失败开关', () => {
    const cfg = config({ failNextSave: true, failNextRemove: true })
    const api = createMockApi(cfg)
    api.reset()
    expect(cfg.failNextSave).toBe(false)
    expect(cfg.failNextRemove).toBe(false)
  })
})

describe('模拟 API：中止信号与清理', () => {
  it('已中止信号立即拒绝且不消费一次性失败标记', async () => {
    vi.useFakeTimers()
    const cfg = config({ delayMs: 100, failNextSave: true })
    const api = createMockApi(cfg)
    const controller = new AbortController()
    controller.abort()
    await expect(
      api.saveProfile({ id: 'm-001', draft: draft() }, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(cfg.failNextSave).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('等待期间中止：清除计时器并拒绝，后续不再触发失败或成功', async () => {
    vi.useFakeTimers()
    const cfg = config({ delayMs: 200, failNextSave: true })
    const api = createMockApi(cfg)
    const controller = new AbortController()
    const pending = api.saveProfile({ id: 'm-001', draft: draft() }, controller.signal)
    const pendingExpect = expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    await vi.advanceTimersByTimeAsync(50)
    controller.abort()
    await pendingExpect
    expect(cfg.failNextSave).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(500)
    expect(cfg.failNextSave).toBe(true)
  })

  it('完成后移除中止监听，后续 abort 不产生未处理拒绝', async () => {
    vi.useFakeTimers()
    const api = createMockApi(config({ delayMs: 30 }))
    const controller = new AbortController()
    const pending = api.removeMember('m-003', controller.signal)
    await vi.advanceTimersByTimeAsync(30)
    await expect(pending).resolves.toEqual({ id: 'm-003' })
    expect(() => controller.abort()).not.toThrow()
    expect(vi.getTimerCount()).toBe(0)
  })
})
