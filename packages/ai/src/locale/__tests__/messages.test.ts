import { describe, expect, it } from 'vitest'
import {
  fitAiLocaleMessages,
  getFitAiLocaleMessages,
  resolveFitAiLocale,
  type FitAiLocaleMessages,
} from '../messages'

function shape(value: unknown): unknown {
  if (typeof value === 'function') return 'function'
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, shape(child)]),
    )
  }
  return typeof value
}

function collectFunctions(
  value: unknown,
  path = '',
): Array<{ path: string; fn: (arg: unknown) => unknown }> {
  if (typeof value === 'function') {
    return [{ path, fn: value as (arg: unknown) => unknown }]
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      collectFunctions(child, path ? `${path}.${key}` : key),
    )
  }
  return []
}

describe('FitAI 文案字典', () => {
  it('内置 zh-CN 与 en-US 结构完全一致', () => {
    expect(shape(fitAiLocaleMessages['zh-CN'])).toEqual(shape(fitAiLocaleMessages['en-US']))
    expect(Object.keys(fitAiLocaleMessages).sort()).toEqual(['en-US', 'zh-CN'])
  })

  it('zh-CN 默认文案保持既有中文契约', () => {
    const zh = fitAiLocaleMessages['zh-CN']
    expect(zh.bubble.role).toEqual({ user: '我', assistant: '助手', system: '系统' })
    expect(zh.bubble.avatarLabel).toEqual({
      user: '用户头像',
      assistant: '助手头像',
      system: '系统头像',
    })
    expect(zh.bubble.avatarChar).toEqual({ user: '我', assistant: 'AI', system: '系' })
    expect(zh.bubble.status).toEqual({
      pending: '等待响应…',
      streaming: '正在生成…',
      completed: '',
      cancelled: '已取消生成',
      error: '生成失败',
    })
    expect(zh.bubbleList).toEqual({
      label: '消息列表',
      newMessages: '新消息',
      loadHistory: '加载更早消息',
      loadingHistory: '正在加载历史消息…',
      historyError: '历史消息加载失败',
      retryHistory: '重试加载历史消息',
    })
    expect(zh.chat.label).toBe('AI 会话')
    expect(zh.markdown.codeBlock('js')).toBe('js 代码块')
    expect(zh.markdown.codeBlockPlain).toBe('代码块')
    expect(zh.prompts.label).toBe('提示词')
    expect(zh.sender).toEqual({
      label: '消息输入',
      generating: '正在生成回复',
      stopped: '已停止生成',
      stop: '停止生成',
      send: '发送',
    })
  })

  it('en-US 文案完整且插值正确', () => {
    const en = fitAiLocaleMessages['en-US']
    expect(en.bubble.role).toEqual({ user: 'You', assistant: 'Assistant', system: 'System' })
    expect(en.bubble.avatarLabel).toEqual({
      user: 'User avatar',
      assistant: 'Assistant avatar',
      system: 'System avatar',
    })
    expect(en.bubble.avatarChar).toEqual({ user: 'U', assistant: 'AI', system: 'S' })
    expect(en.bubble.status).toEqual({
      pending: 'Waiting for response…',
      streaming: 'Generating…',
      completed: '',
      cancelled: 'Generation cancelled',
      error: 'Generation failed',
    })
    expect(en.bubbleList).toEqual({
      label: 'Message list',
      newMessages: 'New messages',
      loadHistory: 'Load earlier messages',
      loadingHistory: 'Loading earlier messages…',
      historyError: 'Failed to load earlier messages',
      retryHistory: 'Retry loading earlier messages',
    })
    expect(en.chat.label).toBe('AI conversation')
    expect(en.markdown.codeBlock('js')).toBe('js code block')
    expect(en.markdown.codeBlockPlain).toBe('Code block')
    expect(en.prompts.label).toBe('Prompts')
    expect(en.sender).toEqual({
      label: 'Message input',
      generating: 'Generating response',
      stopped: 'Generation stopped',
      stop: 'Stop generating',
      send: 'Send',
    })
  })

  it('字典内全部插值函数可调用且返回非空字符串', () => {
    for (const locale of ['zh-CN', 'en-US'] as const) {
      const functions = collectFunctions(fitAiLocaleMessages[locale])
      expect(functions.length).toBeGreaterThan(0)
      for (const { path, fn } of functions) {
        const result = fn('js')
        expect(typeof result, path).toBe('string')
        expect((result as string).length, path).toBeGreaterThan(0)
      }
    }
  })

  it('resolveFitAiLocale：仅识别 zh-CN / en-US，其余回退 zh-CN', () => {
    expect(resolveFitAiLocale('zh-CN')).toBe('zh-CN')
    expect(resolveFitAiLocale('en-US')).toBe('en-US')
    expect(resolveFitAiLocale('fr-FR')).toBe('zh-CN')
    expect(resolveFitAiLocale('')).toBe('zh-CN')
    expect(resolveFitAiLocale(undefined)).toBe('zh-CN')
    expect(resolveFitAiLocale('EN-US')).toBe('zh-CN')
    expect(resolveFitAiLocale(null as unknown as string)).toBe('zh-CN')
  })

  it('getFitAiLocaleMessages：按语言取字典，未知回退中文', () => {
    expect(getFitAiLocaleMessages('zh-CN')).toBe(fitAiLocaleMessages['zh-CN'])
    expect(getFitAiLocaleMessages('en-US')).toBe(fitAiLocaleMessages['en-US'])
    expect(getFitAiLocaleMessages('fr-FR')).toBe(fitAiLocaleMessages['zh-CN'])
    expect(getFitAiLocaleMessages('')).toBe(fitAiLocaleMessages['zh-CN'])
    expect(getFitAiLocaleMessages()).toBe(fitAiLocaleMessages['zh-CN'])
    const messages: FitAiLocaleMessages = getFitAiLocaleMessages('en-US')
    expect(messages.chat.label).toBe('AI conversation')
  })
})
