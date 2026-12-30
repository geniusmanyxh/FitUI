/** 按码点把回答 Markdown 切分为流式分片（拼接后与原文完全一致，不拆散代理对）。 */
export function splitAnswerChunks(text: string, size = 36): string[] {
  if (!text) return []
  const limit = Number.isFinite(size) && size >= 1 ? Math.floor(size) : 1
  const chars = Array.from(text)
  const chunks: string[] = []
  for (let index = 0; index < chars.length; index += limit) {
    chunks.push(chars.slice(index, index + limit).join(''))
  }
  return chunks
}

/** 去除首尾空白并按码点长度截断，超出时追加省略号。 */
export function truncateText(text: string, max: number): string {
  const trimmed = text.trim()
  const limit = Number.isFinite(max) && max >= 0 ? Math.floor(max) : 0
  const chars = Array.from(trimmed)
  if (chars.length <= limit) return trimmed
  return `${chars.slice(0, limit).join('')}…`
}
