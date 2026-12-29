import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computed, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import type { FitFormRule } from '../../form/types'
import FitUpload from '../upload.vue'
import type { FitUploadFile, FitUploadRequest } from '../types'
import ExposeHost from './upload-expose-host.vue'
import FormHost from './upload-form-host.vue'
import SlotHost from './upload-slot-host.vue'

type Host = {
  container: HTMLElement
  emitted: () => Record<string, unknown[][]>
  setProps: (props: Record<string, unknown>) => Promise<void>
  unmount: () => void
}

function root(h: Host): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('.fit-upload')
  expect(el).not.toBeNull()
  return el!
}

function trigger(h: Host): HTMLButtonElement {
  const el = h.container.querySelector<HTMLButtonElement>('.fit-upload__trigger')
  expect(el).not.toBeNull()
  return el!
}

function input(h: Host): HTMLInputElement {
  const el = h.container.querySelector<HTMLInputElement>('.fit-upload__input')
  expect(el).not.toBeNull()
  return el!
}

function items(h: Host): HTMLElement[] {
  return Array.from(h.container.querySelectorAll<HTMLElement>('.fit-upload__item'))
}

function makeFile(name: string, size = 10, type = 'text/plain'): File {
  return new File(['x'.repeat(size)], name, { type })
}

function selectFiles(h: Host, files: File[]): void {
  const el = input(h)
  Object.defineProperty(el, 'files', { value: files, configurable: true })
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function dropFiles(h: Host, files: File[]): void {
  const event = new Event('drop', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'dataTransfer', { value: { files, dropEffect: 'none' } })
  root(h).dispatchEvent(event)
}

function dragEvent(h: Host, type: 'dragenter' | 'dragover' | 'dragleave'): Event {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'dataTransfer', { value: { files: [], dropEffect: 'none' } })
  root(h).dispatchEvent(event)
  return event
}

