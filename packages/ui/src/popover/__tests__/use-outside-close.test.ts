import { describe, expect, it, vi } from 'vitest'

// 模块级 outsideStack 须逐用例隔离：resetModules 后 vue 与本模块必须从
// 同一新注册表动态导入，否则 effectScope 与 onScopeDispose 落在两份副本上。
async function importFresh() {
  vi.resetModules()
  const { effectScope } = await import('vue')
  const { useOutsideClose } = await import('../use-outside-close')
  return { effectScope, useOutsideClose }
}

function entry(el: HTMLElement, onOutside: () => void) {
  return { contains: (target: Node) => el.contains(target), onOutside }
}

describe('useOutsideClose', () => {
  it('外部点击触发 onOutside，内部点击不触发', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const el = document.createElement('div')
    document.body.appendChild(el)
    const onOutside = vi.fn()
    const scope = effectScope()
    const { push, pop } = scope.run(() => useOutsideClose(entry(el, onOutside)))!
    push()
    el.click()
    expect(onOutside).not.toHaveBeenCalled()
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    pop()
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    scope.stop()
    el.remove()
  })

  it('push/pop 幂等：重复 push 不重复入栈，未 push 时 pop 无操作', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const el = document.createElement('div')
    document.body.appendChild(el)
    const onOutside = vi.fn()
    const scope = effectScope()
    const { push, pop } = scope.run(() => useOutsideClose(entry(el, onOutside)))!
    pop()
    push()
    push()
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    pop()
    pop()
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    scope.stop()
    el.remove()
  })

  it('嵌套栈仅最顶层响应外部点击', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const lower = document.createElement('div')
    const upper = document.createElement('div')
    document.body.append(lower, upper)
    const onLower = vi.fn()
    const onUpper = vi.fn()
    const scope = effectScope()
    const { a, b } = scope.run(() => ({
      a: useOutsideClose(entry(lower, onLower)),
      b: useOutsideClose(entry(upper, onUpper)),
    }))!
    a.push()
    b.push()
    // 点击下层浮层内部：对顶层而言是外部 → 仅顶层关闭
    lower.click()
    expect(onUpper).toHaveBeenCalledTimes(1)
    expect(onLower).not.toHaveBeenCalled()
    b.pop()
    // 顶层出栈后下层成为顶层：点击其内部不关闭
    lower.click()
    expect(onLower).not.toHaveBeenCalled()
    document.body.click()
    expect(onLower).toHaveBeenCalledTimes(1)
    a.pop()
    scope.stop()
    lower.remove()
    upper.remove()
  })

  it('外部 pointerdown 亦触发 onOutside（触屏场景），栈空移除监听', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const el = document.createElement('div')
    document.body.appendChild(el)
    const onOutside = vi.fn()
    const scope = effectScope()
    const { push, pop } = scope.run(() => useOutsideClose(entry(el, onOutside)))!
    push()
    el.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(onOutside).not.toHaveBeenCalled()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(onOutside).toHaveBeenCalledTimes(1)
    pop()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(onOutside).toHaveBeenCalledTimes(1)
    scope.stop()
    el.remove()
  })

  it('嵌套栈同一物理点击（pointerdown+click）仅关最顶层，不连锁关闭下层', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const lower = document.createElement('div')
    const upper = document.createElement('div')
    document.body.append(lower, upper)
    const onLower = vi.fn()
    const onUpper = vi.fn()
    const scope = effectScope()
    const { a, b } = scope.run(() => ({
      a: useOutsideClose(entry(lower, onLower)),
      b: useOutsideClose(entry(upper, onUpper)),
    }))!
    a.push()
    b.push()
    // 物理点击的 pointerdown 相位：仅顶层关闭
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(onUpper).toHaveBeenCalledTimes(1)
    expect(onLower).not.toHaveBeenCalled()
    b.pop() // 内层关闭出栈，下层成为顶层
    // 同一物理点击的 click 相位：不得连锁关闭下层
    document.body.click()
    expect(onLower).not.toHaveBeenCalled()
    // 去重消费后的新点击正常生效
    document.body.click()
    expect(onLower).toHaveBeenCalledTimes(1)
    a.pop()
    scope.stop()
    lower.remove()
    upper.remove()
  })

  it('scope dispose 自动出栈并移除全局监听', async () => {
    const { effectScope, useOutsideClose } = await importFresh()
    const el = document.createElement('div')
    document.body.appendChild(el)
    const onOutside = vi.fn()
    const scope = effectScope()
    scope.run(() => {
      useOutsideClose(entry(el, onOutside)).push()
    })
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    scope.stop()
    document.body.click()
    expect(onOutside).toHaveBeenCalledTimes(1)
    el.remove()
  })
})
