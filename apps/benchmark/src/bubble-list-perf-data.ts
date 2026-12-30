// A08 BubbleList 长会话基准数据：确定性可变高度消息（1–9 个段落），
// 用于测量大规模列表挂载、流式更新、历史前插锚定与可变高度滚动表现。
import type { FitAiMessage } from '../../../packages/ai/src/types'

export function makeVariableHeightMessages(count: number, start = 1, prefix = 'm'): FitAiMessage[] {
  return Array.from({ length: count }, (_, index) => {
    const id = start + index
    const paragraphs = (index % 9) + 1
    const content = Array.from(
      { length: paragraphs },
      (_, line) =>
        `第 ${id} 条第 ${line + 1} 段：可变高度消息 ${String((index * 37 + line * 17) % 1000).padStart(3, '0')}`,
    ).join('\n\n')
    return {
      id: `${prefix}${id}`,
      role: index % 2 === 0 ? 'user' : 'assistant',
      content,
      status: 'completed',
    }
  })
}
