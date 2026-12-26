import { getCurrentScope, onScopeDispose } from 'vue'

// ADR-005 第 2 节冻结接口：模块级 z-index 分配器，基数 2000（首次分配 2001）。
let currentZIndex = 2000

/** 分配下一个浮层 z-index（单调递增）。浮层禁硬编码 z-index。 */
export function nextZIndex(): number {
  return ++currentZIndex
}

// 模块级滚动锁计数：嵌套浮层共享一把 body 锁，归零时恢复原 overflow。
let lockCount = 0
let originalOverflow = ''

/** body 滚动锁：计数加锁/解锁，归零恢复原 overflow；scope dispose 时自动解锁未释放的锁。 */
export function useScrollLock(): { lock(): void; unlock(): void } {
  let locked = false

  function lock(): void {
    if (locked) return
    locked = true
    if (lockCount === 0) {
      originalOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    lockCount += 1
  }

  function unlock(): void {
    if (!locked) return
    locked = false
    lockCount -= 1
    if (lockCount === 0) {
      document.body.style.overflow = originalOverflow
    }
  }

  if (getCurrentScope()) {
    onScopeDispose(unlock)
  }

  return { lock, unlock }
}
