import { computed } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitButton from '../button.vue'
import FitButtonGroup from '../button-group.vue'
import ExposeHost from './expose-host.vue'
import { BUTTON_GROUP_CONTEXT_KEY } from '../context'

function btn(container: HTMLElement): HTMLButtonElement {
  const el = container.querySelector('button')
  expect(el).not.toBeNull()
  return el as HTMLButtonElement
}

describe('FitButton', () => {
  it('渲染原生 button：默认 type=button、neutral/outline/md', () => {
    const h = mountVapor(FitButton, { slots: { default: '按钮' } })
    const el = btn(h.container)
    expect(el.getAttribute('type')).toBe('button')
    expect(el.classList.contains('fit-button')).toBe(true)
    expect(el.classList.contains('fit-button--neutral')).toBe(true)
    expect(el.classList.contains('fit-button--outline')).toBe(true)
    expect(el.classList.contains('fit-button--md')).toBe(true)
    expect(el.textContent).toContain('按钮')
    h.unmount()
  })

  it('color/variant/size/type 显式属性生效', async () => {
    const h = mountVapor(FitButton, {
      props: { color: 'danger', variant: 'solid', size: 'lg', type: 'submit' },
    })
    const el = btn(h.container)
    expect(el.getAttribute('type')).toBe('submit')
    expect(el.classList.contains('fit-button--danger')).toBe(true)
    expect(el.classList.contains('fit-button--solid')).toBe(true)
    expect(el.classList.contains('fit-button--lg')).toBe(true)
    await h.setProps({ variant: 'text', size: 'sm' })
    expect(el.classList.contains('fit-button--text')).toBe(true)
    expect(el.classList.contains('fit-button--sm')).toBe(true)
    expect(el.classList.contains('fit-button--solid')).toBe(false)
    h.unmount()
  })

  it('点击发出 click 事件并携带原生事件对象', () => {
    const h = mountVapor(FitButton, { slots: { default: 'x' } })
    btn(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('disabled：原生 disabled、不发出 click', () => {
    const h = mountVapor(FitButton, { props: { disabled: true } })
    const el = btn(h.container)
    expect(el.disabled).toBe(true)
    el.click()
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('loading：aria-disabled/aria-busy、保持可聚焦、拦截 click、渲染 spinner', async () => {
    const h = mountVapor(FitButton, { props: { loading: true }, slots: { default: 'x' } })
    const el = btn(h.container)
    expect(el.disabled).toBe(false)
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.getAttribute('aria-busy')).toBe('true')
    expect(el.classList.contains('is-loading')).toBe(true)
    const spinner = el.querySelector('svg.fit-button__spinner')
    expect(spinner).not.toBeNull()
    expect(spinner?.getAttribute('aria-hidden')).toBe('true')
    el.click()
    expect(h.emitted().click).toBeUndefined()
    await h.setProps({ loading: false })
    expect(el.getAttribute('aria-disabled')).toBeNull()
    expect(el.querySelector('svg.fit-button__spinner')).toBeNull()
    el.click()
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
  })

  it('loading 时 spinner 替换 icon 插槽内容', async () => {
    const h = mountVapor(FitButton, {
      props: { loading: true },
      slots: { default: 'x', icon: '★' },
    })
    const el = btn(h.container)
    expect(el.querySelector('.fit-button__icon')).toBeNull()
    expect(el.querySelector('.fit-button__spinner')).not.toBeNull()
    await h.setProps({ loading: false })
    expect(el.querySelector('.fit-button__icon')?.textContent).toBe('★')
    h.unmount()
  })

  it('block/dashed 状态类', () => {
    const h = mountVapor(FitButton, { props: { block: true, dashed: true } })
    const el = btn(h.container)
    expect(el.classList.contains('is-block')).toBe(true)
    expect(el.classList.contains('is-dashed')).toBe(true)
    h.unmount()
  })

  it('defineExpose：focus/blur 操作原生按钮', () => {
    const h = mountVapor(ExposeHost)
    const target = h.container.querySelector('button.fit-button') as HTMLButtonElement
    expect(document.activeElement).not.toBe(target)
    ;(h.container.querySelector('.focus-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).toBe(target)
    ;(h.container.querySelector('.blur-trigger') as HTMLButtonElement).click()
    expect(document.activeElement).not.toBe(target)
    h.unmount()
  })

  it('尺寸继承 ConfigProvider（无显式 size 时）', () => {
    const h = mountVapor(FitButton, {
      provide: {
        [CONFIG_CONTEXT_KEY]: {
          size: computed(() => 'lg' as const),
          locale: computed(() => 'zh-CN'),
          primaryColor: computed(() => undefined),
          resolvedTheme: computed(() => 'light' as const),
          teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
        },
      },
    })
    expect(btn(h.container).classList.contains('fit-button--lg')).toBe(true)
    h.unmount()
  })

  it('注入 ButtonGroup 上下文：size/color/variant/disabled 生效，显式 props 优先', async () => {
    const groupColor = computed(() => 'primary' as const)
    const h = mountVapor(FitButton, {
      props: { color: 'danger' },
      provide: {
        [BUTTON_GROUP_CONTEXT_KEY]: {
          size: computed(() => 'sm' as const),
          color: groupColor,
          variant: computed(() => 'solid' as const),
          disabled: computed(() => false),
        },
      },
    })
    const el = btn(h.container)
    expect(el.classList.contains('fit-button--sm')).toBe(true)
    expect(el.classList.contains('fit-button--solid')).toBe(true)
    // 显式 color 覆盖分组
    expect(el.classList.contains('fit-button--danger')).toBe(true)
    expect(el.classList.contains('fit-button--primary')).toBe(false)
    h.unmount()
  })

  it('分组 disabled 传导为原生 disabled', () => {
    const h = mountVapor(FitButton, {
      provide: {
        [BUTTON_GROUP_CONTEXT_KEY]: {
          size: computed(() => undefined),
          color: computed(() => undefined),
          variant: computed(() => undefined),
          disabled: computed(() => true),
        },
      },
    })
    expect(btn(h.container).disabled).toBe(true)
    h.unmount()
  })

  it('显式 disabled=false 覆盖分组禁用（Boolean casting 回归）', () => {
    const h = mountVapor(FitButton, {
      props: { disabled: false },
      provide: {
        [BUTTON_GROUP_CONTEXT_KEY]: {
          size: computed(() => undefined),
          color: computed(() => undefined),
          variant: computed(() => undefined),
          disabled: computed(() => true),
        },
      },
    })
    expect(btn(h.container).disabled).toBe(false)
    h.unmount()
  })
})

describe('FitButtonGroup', () => {
  it('渲染 div role=group 并向子按钮提供上下文', () => {
    const h = mountVapor(FitButtonGroup, {
      props: { color: 'primary', variant: 'solid', size: 'sm' },
      slots: { default: FitButton },
    })
    const group = h.container.querySelector('.fit-button-group')
    expect(group?.tagName).toBe('DIV')
    expect(group?.getAttribute('role')).toBe('group')
    const el = btn(h.container)
    expect(group?.contains(el)).toBe(true)
    expect(el.classList.contains('fit-button--primary')).toBe(true)
    expect(el.classList.contains('fit-button--solid')).toBe(true)
    expect(el.classList.contains('fit-button--sm')).toBe(true)
    h.unmount()
  })

  it('分组 disabled 使子按钮禁用且点击不发出事件', async () => {
    const h = mountVapor(FitButtonGroup, {
      props: { disabled: true },
      slots: { default: FitButton },
    })
    const el = btn(h.container)
    expect(el.disabled).toBe(true)
    el.click()
    expect(h.emitted().click).toBeUndefined()
    await h.setProps({ disabled: false })
    expect(el.disabled).toBe(false)
    h.unmount()
  })
})
