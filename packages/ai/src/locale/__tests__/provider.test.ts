import { computed, createVaporApp, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider, useFitAiLocale } from '../index'
import AiLocaleConsumer from './ai-locale-consumer.vue'
import NestedAiLocaleHost from './nested-ai-locale-host.vue'

interface NestedVm {
  outerLocale: string | undefined
  innerLocale: string | undefined
}

function mountNested() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(NestedAiLocaleHost)
  const vm = app.mount(host) as unknown as NestedVm
  return {
    vm,
    host,
    unmount: () => {
      app.unmount()
      host.remove()
    },
  }
}

function text(host: HTMLElement, selector: string): string {
  return host.querySelector(selector)?.textContent?.trim() ?? ''
}

function parentContext(locale = 'en-US'): FitConfigContext {
  return {
    size: computed(() => 'lg' as const),
    locale: computed(() => locale),
    primaryColor: computed(() => '#123456'),
    resolvedTheme: computed(() => 'dark' as const),
    teleportProps: computed(() => ({
      'data-fit-theme': 'dark' as const,
      style: { '--fit-color-primary': '#123456' },
    })),
  }
}

describe('FitAiConfigProvider 与 useFitAiLocale', () => {
  it('无 Provider 时默认 zh-CN 与默认配置', () => {
    const h = mountVapor(AiLocaleConsumer)
    expect(text(h.container, '.ai-locale-value')).toBe('zh-CN')
    expect(text(h.container, '.ai-locale-chat')).toBe('AI 会话')
    expect(text(h.container, '.ai-locale-sender')).toBe('发送')
    expect(text(h.container, '.ai-config-size')).toBe('md')
    expect(text(h.container, '.ai-config-theme')).toBe('light')
    expect(text(h.container, '.ai-config-primary')).toBe('-')
    expect(text(h.container, '.ai-config-teleport')).toBe('light')
    h.unmount()
  })

  it('独立使用（不依赖 Core）：locale 生效、运行时切换、未知语言回退中文', async () => {
    const h = mountVapor(FitAiConfigProvider, {
      props: { locale: 'en-US' },
      slots: { default: AiLocaleConsumer },
    })
    expect(text(h.container, '.ai-locale-value')).toBe('en-US')
    expect(text(h.container, '.ai-locale-chat')).toBe('AI conversation')
    expect(text(h.container, '.ai-locale-sender')).toBe('Send')
    expect(text(h.container, '.ai-config-size')).toBe('md')
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.ai-locale-value')).toBe('zh-CN')
    expect(text(h.container, '.ai-locale-chat')).toBe('AI 会话')
    await h.setProps({ locale: 'fr-FR' })
    expect(text(h.container, '.ai-locale-value')).toBe('zh-CN')
    await h.setProps({ locale: '' })
    expect(text(h.container, '.ai-locale-value')).toBe('zh-CN')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.ai-locale-value')).toBe('en-US')
    h.unmount()
  })

  it('嵌套 Provider：内层继承 / 覆盖 / 运行时切换', async () => {
    const { vm, host, unmount } = mountNested()
    expect(text(host, '.outer-slot .ai-locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .ai-locale-value')).toBe('en-US')

    vm.innerLocale = 'zh-CN'
    await nextTick()
    expect(text(host, '.outer-slot .ai-locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .ai-locale-value')).toBe('zh-CN')
    expect(text(host, '.inner-slot .ai-locale-chat')).toBe('AI 会话')

    vm.outerLocale = 'zh-CN'
    vm.innerLocale = 'en-US'
    await nextTick()
    expect(text(host, '.outer-slot .ai-locale-value')).toBe('zh-CN')
    expect(text(host, '.inner-slot .ai-locale-value')).toBe('en-US')

    vm.innerLocale = undefined
    await nextTick()
    expect(text(host, '.inner-slot .ai-locale-value')).toBe('zh-CN')

    vm.innerLocale = ''
    vm.outerLocale = 'en-US'
    await nextTick()
    expect(text(host, '.outer-slot .ai-locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .ai-locale-value')).toBe('zh-CN')
    unmount()
  })

  it('嵌套在既有配置上下文内：继承 locale/size/theme/primaryColor/teleportProps，可局部覆盖 locale', async () => {
    const inherited = mountVapor(FitAiConfigProvider, {
      props: {},
      provide: { [CONFIG_CONTEXT_KEY]: parentContext('en-US') },
      slots: { default: AiLocaleConsumer },
    })
    expect(text(inherited.container, '.ai-locale-value')).toBe('en-US')
    expect(text(inherited.container, '.ai-locale-chat')).toBe('AI conversation')
    expect(text(inherited.container, '.ai-config-size')).toBe('lg')
    expect(text(inherited.container, '.ai-config-theme')).toBe('dark')
    expect(text(inherited.container, '.ai-config-primary')).toBe('#123456')
    expect(text(inherited.container, '.ai-config-teleport')).toBe('dark')
    inherited.unmount()

    const overridden = mountVapor(FitAiConfigProvider, {
      props: { locale: 'zh-CN' },
      provide: { [CONFIG_CONTEXT_KEY]: parentContext('en-US') },
      slots: { default: AiLocaleConsumer },
    })
    expect(text(overridden.container, '.ai-locale-value')).toBe('zh-CN')
    expect(text(overridden.container, '.ai-locale-chat')).toBe('AI 会话')
    expect(text(overridden.container, '.ai-config-size')).toBe('lg')
    expect(text(overridden.container, '.ai-config-theme')).toBe('dark')
    expect(text(overridden.container, '.ai-config-primary')).toBe('#123456')
    expect(text(overridden.container, '.ai-config-teleport')).toBe('dark')
    overridden.unmount()
  })

  it('useFitAiLocale 可在自定义组件内消费', () => {
    const h = mountVapor(FitAiConfigProvider, {
      props: { locale: 'en-US' },
      slots: { default: AiLocaleConsumer },
    })
    expect(text(h.container, '.ai-locale-sender')).toBe('Send')
    h.unmount()
    expect(typeof useFitAiLocale).toBe('function')
  })
})
