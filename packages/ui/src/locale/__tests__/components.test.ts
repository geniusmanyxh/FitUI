import { createComponent, nextTick, reactive } from 'vue'
import type { VaporComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitConfigProvider } from '../../config-provider/index'
import FitAlert from '../../alert/alert.vue'
import FitBreadcrumb from '../../breadcrumb/breadcrumb.vue'
import FitCodeBlock from '../../code-block/code-block.vue'
import FitDialog from '../../dialog/dialog.vue'
import FitDrawer from '../../drawer/drawer.vue'
import FitEmpty from '../../empty/empty.vue'
import FitInput from '../../input/input.vue'
import FitInputNumber from '../../input-number/input-number.vue'
import FitLoading from '../../loading/loading.vue'
import FitMenu from '../../menu/menu.vue'
import FitMessage from '../../message/message.vue'
import FitNotification from '../../notification/notification.vue'
import FitPagination from '../../pagination/pagination.vue'
import FitProgress from '../../progress/progress.vue'
import FitSelect from '../../select/select.vue'
import FitTable from '../../table/table.vue'
import FitTabs from '../../tabs/tabs.vue'
import FitTag from '../../tag/tag.vue'
import { validateRule } from '../../form/validate'
import { getFitLocaleMessages } from '../messages'
import DirectiveHost from '../../loading/__tests__/directive-host.vue'
import FormI18nHost from './form-i18n-host.vue'

function mountWithLocale(
  Component: VaporComponent,
  props: Record<string, unknown> = {},
  locale = 'en-US',
) {
  const rawProps = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, () => value]),
  )
  return mountVapor(FitConfigProvider, {
    props: { locale },
    slots: { default: () => createComponent(Component, rawProps, null, true) },
  })
}

function q<T extends Element = HTMLElement>(container: HTMLElement, selector: string): T {
  const el = container.querySelector<T>(selector)
  if (!el) throw new Error(`未找到元素：${selector}`)
  return el
}

function text(container: HTMLElement, selector: string): string {
  return q(container, selector).textContent?.trim() ?? ''
}

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
})

describe('FitPagination 国际化', () => {
  it('en-US 文案与 ARIA 标签', () => {
    const h = mountWithLocale(FitPagination, {
      total: 100,
      currentPage: 2,
      layout: ['total', 'prev', 'pager', 'next', 'jumper', 'sizes'],
    })
    expect(q(h.container, '.fit-pagination').getAttribute('aria-label')).toBe('Pagination')
    expect(text(h.container, '.fit-pagination__total')).toBe('Total 100 items')
    expect(q(h.container, '.fit-pagination__prev').getAttribute('aria-label')).toBe('Previous page')
    expect(q(h.container, '.fit-pagination__next').getAttribute('aria-label')).toBe('Next page')
    expect(q(h.container, '.fit-pagination__item.is-active').getAttribute('aria-label')).toBe(
      'Page 2',
    )
    expect(q(h.container, '.fit-pagination__input').getAttribute('aria-label')).toBe('Go to page')
    expect(q(h.container, '.fit-pagination__select').getAttribute('aria-label')).toBe(
      'Items per page',
    )
    expect(q(h.container, '.fit-pagination__select option').textContent?.trim()).toBe('10 / page')
    expect(text(h.container, '.fit-pagination__jumper')).toContain('Go to')
    expect(text(h.container, '.fit-pagination__jumper')).toContain('page')
    h.unmount()
  })

  it('显式 props 优先于语言字典', () => {
    const h = mountWithLocale(FitPagination, {
      total: 100,
      ariaLabel: 'Custom nav',
      prevText: 'Back',
      nextText: 'Forward',
    })
    expect(q(h.container, '.fit-pagination').getAttribute('aria-label')).toBe('Custom nav')
    expect(text(h.container, '.fit-pagination__prev')).toBe('Back')
    expect(text(h.container, '.fit-pagination__next')).toBe('Forward')
    h.unmount()
  })

  it('运行时切换语言后文案与 ARIA 响应式更新', async () => {
    const h = mountWithLocale(
      FitPagination,
      { total: 100, layout: ['total', 'prev', 'next'] },
      'zh-CN',
    )
    expect(text(h.container, '.fit-pagination__total')).toBe('共 100 条')
    expect(q(h.container, '.fit-pagination__prev').getAttribute('aria-label')).toBe('上一页')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.fit-pagination__total')).toBe('Total 100 items')
    expect(q(h.container, '.fit-pagination__prev').getAttribute('aria-label')).toBe('Previous page')
    h.unmount()
  })

  it('长文案：大总数完整渲染且关键操作保留', () => {
    const h = mountWithLocale(FitPagination, {
      total: 123456789,
      layout: ['total', 'prev', 'pager', 'next', 'jumper', 'sizes'],
    })
    expect(text(h.container, '.fit-pagination__total')).toBe('Total 123456789 items')
    expect(h.container.querySelector('.fit-pagination__prev')).not.toBeNull()
    expect(h.container.querySelector('.fit-pagination__next')).not.toBeNull()
    expect(h.container.querySelector('.fit-pagination__input')).not.toBeNull()
    h.unmount()
  })
})

