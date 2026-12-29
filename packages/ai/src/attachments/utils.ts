import type { FitAiAttachment } from './types'

/**
 * 附件资源 URL 安全校验：仅允许 http/https 绝对 URL 或站内相对路径。
 * 拒绝 javascript:/data:/vbscript:/file:/mailto:/blob: 等协议、协议相对地址（//）、
 * 反斜杠与控制字符，避免危险 URL 被渲染为可加载资源。
 */
export function isSafeAttachmentUrl(url: string): boolean {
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

const SIZE_UNITS = ['B', 'KB', 'MB'] as const

/** 将字节数格式化为 B/KB/MB（KB/MB 四舍五入保留至多一位小数）；非法/缺省返回空串。 */
export function formatAttachmentSize(size: number | undefined): string {
  if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) return ''
  let value = size
  let unitIndex = 0
  while (value >= 1024 && unitIndex < SIZE_UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  const rounded = unitIndex === 0 ? Math.round(value) : Math.round(value * 10) / 10
  return `${rounded} ${SIZE_UNITS[unitIndex] ?? 'B'}`
}

const IMAGE_EXTENSION_PATTERN = /\.(?:png|jpe?g|gif|webp|avif|svg)(?:[?#]|$)/i

/** 判定附件是否为图片：type 非空时以 image/* 为准，否则按 URL 扩展名回退。 */
export function isImageAttachment(item: Pick<FitAiAttachment, 'type' | 'url'>): boolean {
  if (typeof item.type === 'string' && item.type !== '') {
    return item.type.toLowerCase().startsWith('image/')
  }
  if (typeof item.url === 'string') return IMAGE_EXTENSION_PATTERN.test(item.url)
  return false
}
