import { createComponent, type Block, type VaporComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiToolCall from '../tool-call.vue'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-tool-call')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function toggleButton(container: HTMLElement): HTMLButtonElement {
  const el = container.querySelector<HTMLButtonElement>('button.fit-ai-tool-call__toggle')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function panel(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-tool-call__panel')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function statusEl(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-tool-call__status')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function retryButton(container: HTMLElement): HTMLButtonElement | null {
  return container.querySelector<HTMLButtonElement>('.fit-ai-tool-call__retry')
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

describe('FitAiToolCall', () => {
  it('默认渲染：section 语义、name 作标题、pending 状态、默认收起与 aria 关联', () => {
    const h = mountVapor(FitAiToolCall, {
      props: { name: 'search_docs', arguments: '{"query":"FitUI"}', result: '{"total":1}' },
    })
    const container = root(h.container)
    expect(container.tagName).toBe('SECTION')
    expect(container.getAttribute('aria-label')).toBe('工具调用 search_docs')
    expect(container.classList.contains('is-pending')).toBe(true)
    expect(container.classList.contains('is-open')).toBe(false)
    expect(text(container.querySelector('.fit-ai-tool-call__title'))).toBe('search_docs')
    expect(container.querySelector('.fit-ai-tool-call__name')).toBeNull()

    const toggle = toggleButton(h.container)
    expect(toggle.type).toBe('button')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    const body = panel(h.container)
    expect(body.id).toBeTruthy()
    expect(toggle.getAttribute('aria-controls')).toBe(body.id)
    expect(body.hidden).toBe(true)

    const status = statusEl(h.container)
    expect(status.getAttribute('role')).toBe('status')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(text(status)).toBe('等待执行')

    const pres = [...h.container.querySelectorAll<HTMLElement>('pre.fit-ai-tool-call__code')]
    expect(pres).toHaveLength(2)
    expect(pres[0]?.getAttribute('tabindex')).toBe('0')
    expect(pres[0]?.querySelector('code')?.textContent).toBe('{"query":"FitUI"}')
    expect(pres[1]?.querySelector('code')?.textContent).toBe('{"total":1}')
    const labels = [...h.container.querySelectorAll('.fit-ai-tool-call__section-label')].map(
      (node) => text(node),
    )
    expect(labels).toEqual(['参数', '结果'])
    h.unmount()
  })

  it('status 四种状态：类名/状态文案/指示器与默认展开策略（error 默认展开，其余收起）', () => {
    const pending = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'pending', arguments: 'a' },
    })
    expect(root(pending.container).classList.contains('is-pending')).toBe(true)
    expect(text(statusEl(pending.container))).toBe('等待执行')
    expect(toggleButton(pending.container).getAttribute('aria-expanded')).toBe('false')
    expect(panel(pending.container).hidden).toBe(true)
    expect(pending.container.querySelector('.fit-ai-tool-call__spinner')).toBeNull()
    pending.unmount()

    const running = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'running', arguments: 'a' },
    })
    expect(root(running.container).classList.contains('is-running')).toBe(true)
    expect(text(statusEl(running.container))).toBe('执行中…')
    expect(toggleButton(running.container).getAttribute('aria-expanded')).toBe('false')
    expect(
      running.container.querySelector('.fit-ai-tool-call__icon .fit-ai-tool-call__spinner'),
    ).not.toBeNull()
    running.unmount()

    const success = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'success', result: 'ok' },
    })
    expect(root(success.container).classList.contains('is-success')).toBe(true)
    expect(text(statusEl(success.container))).toBe('执行成功')
    expect(toggleButton(success.container).getAttribute('aria-expanded')).toBe('false')
    success.unmount()

    const error = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'error', error: '失败原因' },
    })
    expect(root(error.container).classList.contains('is-error')).toBe(true)
    expect(text(statusEl(error.container))).toBe('执行失败')
    expect(toggleButton(error.container).getAttribute('aria-expanded')).toBe('true')
    expect(panel(error.container).hidden).toBe(false)
    expect(text(error.container.querySelector('.fit-ai-tool-call__section-label'))).toBe('错误')
    expect(text(error.container.querySelector('.fit-ai-tool-call__code--error code'))).toBe(
      '失败原因',
    )
    expect(text(retryButton(error.container))).toBe('重试')
    error.unmount()
  })

  it('展开/收起受控与非受控：aria-expanded、update:open/toggle 事件与状态默认联动', async () => {
    const controlled = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'error', error: '失败', open: false },
    })
    const toggle = toggleButton(controlled.container)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(panel(controlled.container).hidden).toBe(true)
    toggle.click()
    await controlled.rerender()
    expect(controlled.emitted()['update:open']).toEqual([[true]])
    expect(controlled.emitted().toggle).toEqual([[true]])
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    await controlled.setProps({ open: true })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(panel(controlled.container).hidden).toBe(false)
    toggle.click()
    await controlled.rerender()
    expect(controlled.emitted()['update:open']).toEqual([[true], [false]])
    expect(controlled.emitted().toggle).toEqual([[true], [false]])
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    controlled.unmount()

    const uncontrolled = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'success', arguments: 'a', open: undefined },
    })
    const toggle2 = toggleButton(uncontrolled.container)
    expect(toggle2.getAttribute('aria-expanded')).toBe('false')
    toggle2.click()
    await uncontrolled.rerender()
    expect(toggle2.getAttribute('aria-expanded')).toBe('true')
    expect(panel(uncontrolled.container).hidden).toBe(false)
    expect(uncontrolled.emitted()['update:open']).toEqual([[true]])
    expect(uncontrolled.emitted().toggle).toEqual([[true]])
    toggle2.click()
    await uncontrolled.rerender()
    expect(toggle2.getAttribute('aria-expanded')).toBe('false')
    expect(uncontrolled.emitted()['update:open']).toEqual([[true], [false]])

    toggle2.click()
    await uncontrolled.rerender()
    await uncontrolled.setProps({ status: 'error' })
    expect(toggle2.getAttribute('aria-expanded')).toBe('true')
    await uncontrolled.setProps({ status: 'success' })
    expect(toggle2.getAttribute('aria-expanded')).toBe('true')
    uncontrolled.unmount()

    const auto = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'success', result: 'ok' },
    })
    expect(toggleButton(auto.container).getAttribute('aria-expanded')).toBe('false')
    await auto.setProps({ status: 'error', error: '失败' })
    expect(toggleButton(auto.container).getAttribute('aria-expanded')).toBe('true')
    expect(panel(auto.container).hidden).toBe(false)
    auto.unmount()
  })

  it('纯文本安全渲染：arguments/result/error 中的 HTML 不解析，原样作为文本呈现', () => {
    const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>'
    const h = mountVapor(FitAiToolCall, {
      props: {
        name: 'danger_tool',
        status: 'error',
        arguments: payload,
        result: payload,
        error: payload,
      },
    })
    expect(h.container.querySelector('img')).toBeNull()
    expect(h.container.querySelector('script')).toBeNull()
    const codes = [...h.container.querySelectorAll<HTMLElement>('pre code')]
    expect(codes).toHaveLength(3)
    expect(codes.every((code) => code.textContent === payload)).toBe(true)
    expect(codes.every((code) => code.children.length === 0)).toBe(true)
    h.unmount()
  })

  it('retry：仅 error 状态渲染重试按钮并 emit retry（无载荷）', () => {
    const error = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'error', error: '失败' },
    })
    const retry = retryButton(error.container)
    expect(retry).not.toBeNull()
    expect(retry?.type).toBe('button')
    expect(text(retry)).toBe('重试')
    retry?.click()
    expect(error.emitted().retry).toEqual([[]])
    error.unmount()

    for (const status of ['pending', 'running', 'success'] as const) {
      const other = mountVapor(FitAiToolCall, {
        props: { name: 'tool', status, arguments: 'a' },
      })
      expect(retryButton(other.container)).toBeNull()
      other.unmount()
    }
  })

  it('title 与 name 展示：提供 title 时展示标题与工具名标识；同名不重复；aria-label 取 name', () => {
    const h = mountVapor(FitAiToolCall, {
      props: { name: 'search_docs', title: '搜索文档', arguments: 'q' },
    })
    expect(text(h.container.querySelector('.fit-ai-tool-call__title'))).toBe('搜索文档')
    expect(text(h.container.querySelector('.fit-ai-tool-call__name'))).toBe('search_docs')
    expect(root(h.container).getAttribute('aria-label')).toBe('工具调用 search_docs')
    h.unmount()

    const same = mountVapor(FitAiToolCall, {
      props: { name: 'search_docs', title: 'search_docs', arguments: 'q' },
    })
    expect(text(same.container.querySelector('.fit-ai-tool-call__title'))).toBe('search_docs')
    expect(same.container.querySelector('.fit-ai-tool-call__name')).toBeNull()
    same.unmount()

    const onlyName = mountVapor(FitAiToolCall, { props: { name: 'get_weather' } })
    expect(text(onlyName.container.querySelector('.fit-ai-tool-call__title'))).toBe('get_weather')
    expect(onlyName.container.querySelector('.fit-ai-tool-call__name')).toBeNull()
    onlyName.unmount()
  })

  it('插槽 icon/arguments/result/actions：暴露作用域参数并替换对应区域', async () => {
    const captured: Record<string, Record<string, unknown>> = {}
    const h = mountVapor(FitAiToolCall, {
      props: {
        name: 'custom_tool',
        status: 'error',
        arguments: '参数原文',
        result: '结果原文',
        error: '默认错误',
        open: true,
      },
      slots: {
        icon: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.icon = props
          return el('span', `icon:${String(props.status)}:${String(props.toolName)}`, 'icon-probe')
        },
        arguments: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.arguments = props
          return el(
            'span',
            `args:${String(props.toolName)}:${String(props.arguments)}`,
            'args-probe',
          )
        },
        result: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.result = props
          return el(
            'span',
            `result:${String(props.status)}:${String(props.result)}`,
            'result-probe',
          )
        },
        actions: (p?: unknown) => {
          const props = p as Record<string, unknown>
          captured.actions = props
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'action-probe'
          button.textContent = `action:${String(props.status)}`
          button.addEventListener('click', () => {
            ;(props.retry as () => void)()
          })
          return button as unknown as Block
        },
      },
    })
    expect(text(h.container.querySelector('.icon-probe'))).toBe('icon:error:custom_tool')
    expect(text(h.container.querySelector('.args-probe'))).toBe('args:custom_tool:参数原文')
    expect(text(h.container.querySelector('.result-probe'))).toBe('result:error:结果原文')
    expect(text(h.container.querySelector('.action-probe'))).toBe('action:error')
    expect(h.container.querySelector('pre.fit-ai-tool-call__code')).not.toBeNull()
    expect(h.container.querySelectorAll('pre.fit-ai-tool-call__code')).toHaveLength(1)
    expect(retryButton(h.container)).not.toBeNull()

    h.container.querySelector<HTMLButtonElement>('.action-probe')?.click()
    expect(h.emitted().retry).toEqual([[]])
    expect(captured.icon?.status).toBe('error')
    expect(captured.icon?.toolName).toBe('custom_tool')
    expect(captured.arguments?.toolName).toBe('custom_tool')
    expect(captured.arguments?.arguments).toBe('参数原文')
    expect(captured.result?.result).toBe('结果原文')
    expect(captured.actions?.status).toBe('error')
    expect(typeof captured.actions?.retry).toBe('function')

    await h.setProps({ status: 'success' })
    await h.rerender()
    expect(captured.icon?.status).toBe('success')
    expect(captured.result?.status).toBe('success')
    expect(captured.actions?.status).toBe('success')
    expect(retryButton(h.container)).toBeNull()
    // 非 error 状态经 actions 插槽调用 retry() 不触发事件
    const slotRetry = captured.actions?.retry as (() => void) | undefined
    slotRetry?.()
    expect(h.emitted().retry).toEqual([[]])
    h.unmount()
  })

  it('插槽存在但对应文本为空时仍渲染 arguments/result 区块；无 body 时最小渲染', () => {
    const h = mountVapor(FitAiToolCall, {
      props: { name: 'empty_slots' },
      slots: {
        arguments: () => el('span', '空参数插槽', 'args-probe'),
        result: () => el('span', '空结果插槽', 'result-probe'),
      },
    })
    expect(toggleButton(h.container).getAttribute('aria-expanded')).toBe('false')
    expect(text(h.container.querySelector('.args-probe'))).toBe('空参数插槽')
    expect(text(h.container.querySelector('.result-probe'))).toBe('空结果插槽')
    h.unmount()

    const minimal = mountVapor(FitAiToolCall, { props: { name: 'get_weather' } })
    const minimalRoot = root(minimal.container)
    expect(minimalRoot.querySelector('button')).toBeNull()
    expect(minimalRoot.querySelector('.fit-ai-tool-call__panel')).toBeNull()
    expect(minimalRoot.querySelector('.fit-ai-tool-call__toggle--static')).not.toBeNull()
    expect(text(minimalRoot.querySelector('.fit-ai-tool-call__title'))).toBe('get_weather')
    expect(text(statusEl(minimal.container))).toBe('等待执行')
    expect(retryButton(minimal.container)).toBeNull()
    minimal.unmount()

    const minimalError = mountVapor(FitAiToolCall, {
      props: { name: 'get_weather', status: 'error' },
    })
    expect(minimalError.container.querySelector('button.fit-ai-tool-call__toggle')).toBeNull()
    expect(retryButton(minimalError.container)).not.toBeNull()
    minimalError.unmount()
  })

  it('i18n：en-US 标签/状态/区块/重试，运行时切换 zh-CN', async () => {
    const h = mountWithLocale(FitAiToolCall, {
      name: 'search_docs',
      status: 'error',
      arguments: 'args',
      result: 'result',
      error: 'boom',
    })
    expect(root(h.container).getAttribute('aria-label')).toBe('Tool call search_docs')
    expect(text(statusEl(h.container))).toBe('Failed')
    expect(text(retryButton(h.container))).toBe('Retry')
    expect(
      [...h.container.querySelectorAll('.fit-ai-tool-call__section-label')].map((node) =>
        text(node),
      ),
    ).toEqual(['Arguments', 'Result', 'Error'])
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('工具调用 search_docs')
    expect(text(statusEl(h.container))).toBe('执行失败')
    expect(text(retryButton(h.container))).toBe('重试')
    expect(
      [...h.container.querySelectorAll('.fit-ai-tool-call__section-label')].map((node) =>
        text(node),
      ),
    ).toEqual(['参数', '结果', '错误'])
    h.unmount()

    const labels: Array<[string, string, string]> = [
      ['pending', '等待执行', 'Pending'],
      ['running', '执行中…', 'Running…'],
      ['success', '执行成功', 'Succeeded'],
      ['error', '执行失败', 'Failed'],
    ]
    for (const [status, zh, en] of labels) {
      const zhHost = mountWithLocale(FitAiToolCall, { name: 'tool', status }, 'zh-CN')
      expect(text(statusEl(zhHost.container)), status).toBe(zh)
      zhHost.unmount()
      const enHost = mountWithLocale(FitAiToolCall, { name: 'tool', status }, 'en-US')
      expect(text(statusEl(enHost.container)), status).toBe(en)
      enHost.unmount()
    }
  })

  it('清理与无网络：切换/状态变化无计时器遗留，卸载后为 0；不发起网络请求', async () => {
    vi.useFakeTimers()
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const h = mountVapor(FitAiToolCall, {
      props: { name: 'tool', status: 'running', arguments: 'a', result: 'b' },
    })
    toggleButton(h.container).click()
    await h.rerender()
    await h.setProps({ status: 'error', error: 'boom' })
    expect(vi.getTimerCount()).toBe(0)
    expect(fetchSpy).not.toHaveBeenCalled()
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