describe('FitTable 国际化', () => {
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'id', type: 'selection' as const },
  ]
  const data = [{ id: 1, name: 'Alice' }]

  it('en-US 空态 / 合计 / 全选 / 行选择 / 排序 ARIA', () => {
    const empty = mountWithLocale(FitTable, {
      data: [],
      columns: [{ key: 'name', label: 'Name' }],
    })
    expect(text(empty.container, '.fit-empty__description p')).toBe('No data')
    empty.unmount()

    const h = mountWithLocale(FitTable, {
      data,
      columns,
      rowKey: 'id',
      showSummary: true,
      summaryMethod: () => ['', ''],
    })
    expect(text(h.container, '.fit-table__summary-row .fit-table__cell')).toBe('Total')
    const srOnly = [...h.container.querySelectorAll('.fit-table__sr-only')].map((el) =>
      el.textContent?.trim(),
    )
    expect(srOnly).toContain('Select all')
    expect(srOnly).toContain('Select row 1')
    expect(q(h.container, '.fit-table__sort-trigger').getAttribute('aria-label')).toBe(
      'Sort by Name',
    )
    h.unmount()
  })

  it('加载态使用语言字典 aria-label；显式 loadingText 优先', () => {
    const h = mountWithLocale(FitTable, { data, columns, rowKey: 'id', loading: true })
    expect(q(h.container, '.fit-loading__spinner').getAttribute('aria-label')).toBe('Loading')
    h.unmount()

    const h2 = mountWithLocale(FitTable, {
      data,
      columns,
      rowKey: 'id',
      loading: true,
      loadingText: 'Fetching rows',
    })
    expect(text(h2.container, '.fit-loading__text')).toBe('Fetching rows')
    h2.unmount()
  })

  it('显式 emptyText / sumText 优先于语言字典', () => {
    const h = mountWithLocale(FitTable, {
      data: [],
      columns: [{ key: 'name', label: 'Name' }],
      emptyText: 'Nothing here',
    })
    expect(text(h.container, '.fit-empty__description p')).toBe('Nothing here')
    h.unmount()

    const h2 = mountWithLocale(FitTable, {
      data,
      columns,
      rowKey: 'id',
      showSummary: true,
      summaryMethod: () => ['', ''],
      sumText: 'Sum',
    })
    expect(text(h2.container, '.fit-table__summary-row .fit-table__cell')).toBe('Sum')
    h2.unmount()
  })

  it('en-US 列宽手柄与展开/收起按钮 ARIA', async () => {
    const h = mountWithLocale(FitTable, {
      data: [{ id: 1, name: 'Alice' }],
      columns: [
        { key: 'expand', type: 'expand' },
        { key: 'name', label: 'Name', resizable: true },
      ],
      rowKey: 'id',
    })
    expect(q(h.container, '.fit-table__resize-handle').getAttribute('aria-label')).toBe(
      'Resize Name column',
    )
    const trigger = q(h.container, '.fit-table__expand-trigger')
    expect(trigger.getAttribute('aria-label')).toBe('Expand row 1')
    trigger.click()
    await h.rerender()
    expect(trigger.getAttribute('aria-label')).toBe('Collapse row 1')
    h.unmount()
  })

  it('运行时切换语言后空态与 ARIA 更新', async () => {
    const h = mountWithLocale(
      FitTable,
      { data: [], columns: [{ key: 'name', label: 'Name' }] },
      'zh-CN',
    )
    expect(text(h.container, '.fit-empty__description p')).toBe('暂无数据')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.fit-empty__description p')).toBe('No data')
    h.unmount()
  })
})

