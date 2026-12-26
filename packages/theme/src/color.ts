import type { FitResolvedTheme } from './types'

/** Teal 品牌色板（50→950，与 primitive.css 完全一致），用于命中色板时的相邻阶派生。 */
const TEAL_PALETTE = [
  '#f0fdfa',
  '#ccfbf1',
  '#99f6e4',
  '#5eead4',
  '#2dd4bf',
  '#14b8a6',
  '#0d9488',
  '#0f766e',
  '#115e59',
  '#134e4a',
  '#042f2e',
] as const

/** 自定义品牌色派生结果。 */
export interface FitPrimaryPalette {
  /** 归一化后的主色（小写 6 位 hex）。 */
  primary: string
  /** Hover 态主色。 */
  hover: string
  /** Active 态主色。 */
  active: string
  /** 主色之上的前景色（白 / 深墨绿二选一，取对比更高者）。 */
  onPrimary: string
}

/**
 * 归一化 hex 颜色：支持 `#abc` / `#aabbcc` / 缺省 `#` / 大小写混排，
 * 统一输出小写 6 位 `#rrggbb`；非法输入抛错。
 */
export function normalizeHex(input: string): string {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim())
  if (!match) {
    throw new Error(`非法的 hex 颜色：${input}`)
  }
  let hex = match[1]!.toLowerCase()
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('')
  }
  return `#${hex}`
}

function hexToRgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex).slice(1)
  return [
    Number.parseInt(h.slice(0, 2), 16),
    Number.parseInt(h.slice(2, 4), 16),
    Number.parseInt(h.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

/** WCAG 2.x 相对亮度。 */
function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 对比度（1~21），参数顺序无关。 */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [h * 360, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = (((h % 360) + 360) % 360) / 360
  const sn = Math.max(0, Math.min(100, s)) / 100
  const ln = Math.max(0, Math.min(100, l)) / 100
  if (sn === 0) {
    const v = ln * 255
    return rgbToHex(v, v, v)
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn
  const p = 2 * ln - q
  const hue = (t: number) => {
    let tn = t
    if (tn < 0) tn += 1
    if (tn > 1) tn -= 1
    if (tn < 1 / 6) return p + (q - p) * 6 * tn
    if (tn < 1 / 2) return q
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6
    return p
  }
  return rgbToHex(hue(hn + 1 / 3) * 255, hue(hn) * 255, hue(hn - 1 / 3) * 255)
}

/** 按亮度百分点偏移派生新色（钳制在 0~100）。 */
function shiftLightness(hex: string, deltaPoints: number): string {
  const [h, s, l] = hexToHsl(hex)
  return hslToHex(h, s, Math.max(0, Math.min(100, l + deltaPoints)))
}

/**
 * 由自定义品牌主色派生 hover/active/on-primary：
 * - 命中 Teal 色板：取相邻阶（light 加深 +100/+200；dark hover 提亮 -100、active 压深 +100），
 *   与 spec 默认主色派生结果完全一致；
 * - 未命中色板：HSL 亮度偏移（light hover -5pp / active -9pp；dark hover +12pp / active -10pp）；
 * - on-primary 取 `#ffffff` 与 `#102421` 中对比度更高者；若均 <4.5:1 退回纯黑/纯白。
 */
export function derivePrimaryPalette(color: string, mode: FitResolvedTheme): FitPrimaryPalette {
  const primary = normalizeHex(color)
  const index = TEAL_PALETTE.indexOf(primary as (typeof TEAL_PALETTE)[number])
  let hover: string
  let active: string
  if (index >= 0) {
    const last = TEAL_PALETTE.length - 1
    if (mode === 'light') {
      hover = TEAL_PALETTE[Math.min(index + 1, last)]!
      active = TEAL_PALETTE[Math.min(index + 2, last)]!
    } else {
      hover = TEAL_PALETTE[Math.max(index - 1, 0)]!
      active = TEAL_PALETTE[Math.min(index + 1, last)]!
    }
  } else if (mode === 'light') {
    hover = shiftLightness(primary, -5)
    active = shiftLightness(primary, -9)
  } else {
    hover = shiftLightness(primary, 12)
    active = shiftLightness(primary, -10)
  }
  let onPrimary =
    contrastRatio(primary, '#ffffff') >= contrastRatio(primary, '#102421') ? '#ffffff' : '#102421'
  // 中间亮度品牌色可能两个候选都不达标，退回纯黑/纯白保证正文对比度 ≥4.5:1
  if (contrastRatio(primary, onPrimary) < 4.5) {
    onPrimary =
      contrastRatio(primary, '#ffffff') >= contrastRatio(primary, '#000000') ? '#ffffff' : '#000000'
  }
  return { primary, hover, active, onPrimary }
}
