import { computed } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FORM_ITEM_CONTEXT_KEY, type FitFormItemContext } from '../../form/context'
import FitSwitch from '../switch.vue'
import ExposeHost from './expose-host.vue'

function sw(container: HTMLElement): HTMLButtonElement {
  const el = container.querySelector('button.fit-switch')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

function formItemContext(overrides: Partial<FitFormItemContext> = {}): FitFormItemContext {
  return {
    errorId: 'err-1',
    describedBy: computed(() => 'err-1'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

/** 等待微任务队列清空（beforeChange 的 Promise 链）。 */
async function flush() {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe('FitSwitch', () => {
  it('默认渲染：button role=switch、aria-checked=false、md 尺寸', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false } })
    const el = sw(h.container)
    expect(el.getAttribute('type')).toBe('button')
    expect(el.getAttribute('role')).toBe('switch')
    expect(el.getAttribute('aria-checked')).toBe('false')
    expect(el.classList.contains('fit-switch--md')).toBe(true)
    h.unmount()
  })

  it('activeText/inactiveText 渲染当前态文本', async () => {
    const h = mountVapor(FitSwitch, {
      props: { modelValue: false, activeText: '开启', inactiveText: '关闭' },
    })
    expect(sw(h.container).textContent).toContain('关闭')
    expect(sw(h.container).textContent).not.toContain('开启')
    await h.setProps({ modelValue: true })
    expect(sw(h.container).textContent).toContain('开启')
    h.unmount()
  })

  it('disabled：is-disabled、aria-disabled、原生 disabled', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false, disabled: true } })
    const el = sw(h.container)
    expect(el.classList.contains('is-disabled')).toBe(true)
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.disabled).toBe(true)
    h.unmount()
  })

  it('点击发出 update:modelValue 与 change（受控回流后 aria-checked 同步）', async () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false } })
    sw(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    expect(h.emitted().change).toEqual([[true]])
    await h.setProps({ modelValue: true })
    expect(sw(h.container).getAttribute('aria-checked')).toBe('true')
    expect(sw(h.container).classList.contains('is-checked')).toBe(true)
    sw(h.container).click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual([false])
    h.unmount()
  })

  it('disabled 点击不发出事件', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false, disabled: true } })
    sw(h.container).click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('键盘语义：原生 button 承载 Space/Enter 激活（真实按键由浏览器测试覆盖）', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false } })
    const el = sw(h.container)
    expect(el.tagName).toBe('BUTTON')
    expect(el.getAttribute('type')).toBe('button')
    el.focus()
    expect(document.activeElement).toBe(el)
    el.click() // 原生 button 的 Space/Enter 均产生 click
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    h.unmount()
  })

  it('modelValue=true 时 aria-checked=true', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: true } })
    expect(sw(h.container).getAttribute('aria-checked')).toBe('true')
    h.unmount()
  })

  it('loading：is-loading、aria-busy/aria-disabled、spinner、保持可聚焦、拦截点击', async () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false, loading: true } })
    const el = sw(h.container)
    expect(el.classList.contains('is-loading')).toBe(true)
    expect(el.disabled).toBe(false)
    expect(el.getAttribute('aria-busy')).toBe('true')
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.querySelector('svg.fit-switch__spinner')).not.toBeNull()
    el.click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    await h.setProps({ loading: false })
    expect(el.querySelector('svg.fit-switch__spinner')).toBeNull()
    el.click()
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    h.unmount()
  })

  it('activeValue/inactiveValue 自定义值', async () => {
    const h = mountVapor(FitSwitch, {
      props: { modelValue: 'no', activeValue: 'yes', inactiveValue: 'no' },
    })
    expect(sw(h.container).getAttribute('aria-checked')).toBe('false')
    sw(h.container).click()
    expect(h.emitted()['update:modelValue']).toEqual([['yes']])
    await h.setProps({ modelValue: 'yes' })
    expect(sw(h.container).getAttribute('aria-checked')).toBe('true')
    sw(h.container).click()
    expect(h.emitted()['update:modelValue']?.[1]).toEqual(['no'])
    h.unmount()
  })

  it('readonly：aria-readonly、阻断切换但保持可聚焦', () => {
    const h = mountVapor(FitSwitch, { props: { modelValue: false, readonly: true } })
    const el = sw(h.container)
    expect(el.getAttribute('aria-readonly')).toBe('true')
    expect(el.disabled).toBe(false)
    el.click()
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    h.unmount()
  })

  it('beforeChange 同步：true 放行、false 取消', () => {
    const allow = mountVapor(FitSwitch, {
      props: { modelValue: false, beforeChange: () => true },
    })
    sw(allow.container).click()
    expect(allow.emitted()['update:modelValue']).toEqual([[true]])
    allow.unmount()
    const deny = mountVapor(FitSwitch, {
      props: { modelValue: false, beforeChange: () => false },
    })
    sw(deny.container).click()
    expect(deny.emitted()['update:modelValue']).toBeUndefined()
    deny.unmount()
  })

  it('beforeChange 异步：pending 期间 spinner/阻断，resolve true 后发出', async () => {
    let resolve!: (value: boolean) => void
    const gate = new Promise<boolean>((r) => {
      resolve = r
    })
    const h = mountVapor(FitSwitch, { props: { modelValue: false, beforeChange: () => gate } })
    const el = sw(h.container)
    el.click()
    await h.rerender()
    expect(el.classList.contains('is-loading')).toBe(true)
    expect(el.querySelector('svg.fit-switch__spinner')).not.toBeNull()
    el.click() // pending 期间再点不重复触发
    expect(h.emitted()['update:modelValue']).toBeUndefined()
    resolve(true)
    await flush()
    await h.rerender()
    expect(h.emitted()['update:modelValue']).toEqual([[true]])
    expect(el.classList.contains('is-loading')).toBe(false)
    h.unmount()
  })

  it('beforeChange 异步：resolve false / reject 均取消且清除 pending', async () => {
    const deny = mountVapor(FitSwitch, {
      props: { modelValue: false, beforeChange: () => Promise.resolve(false) },
    })
    sw(deny.container).click()
    await flush()
    await deny.rerender()
    expect(deny.emitted()['update:modelValue']).toBeUndefined()
    expect(sw(deny.container).classList.contains('is-loading')).toBe(false)
    deny.unmount()

    const reject = mountVapor(FitSwitch, {
      props: { modelValue: false, beforeChange: () => Promise.reject(new Error('no')) },
    })
    sw(reject.container).click()
    await flush()
    await reject.rerender()
    expect(reject.emitted()['update:modelValue']).toBeUndefined()
    expect(sw(reject.container).classList.contains('is-loading')).toBe(false)
    reject.unmount()
  })

  it('size/status 显式属性生效并继承 ConfigProvider', async () => {
    const h = mountVapor(FitSwitch, {
      props: { modelValue: false, size: 'sm', status: 'error' },
    })
    expect(sw(h.container).classList.contains('fit-switch--sm')).toBe(true)
    expect(sw(h.container).classList.contains('is-error')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitSwitch, {
      props: { modelValue: false },
      provide: { [CONFIG_CONTEXT_KEY]: { size: computed(() => 'lg' as const) } },
    })
    expect(sw(h2.container).classList.contains('fit-switch--lg')).toBe(true)
    h2.unmount()
  })

  it('FormItem 上下文：aria-describedby/aria-invalid/size/disabled 与 change 校验回报', () => {
    const ctx = formItemContext()
    const h = mountVapor(FitSwitch, {
      props: { modelValue: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: ctx },
    })
    const el = sw(h.container)
    expect(el.getAttribute('aria-describedby')).toBe('err-1')
    expect(el.getAttribute('aria-invalid')).toBe('true')
    expect(el.classList.contains('fit-switch--lg')).toBe(true)
    el.click()
    expect(ctx.validate).toHaveBeenCalledWith('change')
    h.unmount()
    const disabledCtx = formItemContext({ disabled: computed(() => true) })
    const h2 = mountVapor(FitSwitch, {
      props: { modelValue: false },
      provide: { [FORM_ITEM_CONTEXT_KEY]: disabledCtx },
    })
    expect(sw(h2.container).disabled).toBe(true)
    h2.unmount()
  })

  it('defineExpose：focus/blur 操作原生 button', () => {
    const h = mountVapor(ExposeHost)
    const target = sw(h.container)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(target)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(target)
    h.unmount()
  })
})