describe('FitSelect 国际化', () => {
  const options = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
  ]

  it('en-US 占位 / 无数据 / 无匹配 / 清空 / 移除标签 ARIA', async () => {
    const h = mountWithLocale(FitSelect, {
      options: [],
      teleport: false,
      placeholder: undefined,
    })
    expect(text(h.container, '.fit-select__label')).toBe('Please select')
    q(h.container, '.fit-select__wrapper').click()
    await nextTick()
    expect(text(h.container, '.fit-select__empty')).toBe('No data')
    h.unmount()

    const h2 = mountWithLocale(FitSelect, {
      options,
      teleport: false,
      filterable: true,
      clearable: true,
      modelValue: 'a',
    })
    q(h2.container, '.fit-select').dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(q(h2.container, '.fit-select__clear').getAttribute('aria-label')).toBe('Clear')
    q(h2.container, '.fit-select__wrapper').click()
    await nextTick()
    const input = q<HTMLInputElement>(h2.container, '.fit-select__input')
    input.value = 'zzz'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(text(h2.container, '.fit-select__empty')).toBe('No matching data')
    h2.unmount()

    const h3 = mountWithLocale(FitSelect, {
      options,
      teleport: false,
      multiple: true,
      modelValue: ['a'],
    })
    expect(q(h3.container, '.fit-select__tag-close').getAttribute('aria-label')).toBe(
      'Remove Option A',
    )
    h3.unmount()
  })

  it('显式 placeholder / noDataText / noMatchText 优先', async () => {
    const h = mountWithLocale(FitSelect, {
      options: [],
      teleport: false,
      placeholder: 'Pick one',
      noDataText: 'Empty list',
    })
    expect(text(h.container, '.fit-select__label')).toBe('Pick one')
    q(h.container, '.fit-select__wrapper').click()
    await nextTick()
    expect(text(h.container, '.fit-select__empty')).toBe('Empty list')
    h.unmount()

    const h2 = mountWithLocale(FitSelect, {
      options: [],
      teleport: false,
      filterable: true,
      noMatchText: 'No hits',
    })
    q(h2.container, '.fit-select__wrapper').click()
    await nextTick()
    const input = q<HTMLInputElement>(h2.container, '.fit-select__input')
    input.value = 'zzz'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(text(h2.container, '.fit-select__empty')).toBe('No hits')
    h2.unmount()
  })

  it('运行时切换语言后占位与空态更新', async () => {
    const h = mountWithLocale(FitSelect, { options: [], teleport: false }, 'zh-CN')
    expect(text(h.container, '.fit-select__label')).toBe('请选择')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.fit-select__label')).toBe('Please select')
    h.unmount()
  })

  it('en-US 加载/错误/重试与标签折叠隐藏项文案', async () => {
    const loading = mountWithLocale(
      FitSelect,
      { options: [], teleport: false, loading: true },
      'en-US',
    )
    q(loading.container, '.fit-select__wrapper').click()
    await nextTick()
    expect(text(loading.container, '.fit-select__loading')).toBe('Loading…')
    loading.unmount()

    const error = mountWithLocale(FitSelect, { options: [], teleport: false, error: true }, 'en-US')
    q(error.container, '.fit-select__wrapper').click()
    await nextTick()
    expect(text(error.container, '.fit-select__error-text')).toBe('Failed to load')
    expect(text(error.container, '.fit-select__retry')).toBe('Retry')
    error.unmount()

    const tags = mountWithLocale(
      FitSelect,
      {
        options,
        teleport: false,
        multiple: true,
        modelValue: ['a', 'b'],
        maxTagCount: 1,
      },
      'en-US',
    )
    expect(q(tags.container, '.fit-select__tag--more').getAttribute('title')).toBe(
      '1 more selected: Option B',
    )
    tags.unmount()
  })
})

