import { computed, createComponent, type Block, type VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiAttachments from '../attachments.vue'
import type { FitAiAttachment } from '../types'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-attachments')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-ai-attachments__item')]
}

function mainButton(item: Element): HTMLButtonElement {
  const el = item.querySelector<HTMLButtonElement>('.fit-ai-attachments__main')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function el(tag: string, text: string): Block {
  const node = document.createElement(tag)
  node.textContent = text
  return node as unknown as Block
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

describe('FitAiAttachments', () => {
  it('默认渲染：role=group、ul/li、图片缩略图与文件名称/大小格式化', () => {
    const list: FitAiAttachment[] = [
      {
        id: 'img',
        name: '产品截图.png',
        type: 'image/png',
        size: 204800,
        url: '/media/shot.png',
        status: 'done',
      },
      {
        id: 'pdf',
        name: '需求文档.pdf',
        type: 'application/pdf',
        size: 2621440,
      },
      { id: 'md', name: '说明.md', type: 'text/markdown', size: 500 },
    ]
    const h = mountVapor(FitAiAttachments, { props: { items: list } })
    const container = root(h.container)
    expect(container.getAttribute('role')).toBe('group')
    expect(container.getAttribute('aria-label')).toBe('附件')
    expect(container.classList.contains('fit-ai-attachments--md')).toBe(true)
    expect(container.querySelector('ul.fit-ai-attachments__list')).not.toBeNull()
    const lis = items(h.container)
    expect(lis).toHaveLength(3)
    expect(lis[0]?.classList.contains('is-image')).toBe(true)
    expect(lis[0]?.classList.contains('is-done')).toBe(true)

    const img = lis[0]?.querySelector<HTMLImageElement>('img.fit-ai-attachments__thumb')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('src')).toBe('/media/shot.png')
    expect(img?.getAttribute('alt')).toBe('产品截图.png')
    expect(lis[1]?.querySelector('img')).toBeNull()
    expect(lis[1]?.querySelector('.fit-ai-attachments__icon')).not.toBeNull()

    expect(lis[0]?.querySelector('.fit-ai-attachments__name')?.textContent).toBe('产品截图.png')
    expect(lis[0]?.querySelector('.fit-ai-attachments__name')?.getAttribute('title')).toBe(
      '产品截图.png',
    )
    expect(lis[0]?.querySelector('.fit-ai-attachments__size')?.textContent).toBe('200 KB')
    expect(lis[1]?.querySelector('.fit-ai-attachments__size')?.textContent).toBe('2.5 MB')
    expect(lis[2]?.querySelector('.fit-ai-attachments__size')?.textContent).toBe('500 B')
    // done 状态正常：无状态文本、无 aria-busy、无 spinner
    expect(lis[0]?.getAttribute('aria-busy')).toBeNull()
    expect(lis[0]?.querySelector('.fit-ai-attachments__status')).toBeNull()
    expect(lis[0]?.querySelector('.fit-ai-attachments__spinner')).toBeNull()
    // 无 size 的附件不渲染大小
    const noSize = mountVapor(FitAiAttachments, {
      props: { items: [{ id: 'n', name: '无大小.txt', type: 'text/plain' }] },
    })
    expect(noSize.container.querySelector('.fit-ai-attachments__size')).toBeNull()
    noSize.unmount()
    h.unmount()
  })

  it('主按钮由内容提供可访问名称：缩略图 alt 命名时隐藏重复文件名，回退/文件项保留文件名', () => {
    const imageItem: FitAiAttachment = {
      id: 'meta',
      name: '产品截图.png',
      type: 'image/png',
      size: 2048,
      status: 'error',
      url: '/media/shot.png',
    }
    const image = mountVapor(FitAiAttachments, { props: { items: [imageItem] } })
    const imageMain = mainButton(items(image.container)[0]!)
    expect(imageMain.getAttribute('aria-label')).toBeNull()
    expect(imageMain.querySelector('.fit-ai-attachments__name')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(imageMain.querySelector('img')?.getAttribute('alt')).toBe('产品截图.png')
    expect(imageMain.textContent).toContain('2 KB')
    expect(imageMain.textContent).toContain('上传失败')
    image.unmount()

    const fileItem: FitAiAttachment = { id: 'f1', name: '报告.pdf', type: 'application/pdf' }
    const file = mountVapor(FitAiAttachments, { props: { items: [fileItem] } })
    const fileMain = mainButton(items(file.container)[0]!)
    expect(fileMain.getAttribute('aria-label')).toBeNull()
    expect(
      fileMain.querySelector('.fit-ai-attachments__name')?.getAttribute('aria-hidden'),
    ).toBeNull()
    expect(fileMain.textContent).toContain('报告.pdf')
    file.unmount()
  })

  it('select：点击项 emit select（载荷为附件项），disabled 时阻断且原生禁用', () => {
    const item: FitAiAttachment = { id: 'a1', name: '报告.pdf', type: 'application/pdf' }
    const h = mountVapor(FitAiAttachments, { props: { items: [item] } })
    const main = mainButton(items(h.container)[0]!)
    expect(main.type).toBe('button')
    expect(main.getAttribute('aria-label')).toBeNull()
    expect(main.textContent).toContain('报告.pdf')
    expect(main.disabled).toBe(false)
    main.click()
    expect(h.emitted().select).toEqual([[item]])
    h.unmount()

    const disabled = mountVapor(FitAiAttachments, {
      props: { items: [item], disabled: true },
    })
    expect(root(disabled.container).classList.contains('is-disabled')).toBe(true)
    const disabledMain = mainButton(items(disabled.container)[0]!)
    expect(disabledMain.disabled).toBe(true)
    disabledMain.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(disabled.emitted().select).toBeUndefined()
    disabled.unmount()
  })

  it('图片加载失败回退为文件图标，名称保留；URL 变化后重新尝试加载', async () => {
    const item: FitAiAttachment = {
      id: 'img',
      name: '封面.png',
      type: 'image/png',
      size: 1024,
      url: '/media/cover.png',
    }
    const h = mountVapor(FitAiAttachments, { props: { items: [item] } })
    const img = h.container.querySelector<HTMLImageElement>('img.fit-ai-attachments__thumb')
    expect(img).not.toBeNull()
    img!.dispatchEvent(new Event('error'))
    await h.rerender()
    expect(h.container.querySelector('img')).toBeNull()
    expect(h.container.querySelector('.fit-ai-attachments__icon')).not.toBeNull()
    expect(h.container.querySelector('.fit-ai-attachments__name')?.textContent).toBe('封面.png')
    // 同 URL 重复 error 不改变状态
    await h.setProps({ items: [{ ...item }] })
    expect(h.container.querySelector('img')).toBeNull()
    // URL 变化后重新渲染缩略图
    await h.setProps({ items: [{ ...item, url: '/media/cover-2.png' }] })
    const next = h.container.querySelector<HTMLImageElement>('img.fit-ai-attachments__thumb')
    expect(next).not.toBeNull()
    expect(next?.getAttribute('src')).toBe('/media/cover-2.png')
    h.unmount()
  })

  it('图片识别：type 优先；type 缺省/空串按扩展名回退；无安全 URL 不渲染 img', () => {
    const list: FitAiAttachment[] = [
      { id: 'a', name: 'a.png', type: 'image/png', url: 'https://example.com/a.png' },
      { id: 'b', name: 'b.png', type: 'text/plain', url: '/b.png' },
      { id: 'c', name: 'c.JPG', url: '/c.JPG?x=1' },
      { id: 'd', name: 'd.webp', type: '', url: '/d.webp#y' },
      { id: 'e', name: 'e.pdf', url: '/e.pdf' },
      { id: 'f', name: 'f.png', type: 'IMAGE/PNG', url: '  /f.png  ' },
      { id: 'g', name: 'g.png', type: 'image/png' },
    ]
    const h = mountVapor(FitAiAttachments, { props: { items: list } })
    const lis = items(h.container)
    const imgs = [...h.container.querySelectorAll<HTMLImageElement>('img')]
    expect(imgs.map((img) => img.getAttribute('src'))).toEqual([
      'https://example.com/a.png',
      '/c.JPG?x=1',
      '/d.webp#y',
      '/f.png',
    ])
    expect(lis[1]?.querySelector('img')).toBeNull()
    expect(lis[4]?.querySelector('img')).toBeNull()
    expect(lis[6]?.querySelector('img')).toBeNull()
    h.unmount()
  })

  it('危险 URL 不渲染为可加载资源，select 仍携带原始载荷', () => {
    const list: FitAiAttachment[] = [
      { id: 'j', name: 'js.png', type: 'image/png', url: 'javascript:alert(1)' },
      { id: 'd', name: 'data.png', type: 'image/png', url: 'data:image/png;base64,AAAA' },
      { id: 'p', name: 'proto.png', type: 'image/png', url: '//evil.example/x.png' },
      { id: 's', name: 'safe.png', type: 'image/png', url: 'https://example.com/safe.png' },
    ]
    const h = mountVapor(FitAiAttachments, { props: { items: list } })
    expect(h.container.querySelectorAll('a')).toHaveLength(0)
    const imgs = [...h.container.querySelectorAll<HTMLImageElement>('img')]
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.getAttribute('src')).toBe('https://example.com/safe.png')
    expect(h.container.innerHTML).not.toContain('javascript:')
    expect(h.container.innerHTML).not.toContain('data:image')
    expect(h.container.innerHTML).not.toContain('//evil.example')
    const lis = items(h.container)
    mainButton(lis[0]!).click()
    expect(h.emitted().select).toEqual([[list[0]]])
    h.unmount()
  })

  it('状态呈现：pending/uploading/done/error，uploading aria-busy + spinner，error 可访问错误文本', async () => {
    const list: FitAiAttachment[] = [
      { id: 'p', name: 'pending.pdf', status: 'pending' },
      { id: 'u', name: 'uploading.png', type: 'image/png', url: '/u.png', status: 'uploading' },
      { id: 'd', name: 'done.txt', status: 'done' },
      { id: 'n', name: 'default.txt' },
      { id: 'e', name: 'error.xlsx', status: 'error' },
    ]
    const h = mountVapor(FitAiAttachments, { props: { items: list } })
    const lis = items(h.container)
    expect(lis.map((li) => [...li.classList].sort())).toEqual([
      ['fit-ai-attachments__item', 'is-pending'],
      ['fit-ai-attachments__item', 'is-image', 'is-uploading'],
      ['fit-ai-attachments__item', 'is-done'],
      ['fit-ai-attachments__item', 'is-done'],
      ['fit-ai-attachments__item', 'is-error'],
    ])
    // pending
    expect(lis[0]?.getAttribute('aria-busy')).toBeNull()
    const pendingStatus = lis[0]?.querySelector('.fit-ai-attachments__status')
    expect(pendingStatus?.getAttribute('role')).toBe('status')
    expect(pendingStatus?.textContent).toBe('等待上传')
    expect(lis[0]?.querySelector('.fit-ai-attachments__spinner')).toBeNull()
    // uploading
    expect(lis[1]?.getAttribute('aria-busy')).toBe('true')
    expect(lis[1]?.querySelector('.fit-ai-attachments__spinner')).not.toBeNull()
    const uploadingStatus = lis[1]?.querySelector('.fit-ai-attachments__status')
    expect(uploadingStatus?.getAttribute('role')).toBe('status')
    expect(uploadingStatus?.textContent).toBe('上传中…')
    expect(uploadingStatus?.classList.contains('fit-ai-attachments__status--uploading')).toBe(true)
    // done / default
    for (const index of [2, 3]) {
      expect(lis[index]?.getAttribute('aria-busy')).toBeNull()
      expect(lis[index]?.querySelector('.fit-ai-attachments__status')).toBeNull()
      expect(lis[index]?.querySelector('.fit-ai-attachments__spinner')).toBeNull()
    }
    // error
    expect(lis[4]?.getAttribute('aria-busy')).toBeNull()
    const errorStatus = lis[4]?.querySelector('.fit-ai-attachments__status')
    expect(errorStatus?.getAttribute('role')).toBe('status')
    expect(errorStatus?.textContent).toBe('上传失败')
    expect(errorStatus?.classList.contains('fit-ai-attachments__status--error')).toBe(true)

    // 状态响应式更新：uploading → done 清理 busy/spinner/文本
    await h.setProps({
      items: [...list.slice(0, 1), { ...list[1]!, status: 'done' }, ...list.slice(2)],
    })
    const updated = items(h.container)
    expect(updated[1]?.getAttribute('aria-busy')).toBeNull()
    expect(updated[1]?.querySelector('.fit-ai-attachments__spinner')).toBeNull()
    expect(updated[1]?.querySelector('.fit-ai-attachments__status')).toBeNull()
    h.unmount()
  })

  it('removable：默认不显示移除按钮；显示时 aria-label 含文件名，点击 emit remove 且不触发 select', () => {
    const item: FitAiAttachment = { id: 'r1', name: '季度报告.pdf', type: 'application/pdf' }
    const plain = mountVapor(FitAiAttachments, { props: { items: [item] } })
    expect(plain.container.querySelector('.fit-ai-attachments__remove')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitAiAttachments, { props: { items: [item], removable: true } })
    const remove = h.container.querySelector<HTMLButtonElement>('.fit-ai-attachments__remove')
    expect(remove).not.toBeNull()
    expect(remove?.type).toBe('button')
    expect(remove?.getAttribute('aria-label')).toBe('移除 季度报告.pdf')
    remove!.click()
    expect(h.emitted().remove).toEqual([[item]])
    expect(h.emitted().select).toBeUndefined()
    h.unmount()

    const disabled = mountVapor(FitAiAttachments, {
      props: { items: [item], removable: true, disabled: true },
    })
    const removeDisabled = disabled.container.querySelector<HTMLButtonElement>(
      '.fit-ai-attachments__remove',
    )
    expect(removeDisabled?.disabled).toBe(true)
    removeDisabled!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(disabled.emitted().remove).toBeUndefined()
    expect(disabled.emitted().select).toBeUndefined()
    disabled.unmount()
  })

  it('空数组：无 empty 插槽隐藏根节点；提供 empty 插槽渲染内容并随 items 恢复列表', async () => {
    const hidden = mountVapor(FitAiAttachments, { props: { items: [] } })
    expect(hidden.container.querySelector('.fit-ai-attachments')).toBeNull()
    hidden.unmount()

    const h = mountVapor(FitAiAttachments, {
      props: { items: [] },
      slots: { empty: '暂无附件' },
    })
    expect(root(h.container)).not.toBeNull()
    expect(h.container.querySelector('ul')).toBeNull()
    expect(h.container.querySelector('.fit-ai-attachments__empty')?.textContent).toBe('暂无附件')
    await h.setProps({ items: [{ id: 'a', name: 'a.txt', type: 'text/plain' }] })
    expect(items(h.container)).toHaveLength(1)
    expect(h.container.querySelector('.fit-ai-attachments__empty')).toBeNull()
    h.unmount()
  })

  it('item 插槽：作用域 { item, index, status, disabled } 替换主体，列表与移除按钮保留', () => {
    const item: FitAiAttachment = {
      id: 'slot',
      name: '自定义.png',
      type: 'image/png',
      url: '/x.png',
      status: 'uploading',
    }
    const h = mountVapor(FitAiAttachments, {
      props: { items: [item], removable: true },
      slots: {
        item: (p?: unknown) => {
          const scope = p as {
            item: FitAiAttachment
            index: number
            status: string
            disabled: boolean
          }
          return el(
            'span',
            `${scope.item.name}|${scope.index}|${scope.status}|${String(scope.disabled)}`,
          )
        },
      },
    })
    const li = items(h.container)[0]!
    expect(li.classList.contains('is-uploading')).toBe(true)
    expect(li.getAttribute('aria-busy')).toBe('true')
    expect(li.textContent).toContain('自定义.png|0|uploading|false')
    expect(li.querySelector('.fit-ai-attachments__main')).toBeNull()
    expect(li.querySelector('img')).toBeNull()
    const remove = li.querySelector<HTMLButtonElement>('.fit-ai-attachments__remove')
    expect(remove).not.toBeNull()
    remove!.click()
    expect(h.emitted().remove).toEqual([[item]])
    h.unmount()

    const disabled = mountVapor(FitAiAttachments, {
      props: { items: [item], disabled: true },
      slots: {
        item: (p?: unknown) => {
          const scope = p as { disabled: boolean }
          return el('span', `disabled:${String(scope.disabled)}`)
        },
      },
    })
    expect(items(disabled.container)[0]?.textContent).toContain('disabled:true')
    disabled.unmount()
  })

  it('size：显式 sm/lg 修饰类，缺省 md 并继承 ConfigProvider', () => {
    const item: FitAiAttachment = { id: 's', name: 's.txt', type: 'text/plain' }
    const sm = mountVapor(FitAiAttachments, { props: { items: [item], size: 'sm' } })
    expect(root(sm.container).classList.contains('fit-ai-attachments--sm')).toBe(true)
    sm.unmount()
    const lg = mountVapor(FitAiAttachments, { props: { items: [item], size: 'lg' } })
    expect(root(lg.container).classList.contains('fit-ai-attachments--lg')).toBe(true)
    lg.unmount()
    const inherited = mountVapor(FitAiAttachments, {
      props: { items: [item] },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('sm') },
    })
    expect(root(inherited.container).classList.contains('fit-ai-attachments--sm')).toBe(true)
    inherited.unmount()
    const explicit = mountVapor(FitAiAttachments, {
      props: { items: [item], size: 'lg' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('sm') },
    })
    expect(root(explicit.container).classList.contains('fit-ai-attachments--lg')).toBe(true)
    explicit.unmount()
  })

  it('i18n：en-US 文案与运行时切换 zh-CN，label 覆盖优先', async () => {
    const list: FitAiAttachment[] = [
      { id: 'p', name: '等待.pdf', status: 'pending' },
      { id: 'u', name: '上传.png', type: 'image/png', url: '/u.png', status: 'uploading' },
      { id: 'e', name: 'report.pdf', type: 'application/pdf', status: 'error' },
      { id: 'd', name: 'done.txt', status: 'done' },
    ]
    const h = mountWithLocale(FitAiAttachments, { items: list, removable: true })
    expect(root(h.container).getAttribute('aria-label')).toBe('Attachments')
    const lis = items(h.container)
    expect(lis[0]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('Pending')
    expect(lis[1]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('Uploading…')
    expect(lis[2]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('Upload failed')
    expect(lis[3]?.querySelector('.fit-ai-attachments__status')).toBeNull()
    expect(lis[2]?.querySelector('.fit-ai-attachments__remove')?.getAttribute('aria-label')).toBe(
      'Remove report.pdf',
    )
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('附件')
    const zhLis = items(h.container)
    expect(zhLis[0]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('等待上传')
    expect(zhLis[1]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('上传中…')
    expect(zhLis[2]?.querySelector('.fit-ai-attachments__status')?.textContent).toBe('上传失败')
    expect(zhLis[2]?.querySelector('.fit-ai-attachments__remove')?.getAttribute('aria-label')).toBe(
      '移除 report.pdf',
    )
    h.unmount()

    const custom = mountWithLocale(FitAiAttachments, { items: list, label: 'Files' })
    expect(root(custom.container).getAttribute('aria-label')).toBe('Files')
    custom.unmount()
  })
})
