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

// 同一物理点击会先派发 pointerdown 再派发 click：pointerdown 已处理则
// click 相位跳过，否则内层关闭出栈后 click 会把下层误判为顶层而连锁关闭。
// 700ms 窗口覆盖同一手势；消费即复位，辅助技术等无前导 pointerdown 的
// click 不受影响。
let pointerdownHandledAt = -1

function handleOutside(event: Event): void {
  const top = outsideStack[outsideStack.length - 1]
  if (!top) return
  const target = event.target
  if (!(target instanceof Node)) return
  if (!top.contains(target)) top.onOutside()
}

function onDocumentPointerdown(event: Event): void {
  pointerdownHandledAt = event.timeStamp
  handleOutside(event)
}

function onDocumentClick(event: Event): void {
  if (pointerdownHandledAt >= 0 && event.timeStamp - pointerdownHandledAt < 700) {
    pointerdownHandledAt = -1
    return
  }
  pointerdownHandledAt = -1
  handleOutside(event)
}

/** 外部关闭栈句柄：push 入栈 / pop 出栈（幂等），scope dispose 自动出栈。 */
export function useOutsideClose(entry: OutsideEntry): { push(): void; pop(): void } {
  let pushed = false

  function push(): void {
    if (pushed) return
    pushed = true
    if (outsideStack.length === 0) {
      document.addEventListener('click', onDocumentClick)
      document.addEventListener('pointerdown', onDocumentPointerdown)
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
      document.removeEventListener('pointerdown', onDocumentPointerdown)
    }
  }

  onScopeDispose(pop)
  return { push, pop }
}
