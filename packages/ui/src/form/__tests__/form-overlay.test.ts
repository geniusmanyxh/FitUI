import { nextTick, reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import OverlayHost from './form-overlay-host.vue'

function click(el: Element | null) {
  expect(el).not.toBeNull()
  ;(el as HTMLElement).click()
}

function makeModel() {
  return reactive({ name: '张三', email: 'a@b.com', note: '初始备注' })
}

let scrollSpy: ReturnType<typeof vi.fn>

beforeEach(() => {
  scrollSpy = vi.fn()
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: scrollSpy,
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

describe('FitForm 在 Dialog / Drawer 内联动', () => {
  it('Dialog：校验失败滚动聚焦首个错误字段，成功后关闭并重置，重新打开恢复初始值', async () => {
    const model = makeModel()
    const h = mountVapor(OverlayHost, { props: { model } })
    click(h.container.querySelector('.open-dialog'))
    await nextTick()
    const dialog = document.querySelector<HTMLElement>('.fit-dialog')
    expect(dialog).not.toBeNull()
    expect(dialog!.style.display).not.toBe('none')
    model.name = ''
    model.email = 'bad'
    click(dialog!.querySelector('.dialog-submit'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.dialog-result')?.textContent).toBe('false'),
    )
    const nameInput = dialog!.querySelector('.dialog-name-input') as HTMLInputElement
    await vi.waitFor(() => expect(document.activeElement).toBe(nameInput))
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(nameInput.closest('.fit-form-item'))
    expect(dialog!.querySelectorAll('.fit-form-item__error')).toHaveLength(2)
    // 修正后提交成功：关闭并重置为初始值
    model.name = '李四'
    model.email = 'lisi@example.com'
    model.note = '新备注'
    click(dialog!.querySelector('.dialog-submit'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.dialog-result')?.textContent).toBe('true'),
    )
    await nextTick()
    expect(dialog!.style.display).toBe('none')
    expect(model).toEqual({ name: '张三', email: 'a@b.com', note: '初始备注' })
    // 重新打开：表单显示初始值，错误已清除
    click(h.container.querySelector('.open-dialog'))
    await nextTick()
    expect(dialog!.style.display).not.toBe('none')
    expect((dialog!.querySelector('.dialog-name-input') as HTMLInputElement).value).toBe('张三')
    expect(dialog!.querySelectorAll('.fit-form-item__error')).toHaveLength(0)
    h.unmount()
  })

  it('Dialog：取消关闭同样重置表单与校验状态', async () => {
    const model = makeModel()
    const h = mountVapor(OverlayHost, { props: { model } })
    click(h.container.querySelector('.open-dialog'))
    await nextTick()
    const dialog = document.querySelector<HTMLElement>('.fit-dialog')!
    model.name = ''
    click(dialog.querySelector('.dialog-submit'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.dialog-result')?.textContent).toBe('false'),
    )
    expect(dialog.querySelectorAll('.fit-form-item__error')).toHaveLength(1)
    model.name = '临时'
    click(dialog.querySelector('.dialog-cancel'))
    await nextTick()
    expect(dialog.style.display).toBe('none')
    expect(model.name).toBe('张三')
    click(h.container.querySelector('.open-dialog'))
    await nextTick()
    expect(dialog.querySelectorAll('.fit-form-item__error')).toHaveLength(0)
    h.unmount()
  })

  it('Drawer：校验失败滚动聚焦首个错误字段，成功后关闭并重置，重新打开恢复初始值', async () => {
    const model = makeModel()
    const h = mountVapor(OverlayHost, { props: { model } })
    click(h.container.querySelector('.open-drawer'))
    await nextTick()
    const drawer = document.querySelector<HTMLElement>('.fit-drawer')
    expect(drawer).not.toBeNull()
    expect(drawer!.style.display).not.toBe('none')
    model.name = ''
    model.note = ''
    click(drawer!.querySelector('.drawer-submit'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.drawer-result')?.textContent).toBe('false'),
    )
    const nameInput = drawer!.querySelector('.drawer-name-input') as HTMLInputElement
    await vi.waitFor(() => expect(document.activeElement).toBe(nameInput))
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(nameInput.closest('.fit-form-item'))
    expect(drawer!.querySelectorAll('.fit-form-item__error')).toHaveLength(2)
    model.name = '王五'
    model.note = '抽屉备注'
    click(drawer!.querySelector('.drawer-submit'))
    await vi.waitFor(() =>
      expect(h.container.querySelector('.drawer-result')?.textContent).toBe('true'),
    )
    await nextTick()
    expect(drawer!.style.display).toBe('none')
    expect(model).toEqual({ name: '张三', email: 'a@b.com', note: '初始备注' })
    click(h.container.querySelector('.open-drawer'))
    await nextTick()
    expect(drawer!.style.display).not.toBe('none')
    expect((drawer!.querySelector('.drawer-name-input') as HTMLInputElement).value).toBe('张三')
    expect(drawer!.querySelectorAll('.fit-form-item__error')).toHaveLength(0)
    h.unmount()
  })
})