describe('FitForm 国际化', () => {
  it('validateRule 使用语言字典默认文案，显式 rule.message 优先', async () => {
    const en = getFitLocaleMessages('en-US').form
    expect(await validateRule({ required: true }, '', en)).toBe('This field is required')
    expect(await validateRule({ type: 'string' }, 1, en)).toBe('Must be a string')
    expect(await validateRule({ type: 'number', min: 18 }, 15, en)).toBe('Must be at least 18')
    expect(await validateRule({ type: 'string', min: 3 }, 'ab', en)).toBe(
      'Must be at least 3 characters',
    )
    expect(await validateRule({ type: 'number', max: 60 }, 70, en)).toBe('Must be at most 60')
    expect(await validateRule({ type: 'string', max: 3 }, 'abcd', en)).toBe(
      'Must be at most 3 characters',
    )
    expect(await validateRule({ len: 3 }, 'ab', en)).toBe('Must be exactly 3 characters')
    expect(await validateRule({ pattern: /^\d+$/ }, 'a1', en)).toBe('Invalid format')
    expect(await validateRule({ validator: () => false }, 'x', en)).toBe('Validation failed')
    expect(await validateRule({ required: true, message: 'Custom required' }, '', en)).toBe(
      'Custom required',
    )
    expect(await validateRule({ required: true }, '')).toBe('此字段为必填项')
  })

  it('FormItem 校验错误随语言切换响应式更新（内置规则与默认校验失败）', async () => {
    const model = reactive({ name: '' })
    const rules = { name: [{ required: true }] }
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: {
        default: () =>
          createComponent(FormI18nHost, { model: () => model, rules: () => rules }, null, true),
      },
    })
    q(h.container, '.validate-btn').click()
    await vi.waitFor(() =>
      expect(text(h.container, '.fit-form-item__error')).toBe('This field is required'),
    )
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.fit-form-item__error')).toBe('此字段为必填项')
    await h.setProps({ locale: 'en-US' })
    expect(text(h.container, '.fit-form-item__error')).toBe('This field is required')
    h.unmount()

    const model2 = reactive({ name: 'x' })
    const rules2 = { name: [{ validator: () => false }] }
    const h2 = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: {
        default: () =>
          createComponent(FormI18nHost, { model: () => model2, rules: () => rules2 }, null, true),
      },
    })
    q(h2.container, '.validate-btn').click()
    await vi.waitFor(() =>
      expect(text(h2.container, '.fit-form-item__error')).toBe('Validation failed'),
    )
    await h2.setProps({ locale: 'zh-CN' })
    expect(text(h2.container, '.fit-form-item__error')).toBe('校验未通过')
    h2.unmount()

    const model3 = reactive({ name: 'x' })
    const rules3 = { name: [{ validator: () => false, message: 'Custom failure' }] }
    const h3 = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: {
        default: () =>
          createComponent(FormI18nHost, { model: () => model3, rules: () => rules3 }, null, true),
      },
    })
    q(h3.container, '.validate-btn').click()
    await vi.waitFor(() =>
      expect(text(h3.container, '.fit-form-item__error')).toBe('Custom failure'),
    )
    await h3.setProps({ locale: 'zh-CN' })
    expect(text(h3.container, '.fit-form-item__error')).toBe('Custom failure')
    h3.unmount()
  })
})

describe('FitDialog / FitDrawer 国际化', () => {
  it('FitDialog en-US 关闭/取消/确认与显式 props 优先', async () => {
    const h = mountWithLocale(FitDialog, {
      open: true,
      teleport: false,
      title: 'Confirm',
    })
    expect(q(h.container, '.fit-dialog__close').getAttribute('aria-label')).toBe('Close')
    expect(text(h.container, '.fit-dialog__cancel')).toBe('Cancel')
    expect(text(h.container, '.fit-dialog__confirm')).toBe('Confirm')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-dialog__close').getAttribute('aria-label')).toBe('关闭')
    expect(text(h.container, '.fit-dialog__cancel')).toBe('取消')
    expect(text(h.container, '.fit-dialog__confirm')).toBe('确定')
    h.unmount()

    const h2 = mountWithLocale(FitDialog, {
      open: true,
      teleport: false,
      title: 'Confirm',
      cancelText: 'Discard',
      confirmText: 'Keep',
    })
    expect(text(h2.container, '.fit-dialog__cancel')).toBe('Discard')
    expect(text(h2.container, '.fit-dialog__confirm')).toBe('Keep')
    h2.unmount()
  })

  it('FitDrawer en-US 关闭按钮与默认 footer 文案', async () => {
    const h = mountWithLocale(FitDrawer, {
      open: true,
      teleport: false,
      title: 'Details',
      showFooter: true,
    })
    expect(q(h.container, '.fit-drawer__close').getAttribute('aria-label')).toBe('Close')
    expect(text(h.container, '.fit-drawer__footer-close')).toBe('Close')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-drawer__close').getAttribute('aria-label')).toBe('关闭')
    expect(text(h.container, '.fit-drawer__footer-close')).toBe('关闭')
    h.unmount()
  })
})

