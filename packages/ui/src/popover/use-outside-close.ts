import { onScopeDispose } from 'vue'

// 非模态弹层共享的外部点击关闭栈（Popover/Dropdown 共用）：
// 仅最顶层浮层响应 document click/pointerdown（与 dialog/use-overlay 的 ESC 顶层栈同构），
// 避免点击另一弹层触发器时被下层误判为“外部”而连锁关闭；栈空时移除全局监听。
// pointerdown 覆盖触屏/手写笔场景（部分移动浏览器对非交互元素不派发 click）。

interface OutsideEntry {
  contains: (target: Node) => boolean
  onOutside: () => void
}

const outsideStack: OutsideEntry[] = []

function onDocumentClick(event: Event): void {
  const top = outsideStack[outsideStack.length - 1]
  if (!top) return
  const target = event.target
  if (!(target instanceof Node)) return
  if (!top.contains(target)) top.onOutside()
}

/** 外部关闭栈句柄：push 入栈 / pop 出栈（幂等），scope dispose 自动出栈。 */
export function useOutsideClose(entry: OutsideEntry): { push(): void; pop(): void } {
  let pushed = false

  function push(): void {
    if (pushed) return
    pushed = true
    if (outsideStack.length === 0) {
      document.addEventListener('click', onDocumentClick)
      document.addEventListener('pointerdown', onDocumentClick)
    }
    outsideStack.push(entry)
  }

  function pop(): void {
    if (!pushed) return
    pushed = false
    const index = outsideStack.indexOf(entry)
    if (index >= 0) outsideStack.splice(index, 1)
    if (outsideStack.length === 0) {
      document.removeEventListener('click', onDocumentClick)
      document.removeEventListener('pointerdown', onDocumentClick)
    }
  }

  onScopeDispose(pop)
  return { push, pop }
}
