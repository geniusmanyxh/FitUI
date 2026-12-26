import { describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitAiMarkdown from '../markdown.vue'

// jsdom 的 Blob 缺 stream()（目标浏览器均原生支持）：shiki wasm 内联包经
// Blob.stream()+DecompressionStream 解压 gzip，这里桥接到 Node Response 的 ReadableStream。
if (typeof Blob.prototype.stream !== 'function') {
  Blob.prototype.stream = function stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
    return new ReadableStream<Uint8Array<ArrayBuffer>>({
      start: async (controller) => {
        controller.enqueue(new Uint8Array(await this.arrayBuffer()))
        controller.close()
      },
    })
  }
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-markdown')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitAiMarkdown', () => {
  it('默认空 content：渲染空根节点', () => {
    const h = mountVapor(FitAiMarkdown)
    const el = root(h.container)
    expect(el.children).toHaveLength(0)
    h.unmount()
  })

  it('渲染标题/加粗/列表/行内代码与换行（breaks:true）', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '# 标题\n\n**加粗** 与 `code`\n\n- 甲\n- 乙\n\n第一行\n第二行' },
    })
    const el = root(h.container)
    expect(el.querySelector('h1')?.textContent).toBe('标题')
    expect(el.querySelector('strong')?.textContent).toBe('加粗')
    expect(el.querySelector('code')?.textContent).toBe('code')
    expect(el.querySelectorAll('ul > li')).toHaveLength(2)
    // breaks:true：软换行渲染为 <br>
    const paragraphs = el.querySelectorAll('p')
    expect(paragraphs[paragraphs.length - 1]?.querySelector('br')).not.toBeNull()
    h.unmount()
  })

  it('http/https 链接：target=_blank + rel=noopener noreferrer；mailto 仅 rel', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '[外链](https://example.com) [邮件](mailto:a@b.com) [电话](tel:12345)',
      },
    })
    const links = root(h.container).querySelectorAll('a')
    expect(links).toHaveLength(3)
    expect(links[0]?.getAttribute('href')).toBe('https://example.com')
    expect(links[0]?.getAttribute('target')).toBe('_blank')
    expect(links[0]?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(links[1]?.getAttribute('href')).toBe('mailto:a@b.com')
    expect(links[1]?.getAttribute('target')).toBeNull()
    expect(links[1]?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(links[2]?.getAttribute('rel')).toBe('noopener noreferrer')
    h.unmount()
  })

  it('安全：javascript:/data: 链接被中和为纯文本', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '[点我](javascript:alert(1)) [数据](data:text/html,<script>x</script>)',
      },
    })
    const el = root(h.container)
    expect(el.querySelector('a')).toBeNull()
    expect(el.textContent).toContain('点我')
    expect(el.textContent).toContain('javascript:alert(1)')
    h.unmount()
  })

  it('安全：原始 HTML（script/img onerror）被转义为文本', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n正文',
      },
    })
    const el = root(h.container)
    expect(el.querySelector('script')).toBeNull()
    expect(el.querySelector('img')).toBeNull()
    expect(el.textContent).toContain('<script>alert(1)</script>')
    expect(el.textContent).toContain('<img src=x onerror=alert(1)>')
    h.unmount()
  })

  it('图片：http(s) 渲染 img 且带 alt；data: 协议降级为 alt 纯文本', () => {
    const h = mountVapor(FitAiMarkdown, {
      props: {
        content: '![风景](https://example.com/a.png)\n\n![危险](data:image/svg+xml,<svg/>)',
      },
    })
    const el = root(h.container)
    const imgs = el.querySelectorAll('img')
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.getAttribute('src')).toBe('https://example.com/a.png')
    expect(imgs[0]?.getAttribute('alt')).toBe('风景')
    expect(el.textContent).toContain('危险')
    h.unmount()
  })

  it('代码块：加载前等宽纯文本降级，plaintext 不产生高亮 token', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```plaintext\nconst x = 1\n```' },
    })
    const el = root(h.container)
    const pre = el.querySelector('pre.fit-ai-markdown__pre')
    expect(pre).not.toBeNull()
    expect(pre?.textContent).toContain('const x = 1')
    // 等待一个宏任务，plaintext 不应触发高亮
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    h.unmount()
  })

  it('代码块：受支持语言异步高亮（js 别名），token 语义类出现且空行占位', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst answer = 42 // 注释\n\nconst tail = 1\n```' },
    })
    const el = root(h.container)
    // 降级帧：先以纯文本呈现
    expect(el.querySelector('pre')?.textContent).toContain('const answer = 42')
    await vi.waitFor(
      () => {
        expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull()
        expect(el.querySelector('.fit-ai-markdown__token--number')).not.toBeNull()
        expect(el.querySelector('.fit-ai-markdown__token--comment')).not.toBeNull()
      },
      { timeout: 15000 },
    )
    expect(el.querySelector('pre')?.textContent).toContain('const answer = 42 // 注释')
    // 高亮路径空行以换行符占位保持行高
    const lines = el.querySelectorAll('.fit-ai-markdown__line')
    expect(lines).toHaveLength(3)
    expect(lines[1]?.textContent).toBe('\n')
    h.unmount()
  }, 20000)

  it('纯文本代码块空行占位；缩进代码块无语言不触发高亮', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```plaintext\na\n\nb\n```' },
    })
    const el = root(h.container)
    const lines = el.querySelectorAll('.fit-ai-markdown__line')
    expect(lines).toHaveLength(3)
    expect(lines[1]?.textContent).toBe('\n')
    await h.setProps({ content: '    const x = 1' })
    const pre = el.querySelector('pre')
    expect(pre?.getAttribute('aria-label')).toBe('代码块')
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    h.unmount()
  })

  it('高亮缓存剪枝：代码块移除后回纯文本，重新加入可再高亮', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst a = 1\n```' },
    })
    const el = root(h.container)
    await vi.waitFor(
      () => expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull(),
      { timeout: 15000 },
    )
    await h.setProps({ content: '纯文本段落' })
    expect(el.querySelector('pre')).toBeNull()
    expect(el.textContent).toContain('纯文本段落')
    await h.setProps({ content: '```js\nconst a = 1\n```' })
    await vi.waitFor(
      () => expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull(),
      { timeout: 15000 },
    )
    h.unmount()
  }, 20000)

  it('代码块：未知语言恒纯文本，不加载高亮', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```not-a-language\nfoo bar\n```' },
    })
    const el = root(h.container)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(el.querySelector('.fit-ai-markdown__token--keyword')).toBeNull()
    expect(el.querySelector('pre')?.textContent).toContain('foo bar')
    h.unmount()
  })

  it('content 流式追加：既有块 DOM 节点保留，仅新增/变化块更新', async () => {
    const h = mountVapor(FitAiMarkdown, { props: { content: '# 首段\n\n正文一' } })
    const el = root(h.container)
    const heading = el.querySelector('h1')
    const firstPara = el.querySelector('p')
    await h.setProps({ content: '# 首段\n\n正文一\n\n正文二追加' })
    expect(el.querySelector('h1')).toBe(heading)
    expect(el.querySelector('p')).toBe(firstPara)
    expect(el.textContent).toContain('正文二追加')
    h.unmount()
  })

  it('竞态保护：快速连续变更仅最后一次内容生效', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```js\nconst a = 1\n```' },
    })
    await h.setProps({ content: '```js\nconst b = 2\n```' })
    await h.setProps({ content: '```js\nconst c = 3\n```' })
    const el = root(h.container)
    await vi.waitFor(
      () => {
        expect(el.querySelector('.fit-ai-markdown__token--keyword')).not.toBeNull()
      },
      { timeout: 15000 },
    )
    expect(el.querySelector('pre')?.textContent).toContain('const c = 3')
    expect(el.textContent).not.toContain('const a = 1')
    expect(el.textContent).not.toContain('const b = 2')
    h.unmount()
  }, 20000)

  it('卸载后异步高亮不泄漏（无未处理 rejection / setState）', async () => {
    const h = mountVapor(FitAiMarkdown, {
      props: { content: '```ts\nconst x: number = 1\n```' },
    })
    h.unmount()
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(document.querySelector('.fit-ai-markdown')).toBeNull()
  })
})
