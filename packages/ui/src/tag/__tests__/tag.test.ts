import { computed } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTag from '../tag.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-tag')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function provideConfigSize(size: FitSize) {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => size),
      locale: computed(() => 'zh-CN'),
      primaryColor: computed(() => undefined),
      resolvedTheme: computed(() => 'light' as const),
      teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
    },
  }
}

describe('FitTag', () => {
  it('默认渲染：span 根节点、neutral/solid/md、label 文本', () => {
    const h = mountVapor(FitTag, { props: { label: '测试标签' } })
    const el = root(h.container)
    expect(el.tagName).toBe('SPAN')
    expect(el.classList.contains('fit-tag--neutral')).toBe(true)
    expect(el.classList.contains('fit-tag--solid')).toBe(true)
    expect(el.classList.contains('fit-tag--md')).toBe(true)
    expect(el.textContent).toContain('测试标签')
    h.unmount()
  })

  it('语义色全集：primary/neutral/success/warning/danger/info 类切换', async () => {
    const colors = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const
    const h = mountVapor(FitTag, { props: { label: 'tag' } })
    const el = root(h.container)
    for (const color of colors) {
      await h.setProps({ color })
      expect(el.classList.contains(`fit-tag--${color}`)).toBe(true)
    }
    h.unmount()
  })

  it('变体全集：solid/outline/soft/ghost/text 类切换', async () => {
    const variants = ['solid', 'outline', 'soft', 'ghost', 'text'] as const
    const h = mountVapor(FitTag, { props: { label: 'tag' } })
    const el = root(h.container)
    for (const variant of variants) {
      await h.setProps({ variant })
      expect(el.classList.contains(`fit-tag--${variant}`)).toBe(true)
    }
    h.unmount()
  })

  it('尺寸档位 sm/md/lg 类切换', async () => {
    const h = mountVapor(FitTag, { props: { label: 'tag', size: 'sm' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-tag--sm')).toBe(true)
    await h.setProps({ size: 'lg' })
    expect(el.classList.contains('fit-tag--lg')).toBe(true)
    expect(el.classList.contains('fit-tag--sm')).toBe(false)
    h.unmount()
  })

  it('尺寸继承 ConfigProvider（无显式 size 时）', () => {
    const h = mountVapor(FitTag, { props: { label: 'tag' }, provide: provideConfigSize('lg') })
    const el = root(h.container)
    expect(el.classList.contains('fit-tag--lg')).toBe(true)
    expect(el.classList.contains('fit-tag--md')).toBe(false)
    h.unmount()
  })

  it('显式 size 优先于 ConfigProvider', () => {
    const h = mountVapor(FitTag, {
      props: { label: 'tag', size: 'sm' },
      provide: provideConfigSize('lg'),
    })
    const el = root(h.container)
    expect(el.classList.contains('fit-tag--sm')).toBe(true)
    expect(el.classList.contains('fit-tag--lg')).toBe(false)
    h.unmount()
  })

  it('closable：原生关闭按钮可访问名称，点击发出 close 且不冒泡 click', () => {
    const h = mountVapor(FitTag, { props: { label: '可关闭', closable: true } })
    const el = root(h.container)
    const close = el.querySelector('button.fit-tag__close') as HTMLButtonElement
    expect(close).not.toBeNull()
    expect(close.getAttribute('type')).toBe('button')
    expect(close.getAttribute('aria-label')).toBe('关闭标签')
    expect(close.disabled).toBe(false)
    close.click()
    expect(h.emitted().close).toHaveLength(1)
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('disabled：is-disabled 类、关闭按钮原生禁用、close 不发出；click 仍发出（旧行为）', () => {
    const h = mountVapor(FitTag, { props: { label: '禁用', closable: true, disabled: true } })
    const el = root(h.container)
    expect(el.classList.contains('is-disabled')).toBe(true)
    const close = el.querySelector('button.fit-tag__close') as HTMLButtonElement
    expect(close.disabled).toBe(true)
    close.click()
    expect(h.emitted().close).toBeUndefined()
    el.click()
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
  })

  it('disabled 守卫：合成 click 直达关闭处理器仍不发出 close', () => {
    const h = mountVapor(FitTag, { props: { label: '禁用', closable: true, disabled: true } })
    const close = h.container.querySelector('button.fit-tag__close') as HTMLButtonElement
    // dispatchEvent 绕过原生 disabled 吞点击，验证处理器内守卫
    close.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(h.emitted().close).toBeUndefined()
    h.unmount()
  })

  it('round 添加 is-round 类', async () => {
    const h = mountVapor(FitTag, { props: { label: '圆角', round: true } })
    const el = root(h.container)
    expect(el.classList.contains('is-round')).toBe(true)
    await h.setProps({ round: false })
    expect(el.classList.contains('is-round')).toBe(false)
    h.unmount()
  })

  it('hit 添加 is-hit 类（高亮边框）', () => {
    const h = mountVapor(FitTag, { props: { label: '高亮边框', hit: true } })
    expect(root(h.container).classList.contains('is-hit')).toBe(true)
    h.unmount()
  })

  it('click 事件携带原生 MouseEvent', () => {
    const h = mountVapor(FitTag, { props: { label: '点击' } })
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('customColor 设置自定义背景与边框色', () => {
    const h = mountVapor(FitTag, { props: { label: '自定义', customColor: '#409eff' } })
    const el = root(h.container)
    // jsdom 将 hex 归一化为 rgb（#409eff = rgb(64, 158, 255)）
    expect(el.style.backgroundColor).toBe('rgb(64, 158, 255)')
    expect(el.style.borderColor).toBe('rgb(64, 158, 255)')
    h.unmount()
  })

  it('disabled：根节点 aria-disabled="true"，恢复后移除（axe 豁免非活动控件）', async () => {
    const h = mountVapor(FitTag, { props: { label: '禁用', disabled: true } })
    const el = root(h.container)
    expect(el.getAttribute('aria-disabled')).toBe('true')
    await h.setProps({ disabled: false })
    expect(el.hasAttribute('aria-disabled')).toBe(false)
    h.unmount()
  })

  it('customColor 前景自适应：浅底深字、深底浅字（任意 hex 色明暗主题均达 AA）', async () => {
    const h = mountVapor(FitTag, { props: { label: '自定义', customColor: '#409eff' } })
    const el = root(h.container)
    // #409eff 相对亮度 0.328：白字仅 2.78:1，须转黑字（7.55:1）
    expect(el.style.color).toBe('rgb(0, 0, 0)')
    await h.setProps({ customColor: '#1f2d3d' })
    expect(el.style.color).toBe('rgb(255, 255, 255)')
    // 三位 hex 缩写同样支持（#fff → 黑字）
    await h.setProps({ customColor: '#fff' })
    expect(el.style.color).toBe('rgb(0, 0, 0)')
    // 极低亮度通道（sRGB 线性化分段下支）：#000 → 白字
    await h.setProps({ customColor: '#000' })
    expect(el.style.color).toBe('rgb(255, 255, 255)')
    h.unmount()
  })

  it('customColor 非 hex 值不注入前景色（保持变体前景，行为不回归）', () => {
    const h = mountVapor(FitTag, { props: { label: '自定义', customColor: 'rebeccapurple' } })
    const el = root(h.container)
    expect(el.style.color).toBe('')
    h.unmount()
  })

  it('default 插槽覆盖 label；icon 插槽装饰性渲染', () => {
    const h = mountVapor(FitTag, {
      props: { label: '被覆盖' },
      slots: { default: '自定义内容', icon: '★' },
    })
    const el = root(h.container)
    expect(el.textContent).toContain('自定义内容')
    expect(el.textContent).not.toContain('被覆盖')
    const icon = el.querySelector('.fit-tag__icon')
    expect(icon?.textContent).toBe('★')
    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    h.unmount()
  })

  it('无 closable 时不渲染关闭按钮', () => {
    const h = mountVapor(FitTag, { props: { label: '普通' } })
    expect(h.container.querySelector('.fit-tag__close')).toBeNull()
    h.unmount()
  })
})
