import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '../../../packages/composables/src/index'
import { mountVapor } from '../../../internal/testing/src/mount'
import { FitConfigProvider } from '../../../packages/ui/src/config-provider/index'
import FitAiBubble from '../../../packages/ai/src/bubble/bubble.vue'
import FitAiSender from '../../../packages/ai/src/sender/sender.vue'
import { FitAiConfigProvider } from '../../../packages/ai/src/locale/index'
import AiLocaleConsumer from '../../../packages/ai/src/locale/__tests__/ai-locale-consumer.vue'

const repoRoot = resolve(import.meta.dirname, '../../..')

function text(host: HTMLElement, selector: string): string {
  return host.querySelector(selector)?.textContent?.trim() ?? ''
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, files)
    else if (entry.endsWith('.ts') || entry.endsWith('.vue')) files.push(full)
  }
  return files
}

describe('AI 包独立语言配置与 Core 互操作', () => {
  it('CONFIG_CONTEXT_KEY 为全局 Symbol，保证 UI/AI 各自打包后仍共享配置上下文', () => {
    expect(Symbol.keyFor(CONFIG_CONTEXT_KEY)).toBe('fit-config-context')
  })

  it('Core FitConfigProvider 包裹 AI 组件时语言自动生效', () => {
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: {
        default: () => createComponent(FitAiSender, { modelValue: () => 'Hello' }, null, true),
      },
    })
    expect(text(h.container, '.fit-ai-sender__label')).toBe('Message input')
    expect(
      h.container.querySelector('.fit-ai-sender__action--send')?.getAttribute('aria-label'),
    ).toBe('Send')
    h.unmount()

    const bubble = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: {
        default: () =>
          createComponent(
            FitAiBubble,
            {
              message: () => ({
                id: 'm1',
                role: 'assistant',
                content: 'Hi',
                status: 'completed',
              }),
            },
            null,
            true,
          ),
      },
    })
    expect(text(bubble.container, '.fit-ai-bubble__name')).toBe('Assistant')
    bubble.unmount()
  })

  it('FitAiConfigProvider 嵌套在 Core Provider 内继承主题/尺寸/品牌色，并可局部覆盖语言', () => {
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US', size: 'lg', theme: 'dark', primaryColor: '#2dd4bf' },
      slots: {
        default: () =>
          createComponent(
            FitAiConfigProvider,
            {},
            { default: () => createComponent(AiLocaleConsumer, null, null, true) },
            true,
          ),
      },
    })
    expect(text(h.container, '.ai-locale-value')).toBe('en-US')
    expect(text(h.container, '.ai-locale-chat')).toBe('AI conversation')
    expect(text(h.container, '.ai-config-size')).toBe('lg')
    expect(text(h.container, '.ai-config-theme')).toBe('dark')
    expect(text(h.container, '.ai-config-primary')).toBe('#2dd4bf')
    expect(text(h.container, '.ai-config-teleport')).toBe('dark')
    h.unmount()

    const overridden = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US', size: 'lg', theme: 'dark', primaryColor: '#2dd4bf' },
      slots: {
        default: () =>
          createComponent(
            FitAiConfigProvider,
            { locale: () => 'zh-CN' },
            { default: () => createComponent(AiLocaleConsumer, null, null, true) },
            true,
          ),
      },
    })
    expect(text(overridden.container, '.ai-locale-value')).toBe('zh-CN')
    expect(text(overridden.container, '.ai-locale-chat')).toBe('AI 会话')
    expect(text(overridden.container, '.ai-config-size')).toBe('lg')
    expect(text(overridden.container, '.ai-config-theme')).toBe('dark')
    expect(text(overridden.container, '.ai-config-primary')).toBe('#2dd4bf')
    overridden.unmount()
  })

  it('AI 源码不导入 Core 包（发布包 peer 关系保持可选）', () => {
    const aiSrc = resolve(repoRoot, 'packages/ai/src')
    const files = walk(aiSrc)
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const source = readFileSync(file, 'utf-8')
      expect(source, file).not.toMatch(/from\s+['"]@geniusmanyxh\/fit-ui(?:\/[^'"]*)?['"]/)
      expect(source, file).not.toMatch(/import\(\s*['"]@geniusmanyxh\/fit-ui/)
    }
    const pkg = JSON.parse(
      readFileSync(resolve(repoRoot, 'packages/ai/package.json'), 'utf-8'),
    ) as {
      peerDependencies?: Record<string, string>
      peerDependenciesMeta?: Record<string, { optional?: boolean }>
    }
    expect(pkg.peerDependencies?.['@geniusmanyxh/fit-ui']).toBeTruthy()
    expect(pkg.peerDependenciesMeta?.['@geniusmanyxh/fit-ui']?.optional).toBe(true)
  })
})
