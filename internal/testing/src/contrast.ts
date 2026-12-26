/** RGB 三元组（0-255）。 */
export type Rgb = [r: number, g: number, b: number]

/** 解析 `#rgb` / `#rrggbb` / `rgb(r, g, b)` 颜色为 RGB 三元组，非法输入抛错。 */
export function parseColor(color: string): Rgb {
  const value = color.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value)
  if (hex) {
    const body = hex[1]!
    const full = body.length === 3 ? [...body].map((c) => c + c).join('') : body
    return [
      Number.parseInt(full.slice(0, 2), 16),
      Number.parseInt(full.slice(2, 4), 16),
      Number.parseInt(full.slice(4, 6), 16),
    ]
  }
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(value)
  if (rgb) {
    const channels = rgb.slice(1, 4).map((c) => Number(c))
    if (channels.every((c) => c <= 255)) return channels as Rgb
  }
  throw new Error(`无法解析颜色：${color}`)
}

/** WCAG 2.2 相对亮度。 */
export function relativeLuminance([r, g, b]: Rgb): number {
  const linear = [r, g, b].map((channel) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!
}

/** WCAG 2.2 对比度比值（1-21）。 */
export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(parseColor(foreground))
  const l2 = relativeLuminance(parseColor(background))
  const [light, dark] = l1 >= l2 ? [l1, l2] : [l2, l1]
  return (light! + 0.05) / (dark! + 0.05)
}

/** 对比度场景：普通文本 4.5:1，大号文字与必要控件边界/UI 3:1。 */
export type ContrastLevel = 'text' | 'large' | 'ui'

/** 判断前景/背景对比度是否满足 WCAG 2.2 AA 对应场景阈值。 */
export function meetsContrast(
  foreground: string,
  background: string,
  level: ContrastLevel = 'text',
): boolean {
  return contrastRatio(foreground, background) >= (level === 'text' ? 4.5 : 3)
}
