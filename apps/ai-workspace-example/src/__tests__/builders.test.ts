// A09 AI 工作台参考应用：消息构造 / 答案计划 / 附件样例 / 种子数据纯逻辑单测。
import { describe, expect, it } from 'vitest'
import type { FitAiAttachment } from '@geniusmanyxh/fit-ai/attachments'
import {
  ANSWER_TEMPLATES,
  buildAnswerPlan,
  selectAnswerKind,
  type AnswerKind,
} from '../data/answers'
import { createSampleAttachment, SAMPLE_ATTACHMENTS } from '../data/attachments'
import {
  createSeedData,
  HISTORY_PAGE_SIZE,
  HISTORY_TOTAL,
  SEED_PROMPTS,
  SYSTEM_NOTICE_MESSAGE,
} from '../data/seed'
import { splitAnswerChunks, truncateText } from '../utils/format'

function attachment(name: string): FitAiAttachment {
  return { id: `att-${name}`, name, status: 'done' }
}

describe('utils/format：分片与截断', () => {
  it('splitAnswerChunks 逐码点切分且拼接后与原文完全一致', () => {
    const text =
      '## 标题\n\n- 列表项一\n- 列表项二\n\n**加粗** 与 `行内代码`\n\n```ts\nconst a = 1\n```\n'
    const chunks = splitAnswerChunks(text, 12)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.join('')).toBe(text)
    for (const chunk of chunks) {
      expect(chunk.length).toBeGreaterThan(0)
      expect(chunk.isWellFormed()).toBe(true)
    }
    // 超长单段按固定尺寸切分
    expect(splitAnswerChunks('abcdef', 2)).toEqual(['ab', 'cd', 'ef'])
    // 空串不产生分片；非法尺寸回退 1
    expect(splitAnswerChunks('', 10)).toEqual([])
    expect(splitAnswerChunks('abc', 0)).toEqual(['a', 'b', 'c'])
    expect(splitAnswerChunks('abc', Number.NaN)).toEqual(['a', 'b', 'c'])
  })

  it('splitAnswerChunks 不拆散代理对（emoji 保持完整）', () => {
    const text = '😀😀😀😀'
    const chunks = splitAnswerChunks(text, 1)
    expect(chunks).toEqual(['😀', '😀', '😀', '😀'])
    for (const chunk of chunks) expect(chunk.isWellFormed()).toBe(true)
  })

  it('truncateText 去除首尾空白并按长度截断追加省略号', () => {
    expect(truncateText('  你好世界  ', 10)).toBe('你好世界')
    expect(truncateText('0123456789', 4)).toBe('0123…')
    expect(truncateText('0123', 4)).toBe('0123')
    expect(truncateText('', 4)).toBe('')
    expect(truncateText('abc', 0)).toBe('…')
  })
})

