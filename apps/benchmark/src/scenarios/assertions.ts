// E03 M1 场景负载自检辅助：所有基准场景在计时结束后必须调用断言，
// 确保实际完成预期渲染/更新；断言失败立即抛错，不得静默空转计时。
export function assertCondition(condition: boolean, message: string): void {
  if (!condition) throw new Error(`${message} 自检失败`)
}

export function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label} 自检失败：实际 ${String(actual)}（期望 ${String(expected)}）`)
  }
}

export function assertCount(actual: number, expected: number, label: string): void {
  assertEqual(actual, expected, label)
}

export function assertIncludes(
  text: string | null | undefined,
  needle: string,
  label: string,
): void {
  if (!text || !text.includes(needle)) {
    throw new Error(`${label} 自检失败：未包含「${needle}」`)
  }
}

export function assertSortedAscending(values: readonly number[], label: string): void {
  for (let i = 1; i < values.length; i++) {
    const current = values[i] as number
    const previous = values[i - 1] as number
    if (current < previous) {
      throw new Error(`${label} 自检失败：第 ${i} 项 ${current} 小于前一项 ${previous}`)
    }
  }
}