describe('FitEmpty / FitLoading 国际化', () => {
  it('FitEmpty 默认文案与显式 description 优先', async () => {
    const h = mountWithLocale(FitEmpty)
    expect(text(h.container, '.fit-empty__description p')).toBe('No data')
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.fit-empty__description p')).toBe('暂无数据')
    h.unmount()

    const h2 = mountWithLocale(FitEmpty, { description: 'Nothing yet' })
    expect(text(h2.container, '.fit-empty__description p')).toBe('Nothing yet')
    h2.unmount()
  })

  it('FitLoading 无文案时 aria-label 随语言切换；显式 text 优先', async () => {
    const h = mountWithLocale(FitLoading)
    expect(q(h.container, '.fit-loading__spinner').getAttribute('aria-label')).toBe('Loading')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-loading__spinner').getAttribute('aria-label')).toBe('加载中')
    h.unmount()

    const h2 = mountWithLocale(FitLoading, { text: 'Fetching' })
    expect(text(h2.container, '.fit-loading__text')).toBe('Fetching')
    expect(q(h2.container, '.fit-loading__spinner').hasAttribute('aria-label')).toBe(false)
    h2.unmount()
  })

  it('vLoading 指令遮罩 aria-label 随语言切换', async () => {
    const h = mountVapor(FitConfigProvider, {
      props: { locale: 'en-US' },
      slots: { default: DirectiveHost },
    })
    await nextTick()
    const container = q(h.container, '[data-testid="host-container"]')
    expect(q(container, '.fit-loading__spinner').getAttribute('aria-label')).toBe('Loading')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(container, '.fit-loading__spinner').getAttribute('aria-label')).toBe('加载中')
    h.unmount()
  })
})

