// AI 隔离 tree-shaking 场景（计划 13.8 行 6/7）：真实 ui/ai 包 tarball 消费项目验证。
// 场景 A：仅 Core 单组件 → 零 AI/Markdown/Shiki 残留；场景 B：仅 AI Bubble → 不引完整 AI 库，shiki 仅异步。
// 断言口径与 matrix.test.ts 一致：JS/CSS 全文按类名/依赖标记检索；首屏 = index.html 直接引用的 js/css。
// 打包/安装/构建夹具抽取至 real-consumer.ts（Q03 与 real-matrix / size-audit 共享）。
import { describe, expect, it } from 'vitest'
import { readPackedManifest } from '../package/consumer'
import { buildScenario, ensureInstalled, ensurePacked } from './real-consumer'

// markdown-it / shiki 的运行时特征标记（消费侧产物全文检索用）
const MARKDOWN_IT_MARKERS = ['normalizeLink', 'parseLinkDestination']
const SHIKI_MARKERS = ['codeToHast', 'createHighlighter']

describe('AI 隔离 tree-shaking（真实包 tarball 消费侧构建）', () => {
  it('tarball 清单：AI 依赖锁定具体版本，Core 零运行时依赖，exports 全部指向 dist', () => {
    const { uiTgz, aiTgz } = ensurePacked()
    const uiManifest = readPackedManifest(uiTgz)
    const aiManifest = readPackedManifest(aiTgz)

    // AI 包声明 markdown-it/shiki 为运行时依赖，catalog: 必须已被 pack 替换为具体版本
    const aiDeps = aiManifest.dependencies as Record<string, string>
    expect(aiDeps['markdown-it']).toBe('15.2.1')
    expect(aiDeps.shiki).toBe('4.8.2')

    // Core 包零运行时依赖（vue 仅 peer）
    expect(uiManifest.dependencies ?? {}).toEqual({})
    expect((uiManifest.peerDependencies as Record<string, string>).vue).toBeTruthy()

    // 发布出口全部指向 dist 产物，禁止泄漏 ./src/ 源码路径
    for (const manifest of [uiManifest, aiManifest]) {
      const exportsText = JSON.stringify(manifest.exports)
      expect(exportsText).not.toContain('./src/')
      expect(exportsText).toContain('./dist/')
    }
    const uiExports = uiManifest.exports as Record<string, { import: string }>
    const aiExports = aiManifest.exports as Record<string, { import: string }>
    expect(uiExports['./button'].import).toBe('./dist/button/index.js')
    expect(aiExports['./bubble'].import).toBe('./dist/bubble/index.js')
  }, 480_000)

  it('场景 A：仅 Core 单组件（FitButton）→ 零 AI/Markdown/Shiki 残留', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
        '</script>',
        '',
        '<template>',
        '  <FitButton>only-button</FitButton>',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-button')
    expect(out.js).not.toContain('fit-ai-')
    for (const marker of [...MARKDOWN_IT_MARKERS, ...SHIKI_MARKERS]) {
      expect(out.js).not.toContain(marker)
    }
    expect(out.css).toContain('.fit-button')
    expect(out.css).toContain('--fit-')
    expect(out.css).not.toContain('.fit-ai-')
  }, 480_000)

  it('场景 B：仅 AI Bubble → 含 Markdown 不含其余 AI 组件与 Core，shiki 仅异步 chunk', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'",
        '</script>',
        '',
        '<template>',
        '  <FitAiBubble',
        `    :message="{ id: 'm1', role: 'assistant', content: '你好', status: 'completed' }"`,
        '  />',
        '</template>',
        '',
      ].join('\n'),
    )
    // Bubble + 内部 Markdown（markdown-it 同步进包）
    expect(out.js).toContain('fit-ai-bubble')
    expect(out.js).toContain('fit-ai-markdown')
    expect(out.js).toContain('normalizeLink')
    // 不引完整 AI 库：其余 AI 组件与 Core 组件零残留
    for (const cls of [
      'fit-ai-sender',
      'fit-ai-prompts',
      'fit-ai-chat',
      'fit-ai-bubble-list',
      'fit-ai-actions',
      'fit-ai-sources',
      'fit-ai-attachments',
      'fit-ai-conversations',
      'fit-ai-welcome',
      'fit-ai-suggestion',
      'fit-ai-thinking',
      'fit-ai-tool-call',
      'fit-button',
    ]) {
      expect(out.js).not.toContain(cls)
    }
    expect(out.css).toContain('.fit-ai-bubble')
    expect(out.css).toContain('.fit-ai-markdown')
    for (const cls of [
      '.fit-ai-sender',
      '.fit-ai-prompts',
      '.fit-ai-chat',
      '.fit-ai-bubble-list',
      '.fit-ai-actions',
      '.fit-ai-sources',
      '.fit-ai-attachments',
      '.fit-ai-conversations',
      '.fit-ai-welcome',
      '.fit-ai-suggestion',
      '.fit-ai-thinking',
      '.fit-ai-tool-call',
      '.fit-button',
    ]) {
      expect(out.css).not.toContain(cls)
    }
    // shiki 仅 dynamic import：首屏 JS 不含，异步 chunk 含
    expect(out.entryJs).not.toContain('codeToHast')
    expect(out.asyncJs).toContain('codeToHast')
    expect(out.js).toContain('codeToHast')
  }, 480_000)
})
