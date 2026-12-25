// D04 模拟流工具（ADR-006 §4）：纯 TS、无 vue、无网络。
// 仅供 playground 内部与 Q02 消费，禁止进入组件示例源码（组件文档示例用内联模拟流范式）。

/** createMockStream 选项。 */
export interface MockStreamOptions {
  /** 逐段产出的文本片段。 */
  chunks: readonly string[]
  /** 每段产出前的等待毫秒数，默认 80。 */
  interval?: number
  /** 取消信号：abort 后干净结束（不抛错），等待中的间隔立即打断。 */
  signal?: AbortSignal
  /** 在第 failAt 段（0 起）产出前抛错，用于模拟流式失败。 */
  failAt?: number
  /** failAt 命中时抛出的自定义错误，缺省为内置中文错误。 */
  error?: Error
}

/** 可被 abort 提前打断的等待；无论何种路径都清理计时器与监听器。 */
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * 创建模拟流式输出的异步生成器：按 interval 逐段产出 chunks。
 * - signal 已 abort（启动前或等待后）时干净 return，不抛错；
 * - 第 failAt 段产出前抛出 error（缺省内置错误），已产出段保留。
 */
export async function* createMockStream(
  options: MockStreamOptions,
): AsyncGenerator<string, void, void> {
  const { chunks, interval = 80, signal, failAt, error } = options
  for (const [index, chunk] of chunks.entries()) {
    await delay(interval, signal)
    if (signal?.aborted) return
    if (index === failAt) throw error ?? new Error('模拟流失败（createMockStream failAt 注入）')
    yield chunk
  }
}