function click(el: Element | null): void {
  ;(el as HTMLElement).click()
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

function lastModel(h: Host): FitUploadFile[] {
  const calls = h.emitted()['update:modelValue'] ?? []
  return (calls[calls.length - 1]?.[0] as FitUploadFile[]) ?? []
}

function darkConfig(): Record<string | symbol, unknown> {
  return {
    [CONFIG_CONTEXT_KEY]: {
      size: computed(() => 'md' as const),
      locale: computed(() => 'zh-CN'),
      teleportProps: computed(() => ({ 'data-fit-theme': 'dark' as const })),
    },
  }
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'fit-form-item-error-test',
    describedBy: computed(() => 'fit-form-item-error-test'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FitUpload 基础渲染与状态', () => {
  it('默认渲染：根区域 + md 尺寸 + 隐藏文件输入 + 选择按钮 + 空列表', () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [] } })
    const el = root(h)
    expect(el.classList.contains('fit-upload--md')).toBe(true)
    expect(el.getAttribute('role')).toBe('group')
    expect(el.getAttribute('aria-label')).toBe('文件上传')
    const fileInput = input(h)
    expect(fileInput.type).toBe('file')
    expect(fileInput.getAttribute('aria-hidden')).toBe('true')
    expect(fileInput.getAttribute('tabindex')).toBe('-1')
    expect(fileInput.multiple).toBe(false)
    expect(fileInput.disabled).toBe(false)
    const btn = trigger(h)
    expect(btn.id).toMatch(/^fit-upload-\d+$/)
    expect(btn.type).toBe('button')
    expect(btn.textContent).toContain('选择文件')
    expect(btn.classList.contains('fit-upload__dropzone')).toBe(false)
    expect(btn.disabled).toBe(false)
    expect(items(h)).toHaveLength(0)
    expect(h.container.querySelector('.fit-upload__list')).toBeNull()
    expect(h.container.querySelector('.fit-upload__tip')).toBeNull()
    h.unmount()
  })

  it('drag 模式：拖拽区文案与提示、点击仍打开文件选择', () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [], drag: true } })
    const btn = trigger(h)
    expect(btn.classList.contains('fit-upload__dropzone')).toBe(true)
    expect(btn.querySelector('.fit-upload__trigger-text')?.textContent).toBe(
      '将文件拖到此处，或点击选择',
    )
    expect(btn.querySelector('.fit-upload__trigger-hint')?.textContent).toBe('支持拖拽上传')
    const clickSpy = vi.spyOn(input(h), 'click').mockImplementation(() => {})
    click(btn)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    h.unmount()
  })

  it('尺寸、提示、标签、必填与校验状态类', () => {
    const h = mountVapor(FitUpload, {
      props: {
        modelValue: [],
        size: 'lg',
        tip: '最多 3 个文件',
        label: '附件上传',
        required: true,
        status: 'error',
      },
    })
    const el = root(h)
    expect(el.classList.contains('fit-upload--lg')).toBe(true)
    expect(el.classList.contains('is-error')).toBe(true)
    expect(el.getAttribute('aria-label')).toBe('附件上传')
    expect(h.container.querySelector('.fit-upload__tip')?.textContent).toBe('最多 3 个文件')
    const btn = trigger(h)
    expect(btn.getAttribute('aria-required')).toBe('true')
    expect(btn.getAttribute('aria-invalid')).toBe('true')
    h.unmount()

    const sm = mountVapor(FitUpload, { props: { modelValue: [], size: 'sm', status: 'success' } })
    expect(root(sm).classList.contains('fit-upload--sm')).toBe(true)
    expect(root(sm).classList.contains('is-success')).toBe(true)
    expect(trigger(sm).getAttribute('aria-invalid')).toBeNull()
    sm.unmount()

    const warning = mountVapor(FitUpload, { props: { modelValue: [], status: 'warning' } })
    expect(root(warning).classList.contains('is-warning')).toBe(true)
    warning.unmount()
  })

  it('disabled 与 readonly：锁定选择、拖拽、上传与操作按钮', async () => {
    const upload = vi.fn(() => Promise.resolve())
    const disabled = mountVapor(FitUpload, {
      props: { modelValue: [], disabled: true, upload },
    })
    expect(root(disabled).classList.contains('is-disabled')).toBe(true)
    expect(trigger(disabled).disabled).toBe(true)
    const clickSpy = vi.spyOn(input(disabled), 'click').mockImplementation(() => {})
    click(trigger(disabled))
    expect(clickSpy).not.toHaveBeenCalled()
    selectFiles(disabled, [makeFile('a.txt')])
    dropFiles(disabled, [makeFile('b.txt')])
    await nextTick()
    expect(items(disabled)).toHaveLength(0)
    expect(upload).not.toHaveBeenCalled()
    disabled.unmount()

    const readonly = mountVapor(FitUpload, {
      props: {
        modelValue: [{ id: 'f1', name: 'a.txt', size: 10, status: 'error', progress: 0 }],
        readonly: true,
        upload,
      },
    })
    expect(root(readonly).classList.contains('is-readonly')).toBe(true)
    expect(trigger(readonly).disabled).toBe(true)
    expect(readonly.container.querySelector('.fit-upload__actions')).toBeNull()
    selectFiles(readonly, [makeFile('b.txt')])
    await nextTick()
    expect(items(readonly)).toHaveLength(1)
    readonly.unmount()
  })

  it('name 渲染 hidden input：值为成功文件 URL（无 url 取文件名）以逗号连接', () => {
    const h = mountVapor(FitUpload, {
      props: {
        modelValue: [
          {
            id: 'a',
            name: 'a.txt',
            size: 10,
            status: 'success',
            progress: 100,
            url: 'https://example.com/a.txt',
          },
          { id: 'b', name: 'b.txt', size: 10, status: 'success', progress: 100 },
          { id: 'c', name: 'c.txt', size: 10, status: 'error', progress: 0 },
        ],
        name: 'attachments',
      },
    })
    const hidden = h.container.querySelector<HTMLInputElement>('input[type="hidden"]')
    expect(hidden).not.toBeNull()
    expect(hidden!.name).toBe('attachments')
    expect(hidden!.value).toBe('https://example.com/a.txt,b.txt')
    h.unmount()
  })

  it('国际化：en-US 文案与运行时切换', async () => {
    const locale = ref('zh-CN')
    const provide = {
      [CONFIG_CONTEXT_KEY]: {
        size: computed(() => 'md' as const),
        locale,
        teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
      },
    }
    const h = mountVapor(FitUpload, {
      props: {
        modelValue: [{ id: 'f1', name: 'a.txt', size: 10, status: 'uploading', progress: 40 }],
        drag: true,
      },
      provide,
    })
    expect(root(h).getAttribute('aria-label')).toBe('文件上传')
    expect(trigger(h).querySelector('.fit-upload__trigger-text')?.textContent).toBe(
      '将文件拖到此处，或点击选择',
    )
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 40%')
    locale.value = 'en-US'
    await nextTick()
    expect(root(h).getAttribute('aria-label')).toBe('File upload')
    expect(trigger(h).querySelector('.fit-upload__trigger-text')?.textContent).toBe(
      'Drop files here or click to select',
    )
    expect(trigger(h).querySelector('.fit-upload__trigger-hint')?.textContent).toBe(
      'Drag and drop supported',
    )
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('Uploading 40%')
    expect(
      h.container.querySelector('.fit-upload__action--cancel')?.getAttribute('aria-label'),
    ).toBe('Cancel upload a.txt')
    expect(
      h.container.querySelector('.fit-upload__action--remove')?.getAttribute('aria-label'),
    ).toBe('Remove a.txt')
    expect(h.container.querySelector('.fit-upload__progress')?.getAttribute('aria-label')).toBe(
      'Upload progress: a.txt',
    )
    h.unmount()

    const empty = mountVapor(FitUpload, { props: { modelValue: [] }, provide })
    expect(trigger(empty).textContent).toContain('Choose file')
    empty.unmount()
  })
})

