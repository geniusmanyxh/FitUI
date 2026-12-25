import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitCodeBlock from '../code-block.vue'
import { highlight } from '../highlight'

function click(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

function copyButton(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-code-block__copy')
  expect(el).not.toBeNull()
  return el!
}

function feedback(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-code-block__feedback')
  expect(el).not.toBeNull()
  return el!
}

function lineEls(h: { container: HTMLElement }): HTMLElement[] {
  return Array.from(h.container.querySelectorAll<HTMLElement>('.fit-code-block__line'))
}

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(writeText) },
    configurable: true,
  })
}

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
})

describe('FitCodeBlock', () => {
  it('默认渲染：默认标题「代码示例」与语言 js（旧用例1 对照）', () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'const x = 1' } })
    expect(h.container.querySelector('.fit-code-block')).not.toBeNull()
    expect(h.container.querySelector('.fit-code-block__title')!.textContent).toBe('代码示例')
    expect(h.container.querySelector('.fit-code-block__lang')!.textContent).toBe('js')
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toContain('const x = 1')
    h.unmount()
  })

  it('接受 title/language 并正确渲染（旧用例2 对照，lang→language、theme prop 移除）', () => {
    const h = mountVapor(FitCodeBlock, {
      props: { title: '示例代码', code: 'console.log(1)', language: 'ts' },
    })
    expect(h.container.querySelector('.fit-code-block__title')!.textContent).toBe('示例代码')
    expect(h.container.querySelector('.fit-code-block__lang')!.textContent).toBe('ts')
    // theme prop 移除：组件根不再输出 data-theme，主题由祖先 data-fit-theme 驱动
    expect(h.container.querySelector('.fit-code-block')!.getAttribute('data-theme')).toBeNull()
    h.unmount()
  })

  it('语言切换不报错且标签更新（旧用例3 对照）', async () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'let x', language: 'js' } })
    await h.setProps({ language: 'ts' })
    expect(h.container.querySelector('.fit-code-block__lang')!.textContent).toBe('ts')
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toContain('let x')
    h.unmount()
  })

  it('主题随 data-fit-theme 明暗切换（旧用例4 替代：theme prop→环境主题）', async () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'let x' }, theme: 'light' })
    expect(h.container.getAttribute('data-fit-theme')).toBe('light')
    h.container.setAttribute('data-fit-theme', 'dark')
    await nextTick()
    expect(h.container.querySelector('.fit-code-block')).not.toBeNull()
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toContain('let x')
    h.unmount()
  })

  it('高亮异步按需：未加载完成前纯文本降级，加载后出现语义 token', async () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'const x = 1' } })
    // 首帧同步渲染：无高亮 token，代码以纯文本可见
    expect(h.container.querySelector('.fit-code-block__token--keyword')).toBeNull()
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toContain('const x = 1')
    await vi.waitFor(() => {
      const keyword = h.container.querySelector('.fit-code-block__token--keyword')
      expect(keyword?.textContent).toBe('const')
    })
    const number = h.container.querySelector('.fit-code-block__token--number')
    expect(number?.textContent).toBe('1')
    h.unmount()
  })

  it('高亮 chunk 加载失败：优雅降级为纯文本，无未处理 rejection', async () => {
    // 模拟动态 import('./highlight') 网络加载失败（rejection 必须被组件吞掉）
    vi.resetModules()
    vi.doMock('../highlight', () => Promise.reject(new Error('chunk load failed')))
    try {
      const h = mountVapor(FitCodeBlock, { props: { code: 'const x = 1' } })
      await nextTick()
      await nextTick()
      // 保持纯文本降级：原文可见、无语义 token
      expect(h.container.querySelector('.fit-code-block__code')!.textContent).toContain(
        'const x = 1',
      )
      expect(h.container.querySelector('.fit-code-block__token--keyword')).toBeNull()
      const tokens = h.container.querySelectorAll('.fit-code-block__token')
      expect(tokens.length).toBeGreaterThan(0)
      for (const token of tokens) {
        expect(token.classList.contains('fit-code-block__token--plain')).toBe(true)
      }
      h.unmount()
    } finally {
      vi.doUnmock('../highlight')
      vi.resetModules()
    }
  })

  it('code/language 快速切换以最后一次为准（竞态保护）', async () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'const x = 1', language: 'js' } })
    await h.setProps({ code: '.a { color: red; }', language: 'css' })
    await vi.waitFor(() => {
      const property = h.container.querySelector('.fit-code-block__token--property')
      expect(property?.textContent).toBe('color')
    })
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toBe(
      '.a { color: red; }',
    )
    expect(h.container.querySelector('.fit-code-block__token--keyword')).toBeNull()
    h.unmount()
  })

  it('plaintext 不高亮：全部 token 为 plain', async () => {
    const h = mountVapor(FitCodeBlock, {
      props: { code: 'const x = 1', language: 'plaintext' },
    })
    await nextTick()
    await nextTick()
    expect(h.container.querySelector('.fit-code-block__token--keyword')).toBeNull()
    const tokens = h.container.querySelectorAll('.fit-code-block__token')
    expect(tokens.length).toBeGreaterThan(0)
    for (const token of tokens) {
      expect(token.classList.contains('fit-code-block__token--plain')).toBe(true)
    }
    h.unmount()
  })

  it('多行代码按行渲染，lineNumbers 显示行号且 aria-hidden', async () => {
    const h = mountVapor(FitCodeBlock, {
      props: { code: 'a\nb\nc', language: 'plaintext', lineNumbers: true },
    })
    const lines = lineEls(h)
    expect(lines).toHaveLength(3)
    const numbers = h.container.querySelectorAll('.fit-code-block__line-number')
    expect(Array.from(numbers).map((el) => el.textContent)).toEqual(['1', '2', '3'])
    for (const el of numbers) {
      expect(el.getAttribute('aria-hidden')).toBe('true')
    }
    h.unmount()
  })

  it('默认不显示行号；空行保持独立行', () => {
    const h = mountVapor(FitCodeBlock, { props: { code: 'a\n\nb', language: 'plaintext' } })
    expect(h.container.querySelector('.fit-code-block__line-number')).toBeNull()
    expect(lineEls(h)).toHaveLength(3)
    h.unmount()
  })

  it('代码中的 HTML 以文本渲染，不产生真实元素（禁 v-html）', () => {
    const code = '<script>alert(1)</script>'
    const h = mountVapor(FitCodeBlock, { props: { code, language: 'html' } })
    expect(h.container.querySelector('script')).toBeNull()
    expect(h.container.querySelector('.fit-code-block__code')!.textContent).toBe(code)
    h.unmount()
  })

  it('复制成功：clipboard 写入原文并显示「已复制」，2 秒后复位', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn((_text: string) => Promise.resolve())
    stubClipboard(writeText)
    const h = mountVapor(FitCodeBlock, { props: { code: 'const x = 1' } })
    expect(copyButton(h).getAttribute('aria-label')).toBe('复制代码')
    expect(feedback(h).getAttribute('role')).toBe('status')
    click(copyButton(h))
    await vi.waitFor(() => expect(feedback(h).textContent).toBe('已复制'))
    expect(writeText).toHaveBeenCalledWith('const x = 1')
    vi.advanceTimersByTime(2000)
    await nextTick()
    expect(feedback(h).textContent).toBe('')
    h.unmount()
  })

  it('复制失败：显示「复制失败」反馈并按时复位', async () => {
    vi.useFakeTimers()
    stubClipboard(() => Promise.reject(new Error('denied')))
    // jsdom 无 execCommand，降级路径同样失败
    const h = mountVapor(FitCodeBlock, { props: { code: 'x' } })
    click(copyButton(h))
    await vi.waitFor(() => expect(feedback(h).textContent).toBe('复制失败'))
    // 降级路径失败也不得泄漏临时 textarea
    expect(document.querySelector('textarea')).toBeNull()
    vi.advanceTimersByTime(2000)
    await nextTick()
    expect(feedback(h).textContent).toBe('')
    h.unmount()
  })

  it('clipboard 不可用时降级 execCommand 复制，临时 textarea 被清理', async () => {
    vi.useFakeTimers()
    const execCommand = vi.fn(() => true)
    ;(document as unknown as { execCommand: typeof execCommand }).execCommand = execCommand
    const h = mountVapor(FitCodeBlock, { props: { code: 'fallback' } })
    click(copyButton(h))
    await vi.waitFor(() => expect(feedback(h).textContent).toBe('已复制'))
    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(document.querySelector('textarea')).toBeNull()
    h.unmount()
  })

  it('卸载时清理反馈计时器', async () => {
    vi.useFakeTimers()
    stubClipboard(() => Promise.resolve())
    const h = mountVapor(FitCodeBlock, { props: { code: 'x' } })
    click(copyButton(h))
    await vi.waitFor(() => expect(feedback(h).textContent).toBe('已复制'))
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('highlight tokenizer', () => {
  it('js：关键字/字符串/数字/注释/函数名分类', () => {
    const lines = highlight("// note\nconst s = fn('a', 42)", 'js')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toEqual([{ text: '// note', type: 'comment' }])
    const types = lines[1]!.map((token) => `${token.type}:${token.text}`)
    expect(types).toContain('keyword:const')
    expect(types).toContain("string:'a'")
    expect(types).toContain('number:42')
    expect(types).toContain('function:fn')
  })

  it('ts：接口与类型关键字', () => {
    const lines = highlight('interface A { x: number }', 'ts')
    expect(lines[0]![0]).toEqual({ text: 'interface', type: 'keyword' })
  })

  it('多行块注释与模板字符串跨行拆分', () => {
    const lines = highlight('/* a\nb */ `x\ny`', 'js')
    expect(lines).toHaveLength(3)
    expect(lines[0]!.map((t) => t.type)).toEqual(['comment'])
    expect(lines[1]!.map((t) => t.type)).toEqual(['comment', 'plain', 'string'])
    expect(lines[2]!.map((t) => t.type)).toEqual(['string'])
  })

  it('html：标签/属性/字符串/注释分类', () => {
    const lines = highlight('<!-- c -->\n<a href="x">t</a>', 'html')
    expect(lines[0]).toEqual([{ text: '<!-- c -->', type: 'comment' }])
    const types = lines[1]!.map((token) => `${token.type}:${token.text}`)
    expect(types).toContain('tag:a')
    expect(types).toContain('attr:href')
    expect(types).toContain('string:"x"')
    expect(types).toContain('plain:t')
  })

  it('css：属性/数值/_at 关键字/注释分类', () => {
    const lines = highlight('/* c */\n@media (min-width: 12px) { .a { color: #fff; } }', 'css')
    expect(lines[0]).toEqual([{ text: '/* c */', type: 'comment' }])
    const types = lines[1]!.map((token) => `${token.type}:${token.text}`)
    expect(types).toContain('keyword:@media')
    expect(types).toContain('property:min-width')
    expect(types).toContain('number:12px')
    expect(types).toContain('property:color')
    expect(types).toContain('number:#fff')
  })

  it('plaintext：整段 plain；未闭合字符串/注释不丢字符', () => {
    expect(highlight('a\nb', 'plaintext')).toEqual([
      [{ text: 'a', type: 'plain' }],
      [{ text: 'b', type: 'plain' }],
    ])
    const unterminated = highlight("const s = 'abc", 'js')
    expect(unterminated[0]!.map((t) => t.text).join('')).toBe("const s = 'abc")
    const openComment = highlight('/* abc', 'js')
    expect(openComment[0]).toEqual([{ text: '/* abc', type: 'comment' }])
  })
})