describe('data/answers：答案模板与计划构造', () => {
  const kinds: AnswerKind[] = ['architecture', 'aiStyle', 'vapor', 'release']

  it('selectAnswerKind 按关键词选择模板，默认回落 architecture', () => {
    expect(selectAnswerKind('生成一份发布前检查清单。')).toBe('release')
    expect(selectAnswerKind('发布流程是什么？')).toBe('release')
    expect(selectAnswerKind('AI 组件如何做到按需加载样式？')).toBe('aiStyle')
    expect(selectAnswerKind('样式如何按需加载')).toBe('aiStyle')
    expect(selectAnswerKind('对比 Vue Vapor 与虚拟 DOM 的差异。')).toBe('vapor')
    expect(selectAnswerKind('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。')).toBe(
      'architecture',
    )
    expect(selectAnswerKind('随便聊聊')).toBe('architecture')
  })

  it('全部模板均包含标题 / 列表 / 加粗 / 行内代码 / 围栏代码块', () => {
    for (const kind of kinds) {
      const markdown = ANSWER_TEMPLATES[kind]
      expect(markdown, kind).toMatch(/^## /m)
      expect(markdown, kind).toMatch(/^- /m)
      expect(markdown, kind).toContain('**')
      expect(markdown, kind).toContain('`')
      expect(markdown, kind).toContain('```')
    }
    expect(ANSWER_TEMPLATES.architecture).toContain('```ts')
    expect(ANSWER_TEMPLATES.aiStyle).toContain('```ts')
    expect(ANSWER_TEMPLATES.vapor).toContain('```ts')
    expect(ANSWER_TEMPLATES.release).toContain('```bash')
  })

  it('buildAnswerPlan 构造分片 / 来源 / 后续问题 / 工具调用 / 思考步骤', () => {
    const plan = buildAnswerPlan('请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。')
    expect(plan.chunks.length).toBeGreaterThan(1)
    expect(plan.chunks.join('')).toBe(ANSWER_TEMPLATES.architecture)
    expect(plan.sources.length).toBeGreaterThanOrEqual(4)
    expect(plan.sources.some((source) => source.url === undefined)).toBe(true)
    for (const source of plan.sources) {
      if (source.url !== undefined) {
        expect(source.url.startsWith('https://fitui.example.com/'), source.url).toBe(true)
      }
      expect(source.id).toBeTruthy()
      expect(source.title).toBeTruthy()
    }
    expect(plan.suggestions.length).toBeGreaterThanOrEqual(2)
    expect(new Set(plan.suggestions.map((item) => item.id)).size).toBe(plan.suggestions.length)
    for (const item of plan.suggestions) {
      expect(item.label).toBeTruthy()
      expect(item.disabled).toBeUndefined()
    }
    expect(plan.thinking.content).toContain('检索本地知识库')
    expect(plan.thinking.steps.map((step) => step.id)).toEqual(['analyze', 'retrieve', 'compose'])
    expect(plan.toolCall.name).toBe('search_docs')
    expect(plan.toolCall.title).toBe('检索本地知识库')
    expect(plan.toolCall.arguments).toContain('"scope":"local"')
    expect(plan.toolCall.result).toContain('本地资料')
  })

  it('buildAnswerPlan 在携带附件时把附件名写入回答开头与工具结果', () => {
    const plan = buildAnswerPlan('结合附件回答', [
      attachment('architecture.svg'),
      attachment('release-checklist.md'),
    ])
    const markdown = plan.chunks.join('')
    expect(markdown.startsWith('> 已结合附件：')).toBe(true)
    expect(markdown).toContain('architecture.svg')
    expect(markdown).toContain('release-checklist.md')
    expect(markdown).toContain(ANSWER_TEMPLATES.architecture)
    expect(plan.toolCall.arguments).toContain('architecture.svg')
    expect(plan.toolCall.result).toContain('architecture.svg')
    expect(plan.toolCall.result).toContain('release-checklist.md')
    // 不同关键词选择对应模板
    expect(plan.toolCall.arguments).toContain('"kind":"architecture"')
    const release = buildAnswerPlan('生成一份发布前检查清单。')
    expect(release.chunks.join('')).toBe(ANSWER_TEMPLATES.release)
    expect(release.toolCall.arguments).toContain('"kind":"release"')
  })
})

describe('data/attachments：本地示例附件', () => {
  it('图片与文件样例使用站内相对路径（不请求外部 URL）并带唯一 id 与初始 pending 状态', () => {
    const image = createSampleAttachment('image', 3)
    expect(image).toMatchObject({
      id: 'att-image-3',
      name: 'architecture.svg',
      type: 'image/svg+xml',
      url: '/mock-files/architecture.svg',
      status: 'pending',
    })
    expect(image.size).toBeGreaterThan(0)
    const file = createSampleAttachment('file', 2)
    expect(file).toMatchObject({
      id: 'att-file-2',
      name: 'release-checklist.md',
      type: 'text/markdown',
      url: '/mock-files/release-checklist.md',
      status: 'pending',
    })
    for (const sample of Object.values(SAMPLE_ATTACHMENTS)) {
      expect(sample.url.startsWith('/mock-files/')).toBe(true)
      expect(sample.url).not.toContain('://')
    }
    expect(createSampleAttachment('image', 1).id).not.toBe(createSampleAttachment('image', 2).id)
  })
})

describe('data/seed：种子数据与隔离克隆', () => {
  it('会话种子：3 个分组会话，规划会话含 4 条已完成消息与元信息', () => {
    const seed = createSeedData()
    expect(seed.conversations.map((item) => item.id)).toEqual([
      'conv-planning',
      'conv-release',
      'conv-notes',
    ])
    expect(seed.conversations[0]).toMatchObject({
      title: '产品规划讨论',
      group: '今天',
      pinned: true,
    })
    const planning = seed.messages['conv-planning'] ?? []
    expect(planning.map((message) => message.role)).toEqual([
      'user',
      'assistant',
      'user',
      'assistant',
    ])
    expect(planning.every((message) => message.status === 'completed')).toBe(true)
    const answer = planning[1]
    expect(answer?.content).toContain('## ')
    expect(answer?.content).toContain('```ts')
    const meta = seed.meta['plan-a2']
    expect(meta?.thinkingStatus).toBe('done')
    expect(meta?.thinkingSteps.length).toBe(3)
    expect(meta?.thinkingSteps.every((step) => step.status === 'done')).toBe(true)
    expect(meta?.thinkingDuration).toBeGreaterThan(0)
    expect(meta?.toolCall?.status).toBe('success')
    expect(meta?.sources.length).toBeGreaterThanOrEqual(2)
    expect(meta?.suggestions.length).toBeGreaterThanOrEqual(2)
    expect(meta?.userAttachments).toEqual([])
    expect(seed.meta['plan-a1']?.sources.length).toBeGreaterThanOrEqual(3)
  })

  it('长会话种子：初始仅含最新一页，归档保留更早历史，合计 24 条', () => {
    const seed = createSeedData()
    const visible = seed.messages['conv-release'] ?? []
    const archive = seed.archive['conv-release'] ?? []
    expect(HISTORY_PAGE_SIZE).toBe(8)
    expect(HISTORY_TOTAL).toBe(24)
    expect(visible).toHaveLength(HISTORY_PAGE_SIZE)
    expect(archive).toHaveLength(HISTORY_TOTAL - HISTORY_PAGE_SIZE)
    expect(visible[0]?.id).toBe('hist-17')
    expect(visible.at(-1)?.id).toBe('hist-24')
    expect(archive[0]?.id).toBe('hist-01')
    expect(archive.at(-1)?.id).toBe('hist-16')
    expect(seed.hasMore['conv-release']).toBe(true)
    expect(seed.hasMore['conv-notes']).toBe(false)
    expect(seed.messages['conv-notes']).toEqual([])
    expect(seed.meta['hist-24']?.sources.length).toBeGreaterThan(0)
    for (const message of [...archive, ...visible]) {
      expect(message.content.length).toBeGreaterThan(40)
    }
  })

  it('createSeedData 每次返回独立克隆，修改互不影响', () => {
    const first = createSeedData()
    const second = createSeedData()
    const conversation = first.conversations[0]
    if (!conversation) throw new Error('缺少首个会话')
    conversation.title = '被修改'
    const message = first.messages['conv-planning']?.[0]
    if (!message) throw new Error('缺少首条消息')
    message.content = '被修改'
    const meta = first.meta['plan-a1']
    if (!meta) throw new Error('缺少元信息')
    meta.sources.push({ id: 'x', title: 'x' })
    first.archive['conv-release']?.pop()
    expect(second.conversations[0]?.title).toBe('产品规划讨论')
    expect(second.messages['conv-planning']?.[0]?.content).not.toBe('被修改')
    expect(second.meta['plan-a1']?.sources.some((source) => source.id === 'x')).toBe(false)
    expect(second.archive['conv-release']).toHaveLength(HISTORY_TOTAL - HISTORY_PAGE_SIZE)
  })

  it('快捷提示词 4 条均可用，系统提示消息为 system 角色', () => {
    expect(SEED_PROMPTS).toHaveLength(4)
    for (const prompt of SEED_PROMPTS) {
      expect(prompt.label).toBeTruthy()
      expect(prompt.content.length).toBeGreaterThan(4)
      expect(prompt.disabled).toBeUndefined()
    }
    expect(SYSTEM_NOTICE_MESSAGE.role).toBe('system')
    expect(SYSTEM_NOTICE_MESSAGE.status).toBe('completed')
    expect(SYSTEM_NOTICE_MESSAGE.content).toContain('本地模拟')
  })
})