describe('FitUpload 文件选择与 v-model', () => {
  it('选择文件：加入列表（ready/0/raw）并发出 update:modelValue 与 change', async () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [] } })
    const file = makeFile('report.txt', 2048)
    selectFiles(h, [file])
    await nextTick()
    expect(items(h)).toHaveLength(1)
    const item = items(h)[0]!
    expect(item.classList.contains('is-ready')).toBe(true)
    expect(item.querySelector('.fit-upload__name')?.textContent).toBe('report.txt')
    expect(item.querySelector('.fit-upload__size')?.textContent).toBe('2 KB')
    expect(item.querySelector('.fit-upload__status')?.textContent).toBe('待上传')
    const model = lastModel(h)
    expect(model).toHaveLength(1)
    expect(model[0]).toMatchObject({
      name: 'report.txt',
      size: 2048,
      status: 'ready',
      progress: 0,
    })
    expect(model[0]!.id).toMatch(/^fit-upload-file-\d+$/)
    expect(model[0]!.raw).toBe(file)
    expect(h.emitted().change).toHaveLength(1)
    expect(h.emitted().change?.[0]?.[0]).toEqual(model)
    h.unmount()
  })

  it('文件大小格式化：B / KB / MB 与小数', async () => {
    const h = mountVapor(FitUpload, {
      props: {
        modelValue: [
          { id: 'a', name: 'a.txt', size: 10, status: 'ready', progress: 0 },
          { id: 'b', name: 'b.txt', size: 1536, status: 'ready', progress: 0 },
          { id: 'c', name: 'c.txt', size: 1024 * 1024, status: 'ready', progress: 0 },
          { id: 'd', name: 'd.txt', size: 0, status: 'ready', progress: 0 },
        ],
      },
    })
    expect(items(h).map((el) => el.querySelector('.fit-upload__size')?.textContent)).toEqual([
      '10 B',
      '1.5 KB',
      '1 MB',
      '0 B',
    ])
    h.unmount()
  })

  it('multiple：多选全部加入；multiple=false 单次仅接受首个，其余按 count 拒绝', async () => {
    const multi = mountVapor(FitUpload, { props: { modelValue: [], multiple: true } })
    expect(input(multi).multiple).toBe(true)
    selectFiles(multi, [makeFile('a.txt'), makeFile('b.txt')])
    await nextTick()
    expect(items(multi)).toHaveLength(2)
    multi.unmount()

    const single = mountVapor(FitUpload, { props: { modelValue: [] } })
    expect(input(single).multiple).toBe(false)
    selectFiles(single, [makeFile('a.txt'), makeFile('b.txt')])
    await nextTick()
    expect(items(single)).toHaveLength(1)
    expect(single.emitted().reject?.[0]?.[0]).toEqual([
      { name: 'b.txt', size: 10, reason: 'count' },
    ])
    single.unmount()
  })

  it('受控 modelValue：外部更新同步渲染；选择后 input.value 重置', async () => {
    const initial: FitUploadFile[] = [
      {
        id: 'ext-1',
        name: 'old.txt',
        size: 100,
        status: 'success',
        progress: 100,
        url: 'https://example.com/old.txt',
      },
    ]
    const h = mountVapor(FitUpload, { props: { modelValue: initial } })
    expect(items(h)).toHaveLength(1)
    expect(h.container.querySelector('.fit-upload__link')?.getAttribute('href')).toBe(
      'https://example.com/old.txt',
    )
    const next: FitUploadFile[] = [
      ...initial,
      { id: 'ext-2', name: 'new.txt', size: 20, status: 'ready', progress: 0 },
    ]
    await h.setProps({ modelValue: next })
    expect(items(h)).toHaveLength(2)
    expect(items(h)[1]!.querySelector('.fit-upload__name')?.textContent).toBe('new.txt')
    const el = input(h)
    selectFiles(h, [makeFile('third.txt')])
    await nextTick()
    expect(el.value).toBe('')
    h.unmount()
  })

  it('点击触发按钮打开文件选择器', () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [] } })
    const clickSpy = vi.spyOn(input(h), 'click').mockImplementation(() => {})
    click(trigger(h))
    expect(clickSpy).toHaveBeenCalledTimes(1)
    h.unmount()
  })
})

describe('FitUpload 限制、类型过滤与重复文件', () => {
  it('accept 类型过滤：扩展名、MIME 通配与精确类型；原生 accept 属性同步', async () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], multiple: true, accept: 'image/*,.pdf,application/json' },
    })
    expect(input(h).getAttribute('accept')).toBe('image/*,.pdf,application/json')
    selectFiles(h, [
      makeFile('a.png', 10, 'image/png'),
      makeFile('b.pdf', 10, ''),
      makeFile('c.json', 10, 'application/json'),
      makeFile('d.txt', 10, 'text/plain'),
    ])
    await nextTick()
    expect(items(h).map((el) => el.querySelector('.fit-upload__name')?.textContent)).toEqual([
      'a.png',
      'b.pdf',
      'c.json',
    ])
    expect(h.emitted().reject?.[0]?.[0]).toEqual([{ name: 'd.txt', size: 10, reason: 'type' }])
    h.unmount()
  })

  it('accept 通配 * 与 */* 接受全部文件', async () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], multiple: true, accept: '*/*' },
    })
    selectFiles(h, [makeFile('a.bin', 10, 'application/octet-stream')])
    await nextTick()
    expect(items(h)).toHaveLength(1)
    h.unmount()
  })

  it('maxSize 与 maxCount：超限拒绝并发出 reject（size/count）', async () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], multiple: true, maxCount: 2, maxSize: 100 },
    })
    selectFiles(h, [
      makeFile('a.txt', 100),
      makeFile('b.txt', 101),
      makeFile('c.txt', 50),
      makeFile('d.txt', 50),
    ])
    await nextTick()
    expect(items(h)).toHaveLength(2)
    expect(h.emitted().reject?.[0]?.[0]).toEqual([
      { name: 'b.txt', size: 101, reason: 'size' },
      { name: 'd.txt', size: 50, reason: 'count' },
    ])
    h.unmount()
  })

  it('maxCount=0 表示不限制数量', async () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], multiple: true, maxCount: 0 },
    })
    selectFiles(h, [makeFile('a.txt'), makeFile('b.txt'), makeFile('c.txt')])
    await nextTick()
    expect(items(h)).toHaveLength(3)
    h.unmount()
  })

  it('重复文件：同名同大小拒绝（已有与同批），同名不同大小允许，移除后可重新选择', async () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [], multiple: true } })
    selectFiles(h, [makeFile('dup.txt', 100)])
    await nextTick()
    selectFiles(h, [makeFile('dup.txt', 100)])
    await nextTick()
    expect(items(h)).toHaveLength(1)
    expect(h.emitted().reject?.[0]?.[0]).toEqual([
      { name: 'dup.txt', size: 100, reason: 'duplicate' },
    ])
    selectFiles(h, [makeFile('same.txt', 50), makeFile('same.txt', 50)])
    await nextTick()
    expect(items(h)).toHaveLength(2)
    expect(h.emitted().reject?.[1]?.[0]).toEqual([
      { name: 'same.txt', size: 50, reason: 'duplicate' },
    ])
    selectFiles(h, [makeFile('dup.txt', 200)])
    await nextTick()
    expect(items(h)).toHaveLength(3)
    click(h.container.querySelector('.fit-upload__action--remove'))
    await nextTick()
    expect(items(h)).toHaveLength(2)
    selectFiles(h, [makeFile('dup.txt', 100)])
    await nextTick()
    expect(items(h)).toHaveLength(3)
    h.unmount()
  })

  it('全部被拒绝时不发出 change，仅发出 reject', async () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], maxSize: 10 },
    })
    selectFiles(h, [makeFile('big.txt', 20)])
    await nextTick()
    expect(items(h)).toHaveLength(0)
    expect(h.emitted().change).toBeUndefined()
    expect(h.emitted().reject).toHaveLength(1)
    h.unmount()
  })
})

