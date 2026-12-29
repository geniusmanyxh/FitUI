/**
 * 来源 URL 安全校验：仅允许 http/https 绝对 URL 或站内相对路径。
 * 拒绝 javascript:/data:/vbscript:/file:/mailto: 等协议、协议相对地址（//）、
 * 反斜杠与控制字符，避免被浏览器规范化绕过。
 */
export function isSafeSourceUrl(url: string): boolean {
  const value = url.trim()
  if (value === '') return false
  if (hasControlCharacters(value)) return false
  if (value.includes('\\')) return false
  if (value.startsWith('//')) return false
  if (
    value.startsWith('/') ||
    value.startsWith('./') ||
    value.startsWith('../') ||
    value.startsWith('?') ||
    value.startsWith('#')
  ) {
    return true
  }
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(value)
  if (schemeMatch) {
    const scheme = (schemeMatch[1] ?? '').toLowerCase()
    if (scheme !== 'http' && scheme !== 'https') return false
    if (!/^https?:\/\//i.test(value)) return false
    try {
      const parsed = new URL(value)
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname !== ''
    } catch {
      return false
    }
  }
  if (value.includes(':')) return false
  return true
}

function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}
