import { computed, createComponent, type Block, type VaporComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiThinking from '../thinking.vue'
import type { FitAiThinkingStatus, FitAiThinkingStep } from '../types'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-thinking')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function toggleButton(container: HTMLElement): HTMLButtonElement {
  const el = container.querySelector<HTMLButtonElement>('button.fit-ai-thinking__toggle')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function panel(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-thinking__panel')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function statusEl(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-thinking__status')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function text(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? ''
}

function el(tag: string, content: string, className: string): Block {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = content
  return node as unknown as Block
}

function configContext(): FitConfigContext {
  return {
    size: computed(() => 'md' as const),
    locale: computed(() => 'zh-CN'),
    primaryColor: computed(() => undefined),
    resolvedTheme: computed(() => 'light' as const),
    teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
  }
}

function mountWithLocale(
  Component: VaporComponent,
  props: Record<string, unknown>,
  locale: 'zh-CN' | 'en-US' = 'en-US',
) {
  const rawProps = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, () => value]),
  )
  return mountVapor(FitAiConfigProvider, {
    props: { locale },
    slots: { default: () => createComponent(Component, rawProps, null, true) },
  })
}

describe('FitAiThinking', () => {
  it('默认渲染：section 语义、默认标题/状态、done 默认收起、aria-expanded 与区域关联', () => {
    const h = mountVapor(FitAiThinking, { props: { content: '公开摘要文本' } })
    const container = root(h.container)
    expect(container.tagName).toBe('SECTION')
    expect(container.getAttribute('aria-label')).toBe('思考过程')
    expect(container.classList.contains('is-done')).toBe(true)
    expect(container.classList.contains('is-open')).toBe(false)

    const toggle = toggleButton(h.container)
    expect(toggle.type).toBe('button')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    const body = panel(h.container)
    expect(body.id).toBeTruthy()
    expect(toggle.getAttribute('aria-controls')).toBe(body.id)
    expect(body.hidden).toBe(true)
    expect(text(body.querySelector('.fit-ai-thinking__content'))).toBe('公开摘要文本')
    expect(body.querySelector('.fit-ai-thinking__steps')).toBeNull()

    const status = statusEl(h.container)
    expect(status.getAttribute('role')).toBe('status')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(text(status)).toBe('已完成')
    expect(h.container.querySelector('.fit-ai-thinking__indicator svg')).not.toBeNull()
    expect(h.container.querySelector('.fit-ai-thinking__title')?.textContent?.trim()).toBe(
      '思考过程',
    )
    h.unmount()
  })

  it('running 默认展开并显示旋转指示器；pending/error 默认收起且状态文案正确', () => {
    const running = mountVapor(FitAiThinking, {
      props: { content: '正在整理', status: 'running' },
    })
    const runningRoot = root(running.container)
    expect(runningRoot.classList.contains('is-running')).toBe(true)
    expect(runningRoot.classList.contains('is-open')).toBe(true)
    expect(toggleButton(running.container).getAttribute('aria-expanded')).toBe('true')
    expect(panel(running.container).hidden).toBe(false)
    expect(
      running.container.querySelector('.fit-ai-thinking__indicator .fit-ai-thinking__spinner'),
    ).not.toBeNull()
    expect(text(statusEl(running.container))).toBe('思考中…')
    running.unmount()

    const pending = mountVapor(FitAiThinking, {
      props: { content: '排队中', status: 'pending' },
    })
    expect(toggleButton(pending.container).getAttribute('aria-expanded')).toBe('false')
    expect(panel(pending.container).hidden).toBe(true)
    expect(text(statusEl(pending.container))).toBe('等待中')
    expect(pending.container.querySelector('.fit-ai-thinking__spinner')).toBeNull()
    pending.unmount()

    const error = mountVapor(FitAiThinking, {
      props: { content: '失败摘要', status: 'error' },
    })
    expect(toggleButton(error.container).getAttribute('aria-expanded')).toBe('false')
    expect(panel(error.container).hidden).toBe(true)
    expect(text(statusEl(error.container))).toBe('思考失败')
    expect(root(error.container).classList.contains('is-error')).toBe(true)
    error.unmount()
  })

  it('受控 open：点击 emit update:open/toggle，外部回流后展开收起；无 content/steps 时最小渲染', async () => {
    const h = mountVapor(FitAiThinking, {
      props: { content: '摘要', status: 'running', open: false },
    })
    const toggle = toggleButton(h.container)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(panel(h.container).hidden).toBe(true)
    toggle.click()
    await h.rerender()
    expect(h.emitted()['update:open']).toEqual([[true]])
    expect(h.emitted().toggle).toEqual([[true]])
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    await h.setProps({ open: true })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(panel(h.container).hidden).toBe(false)
    toggle.click()
    await h.rerender()
    expect(h.emitted()['update:open']).toEqual([[true], [false]])
    expect(h.emitted().toggle).toEqual([[true], [false]])
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    h.unmount()

    const minimal = mountVapor(FitAiThinking, { props: {} })
    const minimalRoot = root(minimal.container)
    expect(minimalRoot.querySelector('button')).toBeNull()
    expect(minimalRoot.querySelector('.fit-ai-thinking__panel')).toBeNull()
    expect(minimalRoot.querySelector('.fit-ai-thinking__toggle--static')).not.toBeNull()
    expect(text(minimalRoot.querySelector('.fit-ai-thinking__title'))).toBe('思考过程')
    expect(text(statusEl(minimal.container))).toBe('已完成')
    minimal.unmount()
  })

  it('非受控切换：点击切换内部展开态；用户接管后状态变化保持，未交互时 running→done 自动收起', async () => {
    const h = mountVapor(FitAiThinking, {
      props: { content: '摘要', status: 'done', open: undefined },
    })
    const toggle = toggleButton(h.container)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    toggle.click()
    await h.rerender()
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(panel(h.container).hidden).toBe(false)
    expect(h.emitted()['update:open']).toEqual([[true]])
    expect(h.emitted().toggle).toEqual([[true]])
    toggle.click()
    await h.rerender()
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(panel(h.container).hidden).toBe(true)
    expect(h.emitted()['update:open']).toEqual([[true], [false]])
    expect(h.emitted().toggle).toEqual([[true], [false]])

    toggle.click()
    await h.rerender()
    await h.setProps({ status: 'running' })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    await h.setProps({ status: 'done' })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    h.unmount()

    const auto = mountVapor(FitAiThinking, { props: { content: '摘要', status: 'running' } })
    expect(toggleButton(auto.container).getAttribute('aria-expanded')).toBe('true')
    await auto.setProps({ status: 'done' })
    expect(toggleButton(auto.container).getAttribute('aria-expanded')).toBe('false')
    expect(panel(auto.container).hidden).toBe(true)
    auto.unmount()
  })

  it('steps：ol/li 列表语义、状态图标与文案并存、缺省步骤状态继承组件状态', () => {
    const steps: FitAiThinkingStep[] = [
      { id: 's1', label: '理解问题', status: 'done' },
      { id: 's2', label: '检索资料', status: 'running' },
      { id: 's3', label: '整理答案', status: 'pending' },
      { id: 's4', label: '校验引用', status: 'error' },
    ]
    const h = mountVapor(FitAiThinking, {
      props: { content: '摘要文本', steps, status: 'running' },
    })
    expect(h.container.querySelector('ol.fit-ai-thinking__steps')).not.toBeNull()
    const items = [...h.container.querySelectorAll<HTMLElement>('.fit-ai-thinking__step')]
    expect(items).toHaveLength(4)
    expect(items.map((item) => text(item.querySelector('.fit-ai-thinking__step-label')))).toEqual([
      '理解问题',
      '检索资料',
      '整理答案',
      '校验引用',
    ])
    expect(items.map((item) => text(item.querySelector('.fit-ai-thinking__step-status')))).toEqual([
      '已完成',
      '思考中…',
      '等待中',
      '思考失败',
    ])
    expect(items.map((item) => item.classList.contains('is-done'))).toEqual([
      true,
      false,
      false,
      false,
    ])
    expect(items.map((item) => item.classList.contains('is-running'))).toEqual([
      false,
      true,
      false,
      false,
    ])
    expect(items.map((item) => item.classList.contains('is-pending'))).toEqual([
      false,
      false,
      true,
      false,
    ])
    expect(items.map((item) => item.classList.contains('is-error'))).toEqual([
      false,
      false,
      false,
      true,
    ])
    expect(
      items.every(
        (item) =>
          item.querySelector('.fit-ai-thinking__step-icon')?.getAttribute('aria-hidden') === 'true',
      ),
    ).toBe(true)
    expect(
      items[1]?.querySelector('.fit-ai-thinking__step-icon .fit-ai-thinking__spinner'),
    ).not.toBeNull()
    expect(items[0]?.querySelector('.fit-ai-thinking__spinner')).toBeNull()
    const contentEl = h.container.querySelector('.fit-ai-thinking__content')
    expect(text(contentEl)).toBe('摘要文本')
    h.unmount()

    const inherited = mountVapor(FitAiThinking, {
      props: { steps: [{ id: 'a', label: '步骤 A' }], status: 'done' },
    })
    const inheritedItem = inherited.container.querySelector<HTMLElement>('.fit-ai-thinking__step')
    expect(inheritedItem?.classList.contains('is-done')).toBe(true)
    expect(text(inheritedItem?.querySelector('.fit-ai-thinking__step-status'))).toBe('已完成')
    inherited.unmount()
  })

  it('duration：毫秒格式化为秒（整数去尾零），非法值不渲染；en-US 文案', () => {
    const h = mountVapor(FitAiThinking, { props: { content: '摘要', duration: 1200 } })
    expect(text(h.container.querySelector('.fit-ai-thinking__duration'))).toBe('用时 1.2 秒')
    h.unmount()

    const round = mountVapor(FitAiThinking, { props: { content: '摘要', duration: 2000 } })
    expect(text(round.container.querySelector('.fit-ai-thinking__duration'))).toBe('用时 2 秒')
    round.unmount()

    const zero = mountVapor(FitAiThinking, { props: { content: '摘要', duration: 0 } })
    expect(text(zero.container.querySelector('.fit-ai-thinking__duration'))).toBe('用时 0 秒')
    zero.unmount()

    for (const duration of [undefined, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const invalid = mountVapor(FitAiThinking, {
        props: duration === undefined ? { content: '摘要' } : { content: '摘要', duration },
      })
      expect(invalid.container.querySelector('.fit-ai-thinking__duration')).toBeNull()
      invalid.unmount()
    }

    const en = mountWithLocale(FitAiThinking, { content: 'Summary', duration: 1200 })
    expect(text(en.container.querySelector('.fit-ai-thinking__duration'))).toBe('Took 1.2s')
    en.unmount()
  })

  it('插槽 title/status/default：暴露作用域参数并替换对应内容，根 aria-label 取 title prop/字典', async () => {
    const captured: Record<string, Record<string, unknown>> = {}
    const steps: FitAiThinkingStep[] = [
      { id: 's1', label: '步骤一', status: 'done' },
      { id: 's2', label: '步骤二', status: 'running' },
    ]
    const h = mountVapor(FitAiThinking, {
      props: { title: '自定义标题', content: '原文', steps, status: 'running', duration: 1500 },
      slots: {
        title: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.title = props
          return el('span', `title-slot:${String(props.title)}`, 'title-probe')
        },
        status: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.status = props
          return el('span', `status-slot:${String(props.status)}`, 'status-probe')
        },
        default: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.default = props
          return el(
            'span',
            `default-slot:${String(props.status)}:${(props.steps as unknown[]).length}`,
            'default-probe',
          )
        },
      },
    })
    const container = root(h.container)
    expect(container.getAttribute('aria-label')).toBe('自定义标题')
    expect(text(h.container.querySelector('.title-probe'))).toBe('title-slot:自定义标题')
    expect(text(h.container.querySelector('.status-probe'))).toBe('status-slot:running')
    expect(text(h.container.querySelector('.default-probe'))).toBe('default-slot:running:2')
    expect(h.container.querySelector('.fit-ai-thinking__content')).toBeNull()
    expect(h.container.querySelector('.fit-ai-thinking__steps')).toBeNull()
    expect(captured.title?.title).toBe('自定义标题')
    expect(captured.title?.status).toBe('running')
    expect(captured.title?.open).toBe(true)
    expect(captured.status?.status).toBe('running')
    expect(captured.default?.content).toBe('原文')
    expect(((captured.default?.steps ?? []) as FitAiThinkingStep[]).map((step) => step.id)).toEqual(
      ['s1', 's2'],
    )

    await h.setProps({ status: 'done', open: false })
    await h.rerender()
    expect(captured.title?.status).toBe('done')
    expect(captured.title?.open).toBe(false)
    expect(captured.status?.status).toBe('done')
    expect(captured.default?.status).toBe('done')
    h.unmount()

    const fallbackLabel = mountVapor(FitAiThinking, {
      props: { content: '摘要' },
      slots: { title: () => el('span', '仅插槽标题', 'title-probe') },
    })
    expect(root(fallbackLabel.container).getAttribute('aria-label')).toBe('思考过程')
    expect(text(fallbackLabel.container.querySelector('.title-probe'))).toBe('仅插槽标题')
    fallbackLabel.unmount()
  })

  it('i18n：en-US 默认标题/状态/用时，运行时切换 zh-CN，显式 title 覆盖优先', async () => {
    const h = mountWithLocale(FitAiThinking, {
      content: 'Summary',
      status: 'running',
      duration: 1200,
    })
    expect(root(h.container).getAttribute('aria-label')).toBe('Thinking')
    expect(text(h.container.querySelector('.fit-ai-thinking__title'))).toBe('Thinking')
    expect(text(statusEl(h.container))).toBe('Thinking…')
    expect(text(h.container.querySelector('.fit-ai-thinking__duration'))).toBe('Took 1.2s')
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('思考过程')
    expect(text(h.container.querySelector('.fit-ai-thinking__title'))).toBe('思考过程')
    expect(text(statusEl(h.container))).toBe('思考中…')
    expect(text(h.container.querySelector('.fit-ai-thinking__duration'))).toBe('用时 1.2 秒')

    const expectedZh: Array<[FitAiThinkingStatus, string]> = [
      ['pending', '等待中'],
      ['running', '思考中…'],
      ['done', '已完成'],
      ['error', '思考失败'],
    ]
    for (const [status, label] of expectedZh) {
      const zh = mountWithLocale(FitAiThinking, { content: '摘要', status }, 'zh-CN')
      expect(text(statusEl(zh.container)), status).toBe(label)
      zh.unmount()
      const en = mountWithLocale(FitAiThinking, { content: 'Summary', status }, 'en-US')
      expect(text(statusEl(en.container)), status).toBe(
        { pending: 'Pending', running: 'Thinking…', done: 'Completed', error: 'Failed' }[status],
      )
      en.unmount()
    }
    h.unmount()

    const custom = mountWithLocale(FitAiThinking, { title: 'Custom thinking', content: 'Summary' })
    expect(root(custom.container).getAttribute('aria-label')).toBe('Custom thinking')
    expect(text(custom.container.querySelector('.fit-ai-thinking__title'))).toBe('Custom thinking')
    custom.unmount()
  })

  it('纯文本安全渲染：content/steps label 中的 HTML 不解析，且不发起任何网络请求', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>'
    const h = mountVapor(FitAiThinking, {
      props: {
        content: payload,
        steps: [{ id: 'x', label: payload, status: 'done' }],
        status: 'done',
      },
    })
    expect(h.container.querySelector('img')).toBeNull()
    expect(h.container.querySelector('script')).toBeNull()
    expect(h.container.querySelector('.fit-ai-thinking__content')?.textContent).toBe(payload)
    expect(h.container.querySelector('.fit-ai-thinking__step-label')?.textContent).toBe(payload)
    toggleButton(h.container).click()
    await h.rerender()
    expect(fetchSpy).not.toHaveBeenCalled()
    h.unmount()
  })

  it('清理：切换与状态变化不产生遗留计时器，卸载后计时器为 0', async () => {
    vi.useFakeTimers()
    const h = mountVapor(FitAiThinking, {
      props: { content: '摘要', status: 'running', steps: [{ id: 's1', label: '步骤' }] },
      provide: { [CONFIG_CONTEXT_KEY]: configContext() },
    })
    toggleButton(h.container).click()
    await h.rerender()
    await h.setProps({ status: 'done' })
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