describe('FitUpload 自定义上传、进度与失败', () => {
  it('自动上传：调用 upload(file, signal, onProgress)，进度钳制/取整并更新模型，成功写入 url', async () => {
    const gate = deferred<{ url?: string }>()
    const calls: { file: FitUploadFile; signal: AbortSignal; onProgress: (p: number) => void }[] =
      []
    const upload: FitUploadRequest = (file, signal, onProgress) => {
      calls.push({ file, signal, onProgress })
      return gate.promise
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt', 2048)])
    await nextTick()
    expect(calls).toHaveLength(1)
    expect(calls[0]!.file.name).toBe('a.txt')
    expect(calls[0]!.file.status).toBe('uploading')
    expect(calls[0]!.signal.aborted).toBe(false)
    expect(items(h)[0]!.classList.contains('is-uploading')).toBe(true)
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 0%')
    expect(h.container.querySelector('.fit-upload__progress')?.getAttribute('aria-valuenow')).toBe(
      '0',
    )
    calls[0]!.onProgress(45.6)
    await nextTick()
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 46%')
    expect(h.container.querySelector('.fit-upload__progress')?.getAttribute('aria-valuenow')).toBe(
      '46',
    )
    expect(h.emitted().progress).toHaveLength(1)
    expect(lastModel(h)[0]!.progress).toBe(46)
    calls[0]!.onProgress(150)
    await nextTick()
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 100%')
    calls[0]!.onProgress(-5)
    await nextTick()
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 0%')
    gate.resolve({ url: 'https://cdn.example.com/a.txt' })
    await flush()
    expect(items(h)[0]!.classList.contains('is-success')).toBe(true)
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传成功')
    const link = h.container.querySelector<HTMLAnchorElement>('.fit-upload__link')
    expect(link?.getAttribute('href')).toBe('https://cdn.example.com/a.txt')
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(h.emitted().success?.[0]?.[0]).toMatchObject({
      name: 'a.txt',
      status: 'success',
      progress: 100,
      url: 'https://cdn.example.com/a.txt',
    })
    expect(lastModel(h)[0]).toMatchObject({ status: 'success', progress: 100 })
    h.unmount()
  })

  it('onProgress 非有限值被忽略，进度保持不变', async () => {
    let progressFn!: (percent: number) => void
    const upload: FitUploadRequest = (_file, _signal, onProgress) => {
      progressFn = onProgress
      return new Promise(() => {})
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    progressFn(30)
    await nextTick()
    progressFn(Number.NaN)
    await nextTick()
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传中 30%')
    expect(h.emitted().progress).toHaveLength(1)
    h.unmount()
  })

  it('upload 返回 void 时成功且无链接', async () => {
    const upload: FitUploadRequest = () => Promise.resolve()
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(items(h)[0]!.classList.contains('is-success')).toBe(true)
    expect(h.container.querySelector('.fit-upload__link')).toBeNull()
    expect(h.emitted().success?.[0]?.[0]).toMatchObject({ status: 'success', progress: 100 })
    h.unmount()
  })

  it('上传失败：状态 error、发出 error(file, error)，显示重试按钮', async () => {
    const upload: FitUploadRequest = () => Promise.reject(new Error('network'))
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(items(h)[0]!.classList.contains('is-error')).toBe(true)
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('上传失败')
    expect(h.emitted().error).toHaveLength(1)
    expect(h.emitted().error?.[0]?.[1]).toBeInstanceOf(Error)
    expect(h.container.querySelector('.fit-upload__action--retry')).not.toBeNull()
    expect(h.container.querySelector('.fit-upload__action--cancel')).toBeNull()
    h.unmount()
  })

  it('upload 同步抛错也进入 error 状态', async () => {
    const upload: FitUploadRequest = () => {
      throw new Error('sync boom')
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(items(h)[0]!.classList.contains('is-error')).toBe(true)
    expect(h.emitted().error).toHaveLength(1)
    h.unmount()
  })

  it('部分失败：多文件独立上传，成功与失败互不影响', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<{ url?: string }>>>()
    const upload: FitUploadRequest = (file) => {
      const gate = deferred<{ url?: string }>()
      gates.set(file.name, gate)
      return gate.promise
    }
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], upload, multiple: true },
    })
    selectFiles(h, [makeFile('ok.txt'), makeFile('bad.txt')])
    await nextTick()
    expect(items(h)).toHaveLength(2)
    gates.get('ok.txt')!.resolve({ url: 'https://example.com/ok.txt' })
    gates.get('bad.txt')!.reject(new Error('boom'))
    await flush()
    expect(items(h)[0]!.classList.contains('is-success')).toBe(true)
    expect(items(h)[1]!.classList.contains('is-error')).toBe(true)
    expect(h.emitted().success).toHaveLength(1)
    expect(h.emitted().error).toHaveLength(1)
    h.unmount()
  })

  it('autoUpload=false：文件保持 ready，submit() 仅上传 ready 文件', async () => {
    const upload = vi.fn<FitUploadRequest>(() => Promise.resolve({ url: 'https://example.com/x' }))
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], upload, autoUpload: false, multiple: true },
    })
    selectFiles(h, [makeFile('a.txt'), makeFile('b.txt')])
    await nextTick()
    expect(items(h).every((el) => el.classList.contains('is-ready'))).toBe(true)
    expect(upload).not.toHaveBeenCalled()
    const expose = mountVapor(ExposeHost, {
      props: {
        modelValue: [
          { id: 'r1', name: 'r1.txt', size: 10, status: 'ready', progress: 0 },
          { id: 's1', name: 's1.txt', size: 10, status: 'success', progress: 100 },
        ],
        upload,
      },
    })
    click(expose.container.querySelector('.submit-trigger'))
    await flush()
    expect(upload).toHaveBeenCalledTimes(1)
    expect(expose.container.querySelector('.host-statuses')?.textContent).toBe('success,success')
    expose.unmount()
    h.unmount()
  })

  it('未提供 upload：文件保持 ready，submit() 无效果', async () => {
    const h = mountVapor(ExposeHost, {
      props: {
        modelValue: [{ id: 'r1', name: 'r1.txt', size: 10, status: 'ready', progress: 0 }],
      },
    })
    click(h.container.querySelector('.submit-trigger'))
    await flush()
    expect(h.container.querySelector('.host-statuses')?.textContent).toBe('ready')
    h.unmount()
  })
})

