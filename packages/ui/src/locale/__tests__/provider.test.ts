import { createVaporApp, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitConfigProvider } from '../../config-provider/index'
import LocaleConsumer from './locale-consumer.vue'
import NestedLocaleHost from './nested-locale-host.vue'

interface NestedVm {
  outerLocale: string | undefined
  innerLocale: string | undefined
}

function mountNested() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(NestedLocaleHost)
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

describe('useLocale 与 FitConfigProvider 语言上下文', () => {
  it('无 Provider 时默认 zh-CN', () => {
    const h = mountVapor(LocaleConsumer)
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    expect(text(h.container, '.locale-empty')).toBe('暂无数据')
    expect(text(h.container, '.locale-pagination')).toBe('分页')
    h.unmount()
  })

  it('Provider locale 生效并支持运行时切换', async () => {
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'zh-CN' },
      slots: { default: LocaleConsumer },
    })
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    expect(text(h.container, '.locale-empty')).toBe('暂无数据')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.locale-value')).toBe('en-US')
    expect(text(h.container, '.locale-empty')).toBe('No data')
    expect(text(h.container, '.locale-pagination')).toBe('Pagination')
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    expect(text(h.container, '.locale-empty')).toBe('暂无数据')
    h.unmount()
  })

  it('未识别语言回退 zh-CN（fr-FR / 空串 / 非法值）', async () => {
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'fr-FR' },
      slots: { default: LocaleConsumer },
    })
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    expect(text(h.container, '.locale-empty')).toBe('暂无数据')
    await h.setProps({ locale: '' })
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    await h.setProps({ locale: 'invalid-locale' })
    expect(text(h.container, '.locale-value')).toBe('zh-CN')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.locale-value')).toBe('en-US')
    h.unmount()
  })

  it('嵌套 Provider：内层未设置继承外层，显式覆盖仅影响内层，运行时切换互不干扰', async () => {
    const { vm, host, unmount } = mountNested()
    expect(text(host, '.outer-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-empty')).toBe('No data')

    vm.innerLocale = 'zh-CN'
    await nextTick()
    expect(text(host, '.outer-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-value')).toBe('zh-CN')
    expect(text(host, '.inner-slot .locale-empty')).toBe('暂无数据')

    vm.outerLocale = 'fr-FR'
    await nextTick()
    expect(text(host, '.outer-slot .locale-value')).toBe('zh-CN')
    expect(text(host, '.inner-slot .locale-value')).toBe('zh-CN')

    vm.innerLocale = undefined
    await nextTick()
    expect(text(host, '.inner-slot .locale-value')).toBe('zh-CN')

    vm.outerLocale = 'en-US'
    await nextTick()
    expect(text(host, '.outer-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-value')).toBe('en-US')

    vm.innerLocale = ''
    await nextTick()
    expect(text(host, '.outer-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-value')).toBe('zh-CN')
    unmount()
  })

  it('嵌套 Provider 内层显式 en-US 覆盖外层 zh-CN', async () => {
    const { vm, host, unmount } = mountNested()
    vm.outerLocale = 'zh-CN'
    vm.innerLocale = 'en-US'
    await nextTick()
    expect(text(host, '.outer-slot .locale-value')).toBe('zh-CN')
    expect(text(host, '.inner-slot .locale-value')).toBe('en-US')
    expect(text(host, '.inner-slot .locale-empty')).toBe('No data')
    unmount()
  })
})
