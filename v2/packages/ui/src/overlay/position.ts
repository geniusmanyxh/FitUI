// 浮层定位纯函数（ADR-005 第 2 节配套，Lead 预批准冻结接口，C11 Select 复用）：
// 不读 DOM、无副作用；主侧溢出且对侧空间更大 → flip（保留 start/end 对齐），
// 交叉轴溢出 → shift 夹取进视口（padding 4）。z-index/监听接线归各组件。

/** 12 个弹出方位：主侧 × 对齐（无后缀 = 居中）。 */
export type FitPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end'

/** 锚元素矩形（视口坐标，取自 getBoundingClientRect）。 */
export interface FitAnchorRect {
  left: number
  top: number
  width: number
  height: number
}

/** 浮层测量尺寸。 */
export interface FitFloatingSize {
  width: number
  height: number
}

/** 视口尺寸。 */
export interface FitViewport {
  width: number
  height: number
}

/** 定位结果：视口坐标 + 实际生效方位（flip 后可能与请求不同）。 */
export interface FitPositionResult {
  x: number
  y: number
  placement: FitPlacement
}

/** 定位可选配置。 */
export interface FitPositionOptions {
  /**
   * 是否按视口适配（主侧溢出 flip + 坐标夹取进视口 padding 4），默认 true（保持原契约）。
   * inline（teleport=false）文档流定位传 false：浮层相对锚定位、随文档滚动，与视口无关，
   * 跳过 flip 与夹取，保证锚在折叠线下方时相对坐标仍为小量（浮层紧贴触发器）且不随滚动抖动。
   */
  clampToViewport?: boolean
}

type Side = 'top' | 'bottom' | 'left' | 'right'
type Align = '' | '-start' | '-end'

const OPPOSITE: Record<Side, Side> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
}

// shift 夹取时与视口边缘保留的最小间距
const VIEWPORT_PADDING = 4

/** 主侧坐标（含 offset 间距）。 */
function mainAxis(side: Side, anchor: FitAnchorRect, floating: FitFloatingSize, offset: number) {
  switch (side) {
    case 'top':
      return anchor.top - floating.height - offset
    case 'bottom':
      return anchor.top + anchor.height + offset
    case 'left':
      return anchor.left - floating.width - offset
    case 'right':
      return anchor.left + anchor.width + offset
  }
}

/** 交叉轴坐标（按对齐方式）。 */
function crossAxis(
  side: Side,
  align: Align,
  anchor: FitAnchorRect,
  floating: FitFloatingSize,
): number {
  const horizontal = side === 'top' || side === 'bottom'
  const anchorStart = horizontal ? anchor.left : anchor.top
  const anchorSize = horizontal ? anchor.width : anchor.height
  const floatingSize = horizontal ? floating.width : floating.height
  if (align === '-start') return anchorStart
  if (align === '-end') return anchorStart + anchorSize - floatingSize
  return anchorStart + (anchorSize - floatingSize) / 2
}

/** 主侧可用空间（扣除 offset）。 */
function availableSpace(side: Side, anchor: FitAnchorRect, viewport: FitViewport, offset: number) {
  switch (side) {
    case 'top':
      return anchor.top - offset
    case 'bottom':
      return viewport.height - anchor.top - anchor.height - offset
    case 'left':
      return anchor.left - offset
    case 'right':
      return viewport.width - anchor.left - anchor.width - offset
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max))
}

/**
 * 计算浮层视口坐标：默认 offset 8；主侧溢出且对侧空间更大时翻转主侧（保留对齐），
 * 随后把坐标夹取进视口（padding 4）。返回实际生效 placement。
 * options.clampToViewport=false 跳过视口适配（不 flip、不夹取），供 inline 文档流相对锚定位。
 */
export function computePosition(
  anchorRect: FitAnchorRect,
  floatingSize: FitFloatingSize,
  placement: FitPlacement,
  viewport: FitViewport,
  offset = 8,
  options: FitPositionOptions = {},
): FitPositionResult {
  const { clampToViewport = true } = options
  const [rawSide, alignSuffix] = placement.split('-') as [Side, string?]
  let side = rawSide
  const align = (alignSuffix ? `-${alignSuffix}` : '') as Align

  const horizontal = side === 'top' || side === 'bottom'
  if (clampToViewport) {
    const mainSize = horizontal ? floatingSize.height : floatingSize.width
    const viewportSize = horizontal ? viewport.height : viewport.width
    const main = mainAxis(side, anchorRect, floatingSize, offset)
    const overflows = main < 0 || main + mainSize > viewportSize
    if (
      overflows &&
      availableSpace(OPPOSITE[side], anchorRect, viewport, offset) >
        availableSpace(side, anchorRect, viewport, offset)
    ) {
      side = OPPOSITE[side]
    }
  }

  const mainCoord = mainAxis(side, anchorRect, floatingSize, offset)
  const crossCoord = crossAxis(side, align, anchorRect, floatingSize)
  const x = horizontal ? crossCoord : mainCoord
  const y = horizontal ? mainCoord : crossCoord
  return {
    x: clampToViewport
      ? clamp(x, VIEWPORT_PADDING, viewport.width - floatingSize.width - VIEWPORT_PADDING)
      : x,
    y: clampToViewport
      ? clamp(y, VIEWPORT_PADDING, viewport.height - floatingSize.height - VIEWPORT_PADDING)
      : y,
    placement: `${side}${align}` as FitPlacement,
  }
}