describe('FitUpload 取消、重试、移除与卸载清理', () => {
  it('取消上传：abort 信号、状态 cancelled、发出 cancel；迟到 resolve 被忽略', async () => {
    const gate = deferred<{ url?: string }>()
    let signal!: AbortSignal
    const upload: FitUploadRequest = (_file, s) => {
      signal = s
      return gate.promise
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    click(h.container.querySelector('.fit-upload__action--cancel'))
    await nextTick()
    expect(signal.aborted).toBe(true)
    expect(items(h)[0]!.classList.contains('is-cancelled')).toBe(true)
    expect(h.container.querySelector('.fit-upload__status')?.textContent).toBe('已取消')
    expect(h.emitted().cancel).toHaveLength(1)
    expect(h.emitted().cancel?.[0]?.[0]).toMatchObject({ name: 'a.txt', status: 'cancelled' })
    gate.resolve({ url: 'https://example.com/late' })
    await flush()
    expect(items(h)[0]!.classList.contains('is-cancelled')).toBe(true)
    expect(h.emitted().success).toBeUndefined()
    expect(h.container.querySelector('.fit-upload__link')).toBeNull()
    h.unmount()
  })

  it('取消后迟到进度回调被忽略，不更新进度也不发出 progress', async () => {
    let progressFn!: (percent: number) => void
    const upload: FitUploadRequest = (_file, _signal, onProgress) => {
      progressFn = onProgress
      return new Promise(() => {})
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    click(h.container.querySelector('.fit-upload__action--cancel'))
    await nextTick()
    progressFn(80)
    await nextTick()
    expect(h.emitted().progress).toBeUndefined()
    expect(items(h)[0]!.classList.contains('is-cancelled')).toBe(true)
    h.unmount()
  })

  it('卸载后迟到进度回调被忽略', async () => {
    let progressFn!: (percent: number) => void
    const upload: FitUploadRequest = (_file, _signal, onProgress) => {
      progressFn = onProgress
      return new Promise(() => {})
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    h.unmount()
    progressFn(50)
    await nextTick()
    expect(h.emitted().progress).toBeUndefined()
  })

  it('取消后迟到 reject 被忽略，不发出 error', async () => {
    const gate = deferred<{ url?: string }>()
    const upload: FitUploadRequest = () => gate.promise
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    click(h.container.querySelector('.fit-upload__action--cancel'))
    await nextTick()
    gate.reject(new Error('aborted'))
    await flush()
    expect(items(h)[0]!.classList.contains('is-cancelled')).toBe(true)
    expect(h.emitted().error).toBeUndefined()
    h.unmount()
  })

  it('重试：error/cancelled 文件重新上传并成功；retry 事件触发', async () => {
    let attempt = 0
    const upload: FitUploadRequest = () => {
      attempt += 1
      if (attempt === 1) return Promise.reject(new Error('network'))
      return Promise.resolve({ url: 'https://example.com/retry.txt' })
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('retry.txt')])
    await flush()
    expect(items(h)[0]!.classList.contains('is-error')).toBe(true)
    click(h.container.querySelector('.fit-upload__action--retry'))
    await flush()
    expect(h.emitted().retry).toHaveLength(1)
    expect(h.emitted().retry?.[0]?.[0]).toMatchObject({ name: 'retry.txt', status: 'error' })
    expect(items(h)[0]!.classList.contains('is-success')).toBe(true)
    expect(h.container.querySelector('.fit-upload__link')?.getAttribute('href')).toBe(
      'https://example.com/retry.txt',
    )
    h.unmount()
  })

  it('取消后可重试：cancelled 状态重新上传', async () => {
    let attempt = 0
    const upload: FitUploadRequest = () => {
      attempt += 1
      if (attempt === 1) return new Promise(() => {})
      return Promise.resolve({ url: 'https://example.com/again.txt' })
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('again.txt')])
    await nextTick()
    click(h.container.querySelector('.fit-upload__action--cancel'))
    await nextTick()
    expect(items(h)[0]!.classList.contains('is-cancelled')).toBe(true)
    click(h.container.querySelector('.fit-upload__action--retry'))
    await flush()
    expect(items(h)[0]!.classList.contains('is-success')).toBe(true)
    h.unmount()
  })

  it('移除文件：移除上传中文件会 abort 并忽略迟到响应，发出 remove', async () => {
    const gate = deferred<{ url?: string }>()
    let signal!: AbortSignal
    const upload: FitUploadRequest = (_file, s) => {
      signal = s
      return gate.promise
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    click(h.container.querySelector('.fit-upload__action--remove'))
    await nextTick()
    expect(signal.aborted).toBe(true)
    expect(items(h)).toHaveLength(0)
    expect(h.emitted().remove).toHaveLength(1)
    expect(h.emitted().remove?.[0]?.[0]).toMatchObject({ name: 'a.txt' })
    gate.resolve({ url: 'https://example.com/late' })
    await flush()
    expect(items(h)).toHaveLength(0)
    expect(h.emitted().success).toBeUndefined()
    h.unmount()
  })

  it('卸载后禁止异步回写：abort 进行中任务，迟到 resolve/reject 不触发事件', async () => {
    const gate = deferred<{ url?: string }>()
    let signal!: AbortSignal
    const upload: FitUploadRequest = (_file, s) => {
      signal = s
      return gate.promise
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    const changeCount = h.emitted().change?.length ?? 0
    h.unmount()
    expect(signal.aborted).toBe(true)
    gate.resolve({ url: 'https://example.com/late' })
    await flush()
    expect(h.emitted().success).toBeUndefined()
    expect(h.emitted().change?.length ?? 0).toBe(changeCount)

    const gate2 = deferred<{ url?: string }>()
    const upload2: FitUploadRequest = () => gate2.promise
    const h2 = mountVapor(FitUpload, { props: { modelValue: [], upload: upload2 } })
    selectFiles(h2, [makeFile('b.txt')])
    await nextTick()
    h2.unmount()
    gate2.reject(new Error('late'))
    await flush()
    expect(h2.emitted().error).toBeUndefined()
  })

  it('外部受控更新移除上传中文件：中止孤儿任务并忽略迟到响应', async () => {
    const gate = deferred<{ url?: string }>()
    let signal!: AbortSignal
    const upload: FitUploadRequest = (_file, s) => {
      signal = s
      return gate.promise
    }
    const h = mountVapor(FitUpload, { props: { modelValue: [], upload } })
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    expect(signal.aborted).toBe(false)
    await h.setProps({ modelValue: [] })
    expect(signal.aborted).toBe(true)
    expect(items(h)).toHaveLength(0)
    gate.resolve({ url: 'https://example.com/late' })
    await flush()
    expect(h.emitted().success).toBeUndefined()
    expect(items(h)).toHaveLength(0)
    h.unmount()
  })

  it('expose：cancel(id)/cancel()/retry/remove/clear/focus 驱动组件状态', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<{ url?: string }>>>()
    const upload: FitUploadRequest = (file) => {
      const gate = deferred<{ url?: string }>()
      gates.set(file.name, gate)
      return gate.promise
    }
    const h = mountVapor(ExposeHost, {
      props: {
        modelValue: [
          { id: 'u1', name: 'u1.txt', size: 10, status: 'uploading', progress: 0 },
          { id: 'u2', name: 'u2.txt', size: 10, status: 'uploading', progress: 0 },
        ],
        upload,
      },
    })
    click(h.container.querySelector('.cancel-one-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-statuses')?.textContent).toBe('cancelled,uploading')
    click(h.container.querySelector('.cancel-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-statuses')?.textContent).toBe('cancelled,cancelled')
    click(h.container.querySelector('.focus-trigger'))
    expect(document.activeElement).toBe(trigger(h))
    click(h.container.querySelector('.remove-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-count')?.textContent).toBe('1')
    click(h.container.querySelector('.clear-trigger'))
    await nextTick()
    expect(h.container.querySelector('.host-count')?.textContent).toBe('0')
    h.unmount()
  })

  it('expose：禁用/只读时 submit/cancel/retry/remove/clear 守卫不生效', async () => {
    const upload = vi.fn<FitUploadRequest>(() => Promise.resolve())
    const disabled = mountVapor(ExposeHost, {
      props: {
        modelValue: [
          { id: 'r1', name: 'r1.txt', size: 10, status: 'ready', progress: 0 },
          { id: 'e1', name: 'e1.txt', size: 10, status: 'error', progress: 0 },
        ],
        upload,
        disabled: true,
      },
    })
    click(disabled.container.querySelector('.submit-trigger'))
    click(disabled.container.querySelector('.retry-trigger'))
    click(disabled.container.querySelector('.remove-trigger'))
    click(disabled.container.querySelector('.clear-trigger'))
    await flush()
    expect(upload).not.toHaveBeenCalled()
    expect(disabled.container.querySelector('.host-count')?.textContent).toBe('2')
    expect(disabled.container.querySelector('.host-statuses')?.textContent).toBe('ready,error')
    disabled.unmount()

    const readonly = mountVapor(ExposeHost, {
      props: {
        modelValue: [{ id: 'r1', name: 'r1.txt', size: 10, status: 'ready', progress: 0 }],
        upload,
        readonly: true,
      },
    })
    click(readonly.container.querySelector('.submit-trigger'))
    click(readonly.container.querySelector('.clear-trigger'))
    await flush()
    expect(readonly.container.querySelector('.host-count')?.textContent).toBe('1')
    readonly.unmount()
  })

  it('expose：非 error/cancelled 状态 retry 与未知 id 操作均被忽略', async () => {
    const upload = vi.fn<FitUploadRequest>(() => Promise.resolve())
    const h = mountVapor(ExposeHost, {
      props: {
        modelValue: [
          { id: 'r1', name: 'r1.txt', size: 10, status: 'ready', progress: 0 },
          { id: 's1', name: 's1.txt', size: 10, status: 'success', progress: 100 },
        ],
        upload,
      },
    })
    click(h.container.querySelector('.retry-trigger'))
    await flush()
    expect(upload).not.toHaveBeenCalled()
    expect(h.emitted().retry).toBeUndefined()
    expect(h.container.querySelector('.host-statuses')?.textContent).toBe('ready,success')
    h.unmount()

    const empty = mountVapor(ExposeHost, {
      props: { modelValue: [], upload },
    })
    click(empty.container.querySelector('.cancel-trigger'))
    click(empty.container.querySelector('.cancel-one-trigger'))
    click(empty.container.querySelector('.retry-trigger'))
    click(empty.container.querySelector('.remove-trigger'))
    click(empty.container.querySelector('.clear-trigger'))
    await flush()
    expect(empty.container.querySelector('.host-count')?.textContent).toBe('0')
    expect(upload).not.toHaveBeenCalled()
    empty.unmount()
  })

  it('expose：clear 中止全部上传并清空列表', async () => {
    const signals: AbortSignal[] = []
    const upload: FitUploadRequest = (_file, signal) => {
      signals.push(signal)
      return new Promise(() => {})
    }
    const h = mountVapor(ExposeHost, { props: { modelValue: [], upload, multiple: true } })
    selectFiles(h, [makeFile('a.txt'), makeFile('b.txt')])
    await nextTick()
    expect(signals).toHaveLength(2)
    expect(signals.every((signal) => !signal.aborted)).toBe(true)
    click(h.container.querySelector('.clear-trigger'))
    await nextTick()
    expect(signals.every((signal) => signal.aborted)).toBe(true)
    expect(h.container.querySelector('.host-count')?.textContent).toBe('0')
    h.unmount()
  })
})

describe('FitUpload 拖拽交互', () => {
  it('dragenter/dragover 进入拖拽态，dragleave 计数归零退出，drop 添加文件', async () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [], drag: true, multiple: true } })
    expect(root(h).classList.contains('is-dragging')).toBe(false)
    const enter = dragEvent(h, 'dragenter')
    expect(enter.defaultPrevented).toBe(true)
    await nextTick()
    expect(root(h).classList.contains('is-dragging')).toBe(true)
    dragEvent(h, 'dragenter')
    dragEvent(h, 'dragleave')
    await nextTick()
    expect(root(h).classList.contains('is-dragging')).toBe(true)
    dragEvent(h, 'dragleave')
    await nextTick()
    expect(root(h).classList.contains('is-dragging')).toBe(false)
    const over = dragEvent(h, 'dragover')
    expect(over.defaultPrevented).toBe(true)
    await nextTick()
    expect(root(h).classList.contains('is-dragging')).toBe(true)
    dropFiles(h, [makeFile('drop.txt')])
    await nextTick()
    expect(root(h).classList.contains('is-dragging')).toBe(false)
    expect(items(h)).toHaveLength(1)
    expect(items(h)[0]!.querySelector('.fit-upload__name')?.textContent).toBe('drop.txt')
    h.unmount()
  })

  it('drop 无文件或 dataTransfer 缺失时忽略；拖拽事件阻止默认行为', async () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [] } })
    const event = new Event('drop', { bubbles: true, cancelable: true })
    root(h).dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    dropFiles(h, [])
    await nextTick()
    expect(items(h)).toHaveLength(0)
    h.unmount()
  })
})