describe('ARIA 标签国际化', () => {
  it('反馈与表单控件 ARIA 标签（en-US）', async () => {
    const alert = mountWithLocale(FitAlert, { closable: true, title: 'Alert' })
    expect(q(alert.container, '.fit-alert__close').getAttribute('aria-label')).toBe('Close alert')
    await alert.setProps({ locale: 'zh-CN' })
    expect(q(alert.container, '.fit-alert__close').getAttribute('aria-label')).toBe('关闭提示')
    alert.unmount()

    const message = mountWithLocale(FitMessage, { content: 'Msg', showClose: true })
    expect(q(message.container, '.fit-message__close').getAttribute('aria-label')).toBe(
      'Close message',
    )
    message.unmount()

    const notification = mountWithLocale(FitNotification, { content: 'Note', showClose: true })
    expect(q(notification.container, '.fit-notification__close').getAttribute('aria-label')).toBe(
      'Close notification',
    )
    notification.unmount()

    const tag = mountWithLocale(FitTag, { label: 'Tag', closable: true })
    expect(q(tag.container, '.fit-tag__close').getAttribute('aria-label')).toBe('Close tag')
    tag.unmount()

    const input = mountWithLocale(FitInput, {
      modelValue: 'secret',
      clearable: true,
      showPassword: true,
    })
    q(input.container, '.fit-input').dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(q(input.container, '.fit-input__clear').getAttribute('aria-label')).toBe('Clear')
    const pwd = q(input.container, '.fit-input__password')
    expect(pwd.getAttribute('aria-label')).toBe('Show password')
    pwd.click()
    await nextTick()
    expect(q(input.container, '.fit-input__password').getAttribute('aria-label')).toBe(
      'Hide password',
    )
    input.unmount()

    const num = mountWithLocale(FitInputNumber, { modelValue: 1 })
    expect(q(num.container, '.fit-input-number__decrease').getAttribute('aria-label')).toBe(
      'Decrease',
    )
    expect(q(num.container, '.fit-input-number__increase').getAttribute('aria-label')).toBe(
      'Increase',
    )
    num.unmount()
  })

  it('导航与内容 ARIA 标签（en-US）及显式 ariaLabel 优先', async () => {
    const tabs = mountWithLocale(FitTabs, {
      tabs: [{ name: 'a', label: 'A' }],
      addable: true,
    })
    expect(q(tabs.container, '.fit-tabs__nav').getAttribute('aria-label')).toBe('Tabs')
    expect(q(tabs.container, '.fit-tabs__add').getAttribute('aria-label')).toBe('Add tab')
    await tabs.setProps({ locale: 'zh-CN' })
    expect(q(tabs.container, '.fit-tabs__nav').getAttribute('aria-label')).toBe('标签页')
    expect(q(tabs.container, '.fit-tabs__add').getAttribute('aria-label')).toBe('新增标签页')
    tabs.unmount()

    const tabsExplicit = mountWithLocale(FitTabs, {
      tabs: [{ name: 'a', label: 'A' }],
      ariaLabel: 'Custom tabs',
    })
    expect(q(tabsExplicit.container, '.fit-tabs__nav').getAttribute('aria-label')).toBe(
      'Custom tabs',
    )
    tabsExplicit.unmount()

    const menu = mountWithLocale(FitMenu, { items: [{ key: '1', label: 'Home' }] })
    expect(q(menu.container, '.fit-menu').getAttribute('aria-label')).toBe('Navigation menu')
    menu.unmount()

    const menuExplicit = mountWithLocale(FitMenu, {
      items: [{ key: '1', label: 'Home' }],
      ariaLabel: 'Custom menu',
    })
    expect(q(menuExplicit.container, '.fit-menu').getAttribute('aria-label')).toBe('Custom menu')
    menuExplicit.unmount()

    const progress = mountWithLocale(FitProgress, { percentage: 40 })
    expect(q(progress.container, '.fit-progress').getAttribute('aria-label')).toBe('Progress')
    progress.unmount()

    const progressExplicit = mountWithLocale(FitProgress, {
      percentage: 40,
      ariaLabel: 'Custom progress',
    })
    expect(q(progressExplicit.container, '.fit-progress').getAttribute('aria-label')).toBe(
      'Custom progress',
    )
    progressExplicit.unmount()

    const breadcrumb = mountWithLocale(FitBreadcrumb, { items: [{ label: 'Home' }] })
    expect(q(breadcrumb.container, '.fit-breadcrumb').getAttribute('aria-label')).toBe('Breadcrumb')
    breadcrumb.unmount()

    const breadcrumbExplicit = mountWithLocale(FitBreadcrumb, {
      items: [{ label: 'Home' }],
      ariaLabel: 'Custom breadcrumb',
    })
    expect(q(breadcrumbExplicit.container, '.fit-breadcrumb').getAttribute('aria-label')).toBe(
      'Custom breadcrumb',
    )
    breadcrumbExplicit.unmount()
  })

  it('FitCodeBlock 标题 / 复制 ARIA / 复制反馈（en-US）与显式 title 优先', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    const h = mountWithLocale(FitCodeBlock, { code: 'const x = 1' })
    expect(text(h.container, '.fit-code-block__title')).toBe('Code example')
    expect(q(h.container, '.fit-code-block__pre').getAttribute('aria-label')).toBe('Code example')
    const copy = q(h.container, '.fit-code-block__copy')
    expect(copy.getAttribute('aria-label')).toBe('Copy code')
    copy.click()
    await vi.waitFor(() => expect(text(h.container, '.fit-code-block__feedback')).toBe('Copied'))
    h.unmount()

    const h2 = mountWithLocale(FitCodeBlock, { code: 'const x = 1', title: 'Custom title' })
    expect(text(h2.container, '.fit-code-block__title')).toBe('Custom title')
    expect(q(h2.container, '.fit-code-block__pre').getAttribute('aria-label')).toBe('Custom title')
    h2.unmount()
  })
})

describe('长文案渲染完整性', () => {
  it('长标签 / 长按钮文案完整渲染且关键操作存在', () => {
    const dialog = mountWithLocale(FitDialog, {
      open: true,
      teleport: false,
      title: 'A very long dialog title that should wrap instead of overflowing the panel',
      cancelText: 'Cancel and discard all unsaved changes',
      confirmText: 'Save and continue editing',
    })
    expect(text(dialog.container, '.fit-dialog__cancel')).toBe(
      'Cancel and discard all unsaved changes',
    )
    expect(text(dialog.container, '.fit-dialog__confirm')).toBe('Save and continue editing')
    expect(dialog.container.querySelector('.fit-dialog__close')).not.toBeNull()
    dialog.unmount()

    const table = mountWithLocale(FitTable, {
      data: [],
      columns: [{ key: 'name', label: 'Full legal name of the primary account holder' }],
      emptyText: 'There are no records matching the current filter conditions',
    })
    expect(text(table.container, '.fit-empty__description p')).toBe(
      'There are no records matching the current filter conditions',
    )
    table.unmount()

    const select = mountWithLocale(FitSelect, {
      options: [],
      teleport: false,
      placeholder: 'Please select a very long option description that wraps or truncates safely',
    })
    expect(text(select.container, '.fit-select__label')).toBe(
      'Please select a very long option description that wraps or truncates safely',
    )
    select.unmount()
  })
})
