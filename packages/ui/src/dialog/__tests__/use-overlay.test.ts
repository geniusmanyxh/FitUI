// E02 优先补测：浮层共享行为（稳定 ID、ESC 顶层栈、焦点圈定与还原）。
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { nextOverlayId, useEscapeStack, useFocusTrap } from '../use-overlay'

function pressKey(key: string): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

describe('nextOverlayId', () => {
  it('模块级递增并带前缀', () => {
    const a = nextOverlayId('fit-x')
    const b = nextOverlayId('fit-x')
    expect(a).toMatch(/^fit-x-\d+$/)
    expect(b).toMatch(/^fit-x-\d+$/)
    expect(Number(b.split('-').pop())).toBe(Number(a.split('-').pop()) + 1)
  })
})

describe('useEscapeStack', () => {
  it('push 幂等、仅最顶层响应 Escape、非 Escape 忽略、pop 幂等', () => {
    const scope = effectScope(true)
    const first = vi.fn()
    const second = vi.fn()
    const a = scope.run(() => useEscapeStack(first))!
    const b = scope.run(() => useEscapeStack(second))!
    a.push()
    a.push()
    b.push()
    b.push()
    pressKey('Enter')
    expect(first).not.toHaveBeenCalled()
    expect(second).not.toHaveBeenCalled()
    pressKey('Escape')
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
    b.pop()
    b.pop()
    pressKey('Escape')
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
    a.pop()
    a.pop()
    pressKey('Escape')
    expect(first).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('首个 push 注册 document keydown 监听，栈空 pop 移除监听', () => {
    const addSpy = vi.spyOn(document, 'addEventListener')
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    try {
      const scope = effectScope(true)
      const a = scope.run(() => useEscapeStack(() => {}))!
      const b = scope.run(() => useEscapeStack(() => {}))!
      const keydownAdds = () => addSpy.mock.calls.filter(([type]) => type === 'keydown').length
      const keydownRemoves = () =>
        removeSpy.mock.calls.filter(([type]) => type === 'keydown').length
      const beforeAdds = keydownAdds()
      const beforeRemoves = keydownRemoves()
      a.push()
      expect(keydownAdds()).toBe(beforeAdds + 1)
      b.push()
      expect(keydownAdds()).toBe(beforeAdds + 1)
      a.pop()
      expect(keydownRemoves()).toBe(beforeRemoves)
      b.pop()
      expect(keydownRemoves()).toBe(beforeRemoves + 1)
      scope.stop()
    } finally {
      addSpy.mockRestore()
      removeSpy.mockRestore()
    }
  })

  it('未 push 时 pop 无操作；scope dispose 自动出栈', () => {
    const scope = effectScope(true)
    const onEscape = vi.fn()
    const handle = scope.run(() => useEscapeStack(onEscape))!
    handle.pop()
    handle.push()
    pressKey('Escape')
    expect(onEscape).toHaveBeenCalledTimes(1)
    scope.stop()
    pressKey('Escape')
    expect(onEscape).toHaveBeenCalledTimes(1)
  })
})

describe('useFocusTrap', () => {
  it('activate 记录触发元素并聚焦容器；release 还原并幂等', () => {
    const trigger = document.createElement('button')
    const container = document.createElement('div')
    container.tabIndex = -1
    document.body.append(trigger, container)
    trigger.focus()
    const scope = effectScope(true)
    const trap = scope.run(() => useFocusTrap(() => container))!
    trap.release()
    expect(document.activeElement).toBe(trigger)
    trap.activate()
    expect(document.activeElement).toBe(container)
    trap.release()
    expect(document.activeElement).toBe(trigger)
    trap.release()
    expect(document.activeElement).toBe(trigger)
    scope.stop()
    trigger.remove()
    container.remove()
  })

  it('activate 容器为空时安全返回；scope dispose 自动还原焦点', () => {
    const trigger = document.createElement('button')
    const container = document.createElement('div')
    container.tabIndex = -1
    document.body.append(trigger, container)
    trigger.focus()
    let current: HTMLElement | null = null
    const scope = effectScope(true)
    const trap = scope.run(() => useFocusTrap(() => current))!
    trap.activate()
    expect(document.activeElement).toBe(trigger)
    current = container
    trap.activate()
    expect(document.activeElement).toBe(container)
    scope.stop()
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
    container.remove()
  })

  it('Tab 圈定：末元素→首元素、首元素/容器 Shift+Tab→末元素、中间元素不拦截', () => {
    const container = document.createElement('div')
    container.tabIndex = -1
    const first = document.createElement('button')
    const middle = document.createElement('button')
    const last = document.createElement('button')
    const disabled = document.createElement('button')
    disabled.disabled = true
    const hidden = document.createElement('button')
    hidden.setAttribute('aria-hidden', 'true')
    container.append(first, middle, last, disabled, hidden)
    document.body.appendChild(container)
    const scope = effectScope(true)
    const trap = scope.run(() => useFocusTrap(() => container))!
    const tab = (shiftKey = false) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      })
      trap.onKeydown(event)
      return event
    }
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    trap.onKeydown(enter)
    expect(enter.defaultPrevented).toBe(false)
    middle.focus()
    expect(tab().defaultPrevented).toBe(false)
    last.focus()
    expect(tab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    first.focus()
    expect(tab(true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
    container.focus()
    expect(tab(true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
    middle.focus()
    expect(tab(true).defaultPrevented).toBe(false)
    scope.stop()
    container.remove()
  })

  it('无可聚焦元素时 Tab 停留在容器；容器为空时 onKeydown 安全返回', () => {
    const container = document.createElement('div')
    container.tabIndex = -1
    const onlyDisabled = document.createElement('button')
    onlyDisabled.disabled = true
    container.appendChild(onlyDisabled)
    document.body.appendChild(container)
    let current: HTMLElement | null = container
    const scope = effectScope(true)
    const trap = scope.run(() => useFocusTrap(() => current))!
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    trap.onKeydown(event)
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(container)
    current = null
    const event2 = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    trap.onKeydown(event2)
    expect(event2.defaultPrevented).toBe(false)
    scope.stop()
    container.remove()
  })

  it('Tab 圈定：type=hidden 输入不算可聚焦元素（Dialog 正文含 Select name 隐藏域场景）', () => {
    const container = document.createElement('div')
    container.tabIndex = -1
    const first = document.createElement('button')
    const last = document.createElement('button')
    // FitSelect(name=...) 会在组件根内渲染 <input type="hidden">
    const hidden = document.createElement('input')
    hidden.type = 'hidden'
    hidden.name = 'probe'
    container.append(first, last, hidden)
    document.body.appendChild(container)
    const scope = effectScope(true)
    const trap = scope.run(() => useFocusTrap(() => container))!
    const tab = () => {
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      trap.onKeydown(event)
      return event
    }
    // 末位真实可聚焦元素是 last button；隐藏 input 不能成为圈定末元素
    last.focus()
    const event = tab()
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    scope.stop()
    container.remove()
  })
})
