import { computed } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitAiSender from '../sender.vue'
import ExposeHost from './expose-host.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-sender')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function textarea(container: HTMLElement): HTMLTextAreaElement {
  const el = container.querySelector('textarea.fit-ai-sender__inner')
  expect(el).not.toBeNull()
  return el as HTMLTextAreaElement
}

function action(container: HTMLElement): HTMLButtonElement {
  const el = container.querySelector('button.fit-ai-sender__action')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function type(el: HTMLTextAreaElement, value: string) {
  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function pressEnter(el: HTMLTextAreaElement, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
    ...init,
  })
  el.dispatchEvent(event)
  return event
}

function configContext(size: 'sm' | 'md' | 'lg'): FitConfigContext {
  return {
    size: computed(() => size),
    locale: computed(() => 'zh-CN'),
    primaryColor: computed(() => undefined),
    resolvedTheme: computed(() => 'light' as const),
    teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
  }
}

describe('FitAiSender', () => {
  it('默认渲染：md 尺寸 + 原生 textarea + 发送按钮 + label 关联', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '' } })
    expect(root(h.container).classList.contains('fit-ai-sender--md')).toBe(true)
    const ta = textarea(h.container)
    const label = h.container.querySelector('label.fit-ai-sender__label')
    expect(label).not.toBeNull()
    expect(label?.getAttribute('for')).toBe(ta.id)
    expect(label?.textContent).toBe('消息输入')
    expect(action(h.container).getAttribute('aria-label')).toBe('发送')
    h.unmount()
  })

  it('稳定 ID：模块级计数器递增，禁实例 UID；自定义 id 透传', () => {
    const h1 = mountVapor(FitAiSender, { props: { modelValue: '' } })
    const h2 = mountVapor(FitAiSender, { props: { modelValue: '' } })
    const id1 = textarea(h1.container).id
    const id2 = textarea(h2.container).id
    expect(id1).toMatch(/^fit-ai-sender-\d+$/)
    expect(id2).toMatch(/^fit-ai-sender-\d+$/)
    expect(id1).not.toBe(id2)
    h1.unmount()
    h2.unmount()
    const h3 = mountVapor(FitAiSender, { props: { modelValue: '', id: 'custom-sender' } })
    expect(textarea(h3.container).id).toBe('custom-sender')
    h3.unmount()
  })

  it('id prop 响应式更新（O-2）：textarea/label/error/status id 联动', async () => {
    const h = mountVapor(FitAiSender, {
      props: { modelValue: '', id: 'sender-a', error: '出错' },
    })
    expect(textarea(h.container).id).toBe('sender-a')
    expect(h.container.querySelector('label.fit-ai-sender__label')?.getAttribute('for')).toBe(
      'sender-a',
    )
    expect(h.container.querySelector('.fit-ai-sender__error')?.id).toBe('sender-a-error')
    expect(h.container.querySelector('.fit-ai-sender__status')?.id).toBe('sender-a-status')
    expect(textarea(h.container).getAttribute('aria-describedby')).toBe('sender-a-error')
    await h.setProps({ id: 'sender-b' })
    expect(textarea(h.container).id).toBe('sender-b')
    expect(h.container.querySelector('label.fit-ai-sender__label')?.getAttribute('for')).toBe(
      'sender-b',
    )
    expect(h.container.querySelector('.fit-ai-sender__error')?.id).toBe('sender-b-error')
    expect(h.container.querySelector('.fit-ai-sender__status')?.id).toBe('sender-b-status')
    expect(textarea(h.container).getAttribute('aria-describedby')).toBe('sender-b-error')
    await h.setProps({ id: undefined })
    expect(textarea(h.container).id).toMatch(/^fit-ai-sender-\d+$/)
    h.unmount()
  })

  it('v-model：输入发出 update:modelValue，回流后展示同步', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '' } })
    type(textarea(h.container), '你好')
    expect(h.emitted()['update:modelValue']).toEqual([['你好']])
    await h.setProps({ modelValue: '你好' })
    expect(textarea(h.container).value).toBe('你好')
    h.unmount()
  })

  it('IME：composition 期间不更新 model，compositionend 一次性提交', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '' } })
    const ta = textarea(h.container)
    ta.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    type(ta, 'ni')
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    ta.value = '你'
    ta.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你' }))
    expect(h.emitted()['update:modelValue']).toEqual([['你']])
    h.unmount()
  })

  it('IME：组合期间 Enter 禁误发送（isComposing ref 与 event.isComposing 双守卫）', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '你好' } })
    const ta = textarea(h.container)
    // 守卫一：compositionstart 后的组合期 Enter
    ta.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    pressEnter(ta)
    expect(h.emitted().submit).toBeUndefined()
    ta.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你好' }))
    await h.rerender()
    // 守卫二：仅 event.isComposing 标记（Safari 组合确认 Enter 先于 compositionend）
    pressEnter(ta, { isComposing: true })
    expect(h.emitted().submit).toBeUndefined()
    // 组合结束后 Enter 正常发送
    pressEnter(ta)
    expect(h.emitted().submit).toEqual([['你好']])
    h.unmount()
  })

  it('Enter 发送：载荷为 trim 后文本并阻止默认换行', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '  你好  ' } })
    const event = pressEnter(textarea(h.container))
    expect(event.defaultPrevented).toBe(true)
    expect(h.emitted().submit).toEqual([['你好']])
    h.unmount()
  })

  it('Shift+Enter 换行：不发送、不阻止默认行为', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '第一行' } })
    const event = pressEnter(textarea(h.container), { shiftKey: true })
    expect(event.defaultPrevented).toBe(false)
    expect(h.emitted().submit).toBeUndefined()
    h.unmount()
  })

  it('空文本禁发送：按钮禁用，Enter/纯空白均不 emit submit', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '' } })
    expect(action(h.container).disabled).toBe(true)
    pressEnter(textarea(h.container))
    expect(h.emitted().submit).toBeUndefined()
    await h.setProps({ modelValue: '   \n  ' })
    expect(action(h.container).disabled).toBe(true)
    pressEnter(textarea(h.container))
    expect(h.emitted().submit).toBeUndefined()
    await h.setProps({ modelValue: '内容' })
    expect(action(h.container).disabled).toBe(false)
    h.unmount()
  })

  it('发送按钮点击 emit submit（trim 载荷）', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: ' 问题 ' } })
    action(h.container).click()
    expect(h.emitted().submit).toEqual([['问题']])
    h.unmount()
  })

  it('loading：切换停止按钮，点击 emit stop；textarea 保持可编辑', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '问题', loading: true } })
    expect(root(h.container).classList.contains('is-loading')).toBe(true)
    const stop = action(h.container)
    expect(stop.getAttribute('aria-label')).toBe('停止生成')
    expect(textarea(h.container).disabled).toBe(false)
    // 发送中 Enter 不重复提交
    pressEnter(textarea(h.container))
    expect(h.emitted().submit).toBeUndefined()
    stop.click()
    expect(h.emitted().stop).toEqual([[]])
    await h.setProps({ loading: false })
    expect(action(h.container).getAttribute('aria-label')).toBe('发送')
    h.unmount()
  })

  it('状态可访问提示：生成中/已停止经 role=status 播报', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '', loading: true } })
    const status = h.container.querySelector('.fit-ai-sender__status')
    expect(status?.getAttribute('role')).toBe('status')
    expect(status?.textContent).toBe('正在生成回复')
    action(h.container).click()
    await h.setProps({ loading: false })
    expect(status?.textContent).toBe('已停止生成')
    // 重新进入生成态清除取消播报
    await h.setProps({ loading: true })
    expect(status?.textContent).toBe('正在生成回复')
    h.unmount()
  })

  it('error：role=alert 提示 + aria-invalid + aria-describedby 接线', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '', error: '网络异常，请重试' } })
    const ta = textarea(h.container)
    const alert = h.container.querySelector('.fit-ai-sender__error')
    expect(alert?.getAttribute('role')).toBe('alert')
    expect(alert?.textContent).toBe('网络异常，请重试')
    expect(ta.getAttribute('aria-invalid')).toBe('true')
    expect(ta.getAttribute('aria-describedby')).toBe(alert?.id)
    expect(root(h.container).classList.contains('is-error')).toBe(true)
    await h.setProps({ error: undefined })
    expect(h.container.querySelector('.fit-ai-sender__error')).toBeNull()
    expect(ta.getAttribute('aria-invalid')).toBeNull()
    h.unmount()
  })

  it('disabled：is-disabled + 原生 disabled + 发送按钮禁用', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '内容', disabled: true } })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    expect(textarea(h.container).disabled).toBe(true)
    expect(action(h.container).disabled).toBe(true)
    pressEnter(textarea(h.container))
    expect(h.emitted().submit).toBeUndefined()
    h.unmount()
  })

  it('size：显式 sm/lg 修饰类；缺省继承 ConfigProvider', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '', size: 'sm' } })
    expect(root(h.container).classList.contains('fit-ai-sender--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitAiSender, {
      props: { modelValue: '' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(h2.container).classList.contains('fit-ai-sender--lg')).toBe(true)
    h2.unmount()
    const h3 = mountVapor(FitAiSender, {
      props: { modelValue: '', size: 'sm' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(h3.container).classList.contains('fit-ai-sender--sm')).toBe(true)
    h3.unmount()
  })

  it('placeholder 与 maxlength 透传原生属性', () => {
    const h = mountVapor(FitAiSender, {
      props: { modelValue: '', placeholder: '请输入问题', maxlength: 200 },
    })
    const ta = textarea(h.container)
    expect(ta.placeholder).toBe('请输入问题')
    expect(ta.getAttribute('maxlength')).toBe('200')
    h.unmount()
  })

  it('autosize：默认按 minRows 计算高度，minRows/maxRows 生效；false 固定 rows', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '' } })
    await h.rerender()
    // jsdom 行高解析失败回退 20：默认 minRows=1 → 20px
    expect(textarea(h.container).style.height).toBe('20px')
    h.unmount()
    const h2 = mountVapor(FitAiSender, {
      props: { modelValue: '', autosize: { minRows: 2, maxRows: 4 } },
    })
    await h2.rerender()
    expect(textarea(h2.container).style.height).toBe('40px')
    h2.unmount()
    const h3 = mountVapor(FitAiSender, { props: { modelValue: '', autosize: false } })
    await h3.rerender()
    expect(textarea(h3.container).style.height).toBe('')
    expect(textarea(h3.container).rows).toBe(2)
    h3.unmount()
  })

  it('自定义 label 覆盖默认可访问名称', () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '', label: '向 AI 提问' } })
    expect(h.container.querySelector('label.fit-ai-sender__label')?.textContent).toBe('向 AI 提问')
    h.unmount()
  })
})

