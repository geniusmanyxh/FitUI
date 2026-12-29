import { describe, expect, it, vi } from 'vitest'
import { createComponent, toRaw } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitBreadcrumb from '../breadcrumb.vue'
import FitBreadcrumbItem from '../breadcrumb-item.vue'
import BreadcrumbHost from './breadcrumb-host.vue'
import type { FitBreadcrumbItemData } from '../types'

const items: FitBreadcrumbItemData[] = [
  { label: '首页', to: '/' },
  { label: '用户管理', to: '/users' },
  { label: '用户列表', to: '/users/list' },
]

function listItems(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-breadcrumb__item')]
}
function links(container: HTMLElement): HTMLAnchorElement[] {
  return [...container.querySelectorAll<HTMLAnchorElement>('a.fit-breadcrumb__link')]
}

describe('FitBreadcrumb 数据驱动模式', () => {
  it('默认渲染：nav+ol 语义与 aria-label（迁移 breadcrumb#1）', () => {
    const h = mountVapor(FitBreadcrumb, { props: { items } })
    const root = h.container.querySelector('.fit-breadcrumb') as HTMLElement
    expect(root).not.toBeNull()
    expect(root.tagName).toBe('NAV')
    expect(root.getAttribute('aria-label')).toBe('面包屑')
    expect(root.querySelector('ol[role="list"]')).not.toBeNull()
    expect(listItems(h.container)).toHaveLength(3)
    h.unmount()
  })

  it('自定义 separator=">"（迁移 breadcrumb#2）；默认 "/"；末项无分隔符', async () => {
    const h = mountVapor(FitBreadcrumb, { props: { items, separator: '>' } })
    const seps = [...h.container.querySelectorAll('.fit-breadcrumb__separator')]
    expect(seps).toHaveLength(2)
    expect(seps[0]!.textContent).toBe('>')
    expect(seps[0]!.getAttribute('aria-hidden')).toBe('true')
    expect(listItems(h.container)[2]!.querySelector('.fit-breadcrumb__separator')).toBeNull()
    await h.setProps({ separator: '/' })
    expect(h.container.querySelector('.fit-breadcrumb__separator')?.textContent).toBe('/')
    h.unmount()
  })

  it('点击项发出 click[item, index]，携带原 item 对象（迁移 breadcrumb#3）', () => {
    const h = mountVapor(FitBreadcrumb, { props: { items } })
    links(h.container)[0]!.click()
    expect(h.emitted().click?.[0]).toEqual([items[0], 0])
    // props 经 reactive 代理，toRaw 后仍为传入的原对象（非 props 重构副本）
    expect(toRaw(h.emitted().click?.[0]?.[0] as object)).toBe(items[0])
    links(h.container)[1]!.click()
    expect(h.emitted().click?.[1]).toEqual([items[1], 1])
    h.unmount()
  })

  it('disabled 项：is-disabled 类 + aria-disabled + tabindex=-1，点击阻断且不发出（迁移 breadcrumb#4）', () => {
    const disabledItems: FitBreadcrumbItemData[] = [{ label: '首页', to: '/', disabled: true }]
    const h = mountVapor(FitBreadcrumb, { props: { items: disabledItems } })
    const li = listItems(h.container)[0]!
    expect(li.classList.contains('is-disabled')).toBe(true)
    const a = links(h.container)[0]!
    expect(a.getAttribute('aria-disabled')).toBe('true')
    expect(a.getAttribute('tabindex')).toBe('-1')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    a.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('item 作用域插槽自定义内容（迁移 breadcrumb#5，经宿主 #item="{ item }"）', async () => {
    const h = mountVapor(BreadcrumbHost)
    await h.rerender()
    const custom = h.container.querySelectorAll('.fit-breadcrumb__item .custom')
    expect(custom).toHaveLength(3)
    expect(custom[0]!.textContent).toBe('首页')
    h.unmount()
  })

  it('链接判定：href/to 字符串渲染 a；无 to/href 渲染 span', () => {
    const mixed: FitBreadcrumbItemData[] = [
      { label: '外链', href: 'https://example.com' },
      { label: '内链', to: '/inner' },
      { label: '当前' },
    ]
    const h = mountVapor(FitBreadcrumb, { props: { items: mixed } })
    const as = links(h.container)
    expect(as).toHaveLength(2)
    expect(as[0]!.getAttribute('href')).toBe('https://example.com')
    expect(as[1]!.getAttribute('href')).toBe('/inner')
    expect(listItems(h.container)[2]!.querySelector('.fit-breadcrumb__text')).not.toBeNull()
    h.unmount()
  })

  it('末项 aria-current="page"，非末项无', () => {
    const h = mountVapor(FitBreadcrumb, { props: { items } })
    const lis = listItems(h.container)
    expect(lis[0]!.querySelector('[aria-current]')).toBeNull()
    expect(lis[2]!.querySelector('[aria-current="page"]')).not.toBeNull()
    h.unmount()
  })

  it('router 注入：to 对象渲染 a，点击 preventDefault 并 push/replace（禁全局 Router）', () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const routed: FitBreadcrumbItemData[] = [
      { label: '甲', to: { path: '/a' } },
      { label: '乙', to: { path: '/b' }, replace: true },
      { label: '丙', to: '/c' },
    ]
    const h = mountVapor(FitBreadcrumb, { props: { items: routed, router } })
    const as = links(h.container)
    expect(as).toHaveLength(3)
    // 对象 to 含字符串 path：派生 href 保证原生 link 语义与键盘可达
    expect(as[0]!.getAttribute('href')).toBe('/a')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    as[0]!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(router.push).toHaveBeenCalledWith({ path: '/a' })
    as[1]!.click()
    expect(router.replace).toHaveBeenCalledWith({ path: '/b' })
    // to 字符串 + router：保留 href 且仍走 router
    as[2]!.click()
    expect(router.push).toHaveBeenCalledWith('/c')
    expect(h.emitted().click).toHaveLength(3)
    h.unmount()
  })

  it('router 注入：无 path 的对象 to 无 href，role=link + tabindex=0，Enter 激活', () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const h = mountVapor(FitBreadcrumb, {
      props: { items: [{ label: '命名', to: { name: 'guide' } }], router },
    })
    const a = links(h.container)[0]!
    expect(a.hasAttribute('href')).toBe(false)
    expect(a.getAttribute('role')).toBe('link')
    expect(a.getAttribute('tabindex')).toBe('0')
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(router.push).toHaveBeenCalledWith({ name: 'guide' })
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
  })

  it('to 与 href 并存时 href 优先，不经 router 导航', () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const mixed: FitBreadcrumbItemData[] = [
      { label: '外链', to: '/a', href: 'https://example.com' },
    ]
    const h = mountVapor(FitBreadcrumb, { props: { items: mixed, router } })
    const a = links(h.container)[0]!
    expect(a.getAttribute('href')).toBe('https://example.com')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    a.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(router.push).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
  })

  it('数据模式：disabled 或有 href 项 Enter 不合成 click（守卫早退）', () => {
    const guarded: FitBreadcrumbItemData[] = [
      { label: '首页', to: '/', disabled: true },
      { label: '外链', href: 'https://example.com' },
    ]
    const h = mountVapor(FitBreadcrumb, { props: { items: guarded } })
    for (const a of links(h.container)) {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      a.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('数据模式：纯文本 span 的 aria-disabled 与末项 aria-current；separator 插槽生效', async () => {
    const plain: FitBreadcrumbItemData[] = [{ label: '禁用', disabled: true }, { label: '当前' }]
    const h = mountVapor(FitBreadcrumb, { props: { items: plain } })
    const spans = [...h.container.querySelectorAll<HTMLElement>('.fit-breadcrumb__text')]
    expect(spans[0]!.getAttribute('aria-disabled')).toBe('true')
    expect(spans[0]!.getAttribute('aria-current')).toBeNull()
    expect(spans[1]!.getAttribute('aria-current')).toBe('page')
    h.unmount()
    const h2 = mountVapor(BreadcrumbHost)
    await h2.rerender()
    const host = h2.container.querySelector('[data-testid="host-breadcrumb"]') as HTMLElement
    expect(host.querySelectorAll('.sep-data')).toHaveLength(2)
    h2.unmount()
  })

  it('无 router 时 to 对象降级为 span，点击不导航仅发出 click', () => {
    const routed: FitBreadcrumbItemData[] = [{ label: '甲', to: { path: '/a' } }]
    const h = mountVapor(FitBreadcrumb, { props: { items: routed } })
    expect(links(h.container)).toHaveLength(0)
    const span = h.container.querySelector('.fit-breadcrumb__text') as HTMLElement
    expect(span).not.toBeNull()
    span.click()
    expect(h.emitted().click?.[0]).toEqual([routed[0], 0])
    h.unmount()
  })
})

describe('FitBreadcrumb + FitBreadcrumbItem 注册模式（provide/inject）', () => {
  it('注册渲染、separator 插槽与末项 aria-current', async () => {
    const h = mountVapor(BreadcrumbHost)
    await h.rerender()
    const comp = h.container.querySelector('.comp-mode') as HTMLElement
    const lis = [...comp.querySelectorAll<HTMLElement>('.fit-breadcrumb__item')]
    expect(lis).toHaveLength(3)
    expect(comp.querySelectorAll('.sep-icon')).toHaveLength(2)
    expect(lis[2]!.querySelector('[aria-current="page"]')).not.toBeNull()
    expect(lis[0]!.querySelector('[aria-current]')).toBeNull()
    h.unmount()
  })

  it('组件模式点击：click[data, index] 上抛宿主，router push 记录', async () => {
    const h = mountVapor(BreadcrumbHost)
    await h.rerender()
    const comp = h.container.querySelector('.comp-mode') as HTMLElement
    const as = [...comp.querySelectorAll<HTMLAnchorElement>('a.fit-breadcrumb__link')]
    as[0]!.click()
    await h.rerender()
    expect(h.container.querySelector('.clicks-state')?.textContent).toBe('首页:0')
    expect(h.container.querySelector('.pushed-state')?.textContent).toBe('"/"')
    as[1]!.click()
    await h.rerender()
    expect(h.container.querySelector('.pushed-state')?.textContent).toBe('"/",{"path":"/users"}')
    h.unmount()
  })

  it('v-if 注销末项后 isLast/aria-current/分隔符重算', async () => {
    const h = mountVapor(BreadcrumbHost)
    await h.rerender()
    const comp = () => h.container.querySelector('.comp-mode') as HTMLElement
    expect(comp().querySelectorAll('.fit-breadcrumb__item')).toHaveLength(3)
    ;(h.container.querySelector('.toggle-last') as HTMLButtonElement).click()
    await h.rerender()
    const lis = [...comp().querySelectorAll<HTMLElement>('.fit-breadcrumb__item')]
    expect(lis).toHaveLength(2)
    expect(lis[1]!.querySelector('[aria-current="page"]')).not.toBeNull()
    expect(lis[1]!.querySelector('.fit-breadcrumb__separator')).toBeNull()
    expect(comp().querySelectorAll('.sep-icon')).toHaveLength(1)
    h.unmount()
  })

  it('FitBreadcrumbItem 独立使用：默认末项语义，自身 emit click[event]', () => {
    const h = mountVapor(FitBreadcrumbItem, { props: { label: '独立', href: '/x' } })
    const a = h.container.querySelector('a.fit-breadcrumb__link') as HTMLAnchorElement
    expect(a.getAttribute('aria-current')).toBe('page')
    expect(h.container.querySelector('.fit-breadcrumb__separator')).toBeNull()
    a.click()
    expect(h.emitted().click?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('组件模式默认文本分隔符 "/"（无 separator 插槽）', async () => {
    const h = mountVapor(FitBreadcrumb, {
      slots: {
        default: () => [
          createComponent(FitBreadcrumbItem, { label: () => '甲', to: () => '/a' }, null, true),
          createComponent(FitBreadcrumbItem, { label: () => '乙' }, null, true),
        ],
      },
    })
    await h.rerender()
    const seps = h.container.querySelectorAll('.fit-breadcrumb__separator')
    expect(seps).toHaveLength(1)
    expect(seps[0]!.textContent).toBe('/')
    h.unmount()
  })

  it('组件模式 replace 项走 router.replace，非 replace 项走 push', async () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const h = mountVapor(FitBreadcrumb, {
      props: { router },
      slots: {
        default: () => [
          createComponent(
            FitBreadcrumbItem,
            { label: () => '甲', to: () => ({ path: '/a' }), replace: () => true },
            null,
            true,
          ),
          createComponent(
            FitBreadcrumbItem,
            { label: () => '乙', to: () => ({ path: '/b' }) },
            null,
            true,
          ),
        ],
      },
    })
    await h.rerender()
    const as = links(h.container)
    as[0]!.click()
    expect(router.replace).toHaveBeenCalledWith({ path: '/a' })
    expect(router.push).not.toHaveBeenCalled()
    as[1]!.click()
    expect(router.push).toHaveBeenCalledWith({ path: '/b' })
    h.unmount()
  })

  it('组件模式：无 path 对象 to 补 role=link + tabindex=0，Enter 走 router.push 并上抛 click', async () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const h = mountVapor(FitBreadcrumb, {
      props: { router },
      slots: {
        default: () => [
          createComponent(
            FitBreadcrumbItem,
            { label: () => '命名', to: () => ({ name: 'guide' }) },
            null,
            true,
          ),
        ],
      },
    })
    await h.rerender()
    const a = links(h.container)[0]!
    expect(a.hasAttribute('href')).toBe(false)
    expect(a.getAttribute('role')).toBe('link')
    expect(a.getAttribute('tabindex')).toBe('0')
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    a.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(router.push).toHaveBeenCalledWith({ name: 'guide' })
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
  })

  it('组件模式：有 href 或 disabled 项 Enter 不合成 click（守卫早退）', async () => {
    const router = { push: vi.fn(), replace: vi.fn() }
    const h = mountVapor(FitBreadcrumb, {
      props: { router },
      slots: {
        default: () => [
          createComponent(FitBreadcrumbItem, { label: () => '甲', to: () => '/a' }, null, true),
          createComponent(
            FitBreadcrumbItem,
            { label: () => '禁', to: () => ({ name: 'x' }), disabled: () => true },
            null,
            true,
          ),
        ],
      },
    })
    await h.rerender()
    for (const a of links(h.container)) {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      a.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }
    expect(router.push).not.toHaveBeenCalled()
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('FitBreadcrumbItem 独立挂载：disabled 链接点击阻断且不发出', () => {
    const h = mountVapor(FitBreadcrumbItem, {
      props: { label: '禁用', href: '/x', disabled: true },
    })
    const a = h.container.querySelector('a.fit-breadcrumb__link') as HTMLAnchorElement
    expect(a.getAttribute('tabindex')).toBe('-1')
    expect(a.getAttribute('aria-disabled')).toBe('true')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    a.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(h.emitted().click).toBeUndefined()
    h.unmount()
  })

  it('FitBreadcrumbItem 独立挂载：to 字符串无上下文不导航仅发出；纯文本渲染 span', () => {
    const h = mountVapor(FitBreadcrumbItem, {
      props: { label: '链接', to: '/y', replace: true },
    })
    const a = h.container.querySelector('a.fit-breadcrumb__link') as HTMLAnchorElement
    expect(a.getAttribute('href')).toBe('/y')
    a.click()
    expect(h.emitted().click).toHaveLength(1)
    h.unmount()
    const h2 = mountVapor(FitBreadcrumbItem, { props: { label: '纯文本' } })
    const span = h2.container.querySelector('.fit-breadcrumb__text') as HTMLElement
    expect(span.getAttribute('aria-current')).toBe('page')
    span.click()
    expect(h2.emitted().click?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h2.unmount()
  })
})

describe('FitBreadcrumb 边界补充（E02）', () => {
  it('组件模式纯文本项：disabled 与末项 aria-current 落在 span 上', () => {
    const h = mountVapor(FitBreadcrumb, {
      slots: {
        default: () =>
          createComponent(
            FitBreadcrumbItem,
            { label: () => '纯文本', disabled: () => true },
            null,
            true,
          ),
      },
    })
    const span = h.container.querySelector('span.fit-breadcrumb__text') as HTMLElement
    expect(span).not.toBeNull()
    expect(span.getAttribute('aria-disabled')).toBe('true')
    expect(span.getAttribute('aria-current')).toBe('page')
    h.unmount()
  })
})
