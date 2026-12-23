import { beforeEach, describe, expect, it, vi } from 'vitest'

// 模块级状态（z-index 计数 / 锁计数）须逐用例隔离：resetModules 后
// vue 与 overlay 必须从同一新注册表动态导入，否则 effectScope 与
// onScopeDispose 会落在两份 reactivity 副本上，scope 联动失效。
async function importFresh() {
  vi.resetModules()
  const { effectScope } = await import('vue')
  const overlay = await import('../index')
  return { effectScope, ...overlay }
}

beforeEach(() => {
  document.body.style.overflow = ''
})

describe('nextZIndex', () => {
  it('基数 2000：首次分配 2001，逐次调用单调 +1', async () => {
    const { nextZIndex } = await importFresh()
    expect(nextZIndex()).toBe(2001)
    expect(nextZIndex()).toBe(2002)
    expect(nextZIndex()).toBe(2003)
  })
})

describe('useScrollLock', () => {
  it('lock 置 hidden，unlock 恢复原 overflow', async () => {
    const { useScrollLock } = await importFresh()
    document.body.style.overflow = 'scroll'
    const { lock, unlock } = useScrollLock()
    lock()
    expect(document.body.style.overflow).toBe('hidden')
    unlock()
    expect(document.body.style.overflow).toBe('scroll')
  })

  it('原 overflow 为空时恢复为空', async () => {
    const { useScrollLock } = await importFresh()
    const { lock, unlock } = useScrollLock()
    lock()
    expect(document.body.style.overflow).toBe('hidden')
    unlock()
    expect(document.body.style.overflow).toBe('')
  })

  it('嵌套计数：归零才恢复', async () => {
    const { useScrollLock } = await importFresh()
    const a = useScrollLock()
    const b = useScrollLock()
    a.lock()
    b.lock()
    a.unlock()
    expect(document.body.style.overflow).toBe('hidden')
    b.unlock()
    expect(document.body.style.overflow).toBe('')
  })

  it('重复 lock/unlock 幂等，未 lock 时 unlock 无操作', async () => {
    const { useScrollLock } = await importFresh()
    const a = useScrollLock()
    const b = useScrollLock()
    a.unlock()
    a.lock()
    a.lock()
    b.lock()
    a.unlock()
    a.unlock()
    expect(document.body.style.overflow).toBe('hidden')
    b.unlock()
    expect(document.body.style.overflow).toBe('')
  })

  it('scope dispose 自动解锁未释放的锁', async () => {
    const { effectScope, useScrollLock } = await importFresh()
    const scope = effectScope()
    scope.run(() => {
      useScrollLock().lock()
    })
    expect(document.body.style.overflow).toBe('hidden')
    scope.stop()
    expect(document.body.style.overflow).toBe('')
  })

  it('已解锁的锁在 scope dispose 时不重复扣减计数', async () => {
    const { effectScope, useScrollLock } = await importFresh()
    const scope = effectScope()
    scope.run(() => {
      const s = useScrollLock()
      s.lock()
      s.unlock()
    })
    scope.stop()
    const { lock, unlock } = useScrollLock()
    lock()
    expect(document.body.style.overflow).toBe('hidden')
    unlock()
    expect(document.body.style.overflow).toBe('')
  })
})