describe('FitAiSender 边界补充（E02）', () => {
  it('autosize：仅 maxRows 时 minRows 回退 1；内容超出 maxRows 固定高度并纵向滚动', async () => {
    const h = mountVapor(FitAiSender, {
      props: { modelValue: '', autosize: { maxRows: 2 } },
    })
    const ta = textarea(h.container)
    await h.rerender()
    expect(ta.style.height).toBe('20px')
    Object.defineProperty(ta, 'scrollHeight', { configurable: true, get: () => 200 })
    await h.setProps({ modelValue: '多行内容' })
    await h.rerender()
    expect(ta.style.height).toBe('40px')
    expect(ta.style.overflowY).toBe('auto')
    h.unmount()
  })

  it('autosize=false 时 model 变化不触发高度计算', async () => {
    const h = mountVapor(FitAiSender, { props: { modelValue: '', autosize: false } })
    await h.setProps({ modelValue: 'abc' })
    await h.rerender()
    expect(textarea(h.container).style.height).toBe('')
    h.unmount()
  })

  it('loading 且 disabled 时停止按钮禁用，点击不发出 stop', () => {
    const h = mountVapor(FitAiSender, {
      props: { modelValue: '', loading: true, disabled: true },
    })
    const stop = action(h.container)
    expect(stop.disabled).toBe(true)
    stop.click()
    expect(h.emitted().stop).toBeUndefined()
    h.unmount()
  })

  it('defineExpose：focus/blur 操作原生 textarea', () => {
    const h = mountVapor(ExposeHost)
    const ta = textarea(h.container)
    h.container.querySelector<HTMLButtonElement>('.focus-trigger')!.click()
    expect(document.activeElement).toBe(ta)
    h.container.querySelector<HTMLButtonElement>('.blur-trigger')!.click()
    expect(document.activeElement).not.toBe(ta)
    h.unmount()
  })
})