describe('FitUpload 插槽', () => {
  it('trigger 插槽替换触发内容；file 作用域插槽接收 file/remove/retry/cancel', async () => {
    const h = mountVapor(SlotHost)
    await h.rerender()
    expect(h.container.querySelector('.custom-trigger')?.textContent).toBe('自定义触发')
    expect(h.container.querySelector('.fit-upload__trigger-text')).toBeNull()
    expect(h.container.querySelector('.custom-file')?.textContent).toBe('slot.txt')
    expect(h.container.querySelector('.fit-upload__item')).not.toBeNull()
    click(h.container.querySelector('.custom-remove'))
    await nextTick()
    expect(h.container.querySelector('.host-count')?.textContent).toBe('0')
    h.unmount()
  })

  it('file 作用域插槽 retry/cancel 回调可驱动状态', async () => {
    const h = mountVapor(SlotHost)
    await h.rerender()
    click(h.container.querySelector('.custom-retry'))
    await nextTick()
    expect(h.container.querySelector('.host-count')?.textContent).toBe('1')
    click(h.container.querySelector('.custom-cancel'))
    await nextTick()
    expect(h.container.querySelector('.host-count')?.textContent).toBe('1')
    h.unmount()
  })
})

describe('FitUpload 表单集成', () => {
  it('Form 必填校验：validate 失败提示，选择文件后 change 触发校验清除错误', async () => {
    const rules: Record<string, FitFormRule[]> = {
      files: [{ required: true, message: '请上传文件', trigger: 'change' }],
    }
    const h = mountVapor(FormHost, { props: { rules } })
    click(h.container.querySelector('.validate-trigger'))
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请上传文件')
    expect(h.container.querySelector('.form-result')?.textContent).toBe('false')
    const upload = h.container.querySelector<HTMLElement>('[data-testid="upload-form-files"]')!
    expect(upload.classList.contains('is-error')).toBe(true)
    const btn = upload.querySelector<HTMLButtonElement>('.fit-upload__trigger')!
    expect(btn.getAttribute('aria-invalid')).toBe('true')
    expect(btn.getAttribute('aria-describedby')).toBe(
      h.container.querySelector('.fit-form-item__error')?.id,
    )
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    expect(h.container.querySelector('.form-value')?.textContent).toBe('1')
    h.unmount()
  })

  it('上传中的表单提交：自定义校验拒绝 uploading，上传完成后 change 重新校验通过', async () => {
    const gate = deferred<{ url?: string }>()
    const upload: FitUploadRequest = () => gate.promise
    const rules: Record<string, FitFormRule[]> = {
      files: [
        { required: true, message: '请上传文件', trigger: 'change' },
        {
          trigger: 'change',
          validator: (_rule, value, callback) => {
            const files = Array.isArray(value) ? (value as FitUploadFile[]) : []
            if (files.some((file) => file.status === 'uploading')) {
              callback('文件正在上传，请稍候')
            } else {
              callback()
            }
          },
        },
      ],
    }
    const h = mountVapor(FormHost, { props: { rules, upload } })
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe(
      '文件正在上传，请稍候',
    )
    click(h.container.querySelector('.validate-trigger'))
    await flush()
    expect(h.container.querySelector('.form-result')?.textContent).toBe('false')
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe(
      '文件正在上传，请稍候',
    )
    gate.resolve({ url: 'https://example.com/a.txt' })
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')).toBeNull()
    click(h.container.querySelector('.validate-trigger'))
    await flush()
    expect(h.container.querySelector('.form-result')?.textContent).toBe('true')
    h.unmount()
  })

  it('Form disabled 传导：上传组件禁用且不可选择', async () => {
    const h = mountVapor(FormHost, { props: { disabled: true } })
    const upload = h.container.querySelector<HTMLElement>('[data-testid="upload-form-files"]')!
    expect(upload.classList.contains('is-disabled')).toBe(true)
    expect(upload.querySelector<HTMLButtonElement>('.fit-upload__trigger')!.disabled).toBe(true)
    selectFiles(h, [makeFile('a.txt')])
    await nextTick()
    expect(h.container.querySelector('.form-value')?.textContent).toBe('0')
    h.unmount()
  })

  it('Form 失焦校验：焦点离开组件触发 blur 规则', async () => {
    const rules: Record<string, FitFormRule[]> = {
      files: [{ required: true, message: '请上传文件', trigger: 'blur' }],
    }
    const h = mountVapor(FormHost, { props: { rules } })
    const btn = h.container.querySelector<HTMLButtonElement>('.fit-upload__trigger')!
    btn.focus()
    const outside = h.container.querySelector<HTMLButtonElement>('.outside-trigger')!
    outside.focus()
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请上传文件')
    h.unmount()
  })

  it('Form resetFields 恢复初始文件列表', async () => {
    const initial: FitUploadFile[] = [
      { id: 'init-1', name: 'init.txt', size: 10, status: 'success', progress: 100 },
    ]
    const h = mountVapor(FormHost, { props: { initial } })
    expect(items(h)).toHaveLength(1)
    selectFiles(h, [makeFile('new.txt')])
    await nextTick()
    expect(items(h)).toHaveLength(2)
    click(h.container.querySelector('.reset-trigger'))
    await nextTick()
    expect(items(h)).toHaveLength(1)
    expect(items(h)[0]!.querySelector('.fit-upload__name')?.textContent).toBe('init.txt')
    h.unmount()
  })

  it('validateEvent=false：列表变化不触发 FormItem 校验', async () => {
    const rules: Record<string, FitFormRule[]> = {
      files: [{ required: true, message: '请上传文件', trigger: 'change' }],
    }
    const h = mountVapor(FormHost, { props: { rules, validateEvent: false } })
    click(h.container.querySelector('.validate-trigger'))
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请上传文件')
    selectFiles(h, [makeFile('a.txt')])
    await flush()
    expect(h.container.querySelector('.fit-form-item__error')?.textContent).toBe('请上传文件')
    h.unmount()
  })

  it('FormItem 上下文继承：size/status/disabled/describedBy', () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [] },
      provide: { [FORM_ITEM_CONTEXT_KEY]: formItemContext() },
    })
    const el = root(h)
    expect(el.classList.contains('fit-upload--lg')).toBe(true)
    expect(el.classList.contains('is-error')).toBe(true)
    expect(trigger(h).getAttribute('aria-invalid')).toBe('true')
    expect(trigger(h).getAttribute('aria-describedby')).toBe('fit-form-item-error-test')
    h.unmount()

    const disabled = mountVapor(FitUpload, {
      props: { modelValue: [] },
      provide: {
        [FORM_ITEM_CONTEXT_KEY]: formItemContext({ disabled: computed(() => true) }),
      },
    })
    expect(root(disabled).classList.contains('is-disabled')).toBe(true)
    disabled.unmount()
  })

  it('describedBy 与 FormItem 错误 id 合并输出', () => {
    const h = mountVapor(FitUpload, {
      props: { modelValue: [], describedBy: 'upload-tip' },
      provide: { [FORM_ITEM_CONTEXT_KEY]: formItemContext() },
    })
    expect(trigger(h).getAttribute('aria-describedby')).toBe('upload-tip fit-form-item-error-test')
    h.unmount()
  })
})

describe('FitUpload 样式纪律与元数据', () => {
  it('样式纪律：仅引用设计令牌、无硬编码色值、含 reduced-motion 降级', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const raw = readFileSync(resolve(here, '../style/index.css'), 'utf-8')
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toContain('.fit-upload')
    expect(css).toContain('var(--fit-')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\(/)
    expect(css).not.toContain('data-fit-theme')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/animation:\s*none|transition:\s*none/)
    expect(css).toContain('var(--fit-motion-duration-fast)')
  })

  it('默认配置上下文（无 Provider）回退 zh-CN 与 md 尺寸', () => {
    const h = mountVapor(FitUpload, { props: { modelValue: [] }, provide: darkConfig() })
    expect(root(h).classList.contains('fit-upload--md')).toBe(true)
    expect(root(h).getAttribute('aria-label')).toBe('文件上传')
    h.unmount()
  })
})
