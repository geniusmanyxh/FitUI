import { createVaporApp, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { Probe } from '@fit-fixtures/vapor-probe'
import ProbeHost from './probe-host.vue'

function mountHost() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  return host
}

describe('vapor-probe：阶段 0 Vapor 技术验证', () => {
  it('createVaporApp 可挂载 Vapor SFC 并渲染默认 props', () => {
    const host = mountHost()
    const app = createVaporApp(Probe)
    app.mount(host)

    const btn = host.querySelector<HTMLButtonElement>('.fit-probe__btn')
    expect(btn).not.toBeNull()
    expect(btn!.textContent).toContain('probe:0')
    expect(btn!.disabled).toBe(false)

    app.unmount()
    host.remove()
  })

  it('disabled prop 生效且阻断交互', async () => {
    const host = mountHost()
    const app = createVaporApp(Probe, { disabled: true })
    app.mount(host)

    const btn = host.querySelector<HTMLButtonElement>('.fit-probe__btn')!
    expect(btn.disabled).toBe(true)
    btn.click()
    await nextTick()
    expect(btn.textContent).toContain('probe:0')

    app.unmount()
    host.remove()
  })

  it('v-model 双向绑定、emit 事件与具名插槽（经由 Vapor 宿主组件）', async () => {
    const host = mountHost()
    const app = createVaporApp(ProbeHost)
    const vm = app.mount(host) as unknown as {
      count: number
      pings: number[]
    }

    const btn = host.querySelector<HTMLButtonElement>('.fit-probe__btn')!
    expect(btn.textContent).toContain('宿主:5')
    expect(host.querySelector('.host-prefix')?.textContent).toBe('P')

    btn.click()
    await nextTick()
    expect(vm.count).toBe(6)
    expect(vm.pings).toEqual([6])
    expect(btn.textContent).toContain('宿主:6')

    app.unmount()
    host.remove()
  })

  it('unmount 清理 DOM', () => {
    const host = mountHost()
    const app = createVaporApp(Probe)
    app.mount(host)
    expect(host.children.length).toBeGreaterThan(0)

    app.unmount()
    expect(host.children.length).toBe(0)
    host.remove()
  })
})
