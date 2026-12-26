import { describe, expect, it } from 'vitest'
import { computePosition } from '../position'
import type { FitAnchorRect, FitFloatingSize, FitViewport } from '../position'

// 纯函数定位工具（Lead 预批准冻结接口，C11 Select 复用）：
// 主侧空间不足且对侧更大 → flip（保留 start/end 对齐）；交叉轴溢出 → shift 夹取进视口（padding 4）。
const viewport: FitViewport = { width: 1000, height: 800 }
const anchor: FitAnchorRect = { left: 400, top: 300, width: 100, height: 50 }
const floating: FitFloatingSize = { width: 120, height: 40 }

describe('computePosition', () => {
  it('四主侧居中对齐：默认 offset 8', () => {
    expect(computePosition(anchor, floating, 'top', viewport)).toEqual({
      x: 390,
      y: 252,
      placement: 'top',
    })
    expect(computePosition(anchor, floating, 'bottom', viewport)).toEqual({
      x: 390,
      y: 358,
      placement: 'bottom',
    })
    expect(computePosition(anchor, floating, 'left', viewport)).toEqual({
      x: 272,
      y: 305,
      placement: 'left',
    })
    expect(computePosition(anchor, floating, 'right', viewport)).toEqual({
      x: 508,
      y: 305,
      placement: 'right',
    })
  })

  it('start/end 对齐：top/bottom 沿 x 轴、left/right 沿 y 轴', () => {
    expect(computePosition(anchor, floating, 'top-start', viewport)).toMatchObject({ x: 400 })
    expect(computePosition(anchor, floating, 'top-end', viewport)).toMatchObject({ x: 380 })
    expect(computePosition(anchor, floating, 'bottom-start', viewport)).toMatchObject({ x: 400 })
    expect(computePosition(anchor, floating, 'bottom-end', viewport)).toMatchObject({ x: 380 })
    expect(computePosition(anchor, floating, 'left-start', viewport)).toMatchObject({ y: 300 })
    expect(computePosition(anchor, floating, 'left-end', viewport)).toMatchObject({ y: 310 })
    expect(computePosition(anchor, floating, 'right-start', viewport)).toMatchObject({ y: 300 })
    expect(computePosition(anchor, floating, 'right-end', viewport)).toMatchObject({ y: 310 })
  })

  it('自定义 offset 生效', () => {
    expect(computePosition(anchor, floating, 'top', viewport, 20)).toMatchObject({ y: 240 })
    expect(computePosition(anchor, floating, 'right', viewport, 20)).toMatchObject({ x: 520 })
  })

  it('主轴溢出且对侧空间更大：flip 主侧并保留对齐', () => {
    const nearTop: FitAnchorRect = { left: 400, top: 10, width: 100, height: 50 }
    expect(computePosition(nearTop, floating, 'top', viewport)).toEqual({
      x: 390,
      y: 68,
      placement: 'bottom',
    })
    expect(computePosition(nearTop, floating, 'top-end', viewport)).toEqual({
      x: 380,
      y: 68,
      placement: 'bottom-end',
    })
    const nearBottom: FitAnchorRect = { left: 400, top: 740, width: 100, height: 50 }
    expect(computePosition(nearBottom, floating, 'bottom', viewport)).toEqual({
      x: 390,
      y: 692,
      placement: 'top',
    })
    const nearLeft: FitAnchorRect = { left: 10, top: 300, width: 100, height: 50 }
    expect(computePosition(nearLeft, floating, 'left', viewport)).toEqual({
      x: 118,
      y: 305,
      placement: 'right',
    })
    expect(computePosition(nearLeft, floating, 'left-end', viewport)).toEqual({
      x: 118,
      y: 310,
      placement: 'right-end',
    })
    const nearRight: FitAnchorRect = { left: 880, top: 300, width: 100, height: 50 }
    expect(computePosition(nearRight, floating, 'right', viewport)).toEqual({
      x: 752,
      y: 305,
      placement: 'left',
    })
  })

  it('对侧空间不更大：保留原主侧并夹取进视口', () => {
    // 视口高 100，锚上下空间相等（各 32）：不 flip，y 夹取到 padding 4
    const smallViewport: FitViewport = { width: 1000, height: 100 }
    const mid: FitAnchorRect = { left: 400, top: 40, width: 100, height: 20 }
    const tall: FitFloatingSize = { width: 120, height: 60 }
    expect(computePosition(mid, tall, 'top', smallViewport)).toEqual({
      x: 390,
      y: 4,
      placement: 'top',
    })
    // 上侧空间 52 > 下侧 12：仍保留 top
    const lower: FitAnchorRect = { left: 400, top: 60, width: 100, height: 20 }
    expect(computePosition(lower, tall, 'top', smallViewport)).toEqual({
      x: 390,
      y: 4,
      placement: 'top',
    })
  })

  it('clampToViewport=false：跳过 flip 与视口夹取（inline 文档流定位，坐标不受视口约束）', () => {
    // 整页画廊缺陷场景：锚在折叠线下方（top 9081 远超视口高 900）
    const belowFold: FitAnchorRect = { left: 400, top: 9081, width: 100, height: 50 }
    const smallViewport: FitViewport = { width: 1440, height: 900 }
    // bottom 不因视口溢出 flip 回 top：y 保持锚下方原始坐标
    expect(
      computePosition(belowFold, floating, 'bottom', smallViewport, 8, { clampToViewport: false }),
    ).toEqual({ x: 390, y: 9139, placement: 'bottom' })
    // top 不被夹取进视口：y 保持锚上方原始坐标
    expect(
      computePosition(belowFold, floating, 'top', smallViewport, 8, { clampToViewport: false }),
    ).toEqual({ x: 390, y: 9033, placement: 'top' })
    // 贴边锚也不 shift：交叉轴保持原始对齐坐标（可为负）
    const atEdge: FitAnchorRect = { left: 0, top: 9081, width: 50, height: 50 }
    expect(
      computePosition(atEdge, floating, 'top', smallViewport, 8, { clampToViewport: false }),
    ).toEqual({ x: -35, y: 9033, placement: 'top' })
    // 显式 true 与默认契约一致：仍 flip + 夹取
    const nearTop: FitAnchorRect = { left: 400, top: 10, width: 100, height: 50 }
    expect(
      computePosition(nearTop, floating, 'top', viewport, 8, { clampToViewport: true }),
    ).toEqual(computePosition(nearTop, floating, 'top', viewport))
  })

  it('交叉轴溢出：shift 夹取进视口（padding 4），主侧不变', () => {
    const atLeft: FitAnchorRect = { left: 0, top: 300, width: 50, height: 50 }
    expect(computePosition(atLeft, floating, 'top', viewport)).toEqual({
      x: 4,
      y: 252,
      placement: 'top',
    })
    const atRight: FitAnchorRect = { left: 950, top: 300, width: 50, height: 50 }
    expect(computePosition(atRight, floating, 'bottom', viewport)).toEqual({
      x: 876,
      y: 358,
      placement: 'bottom',
    })
    const atTop: FitAnchorRect = { left: 400, top: 0, width: 100, height: 20 }
    expect(computePosition(atTop, floating, 'right', viewport)).toEqual({
      x: 508,
      y: 4,
      placement: 'right',
    })
    const atBottom: FitAnchorRect = { left: 400, top: 790, width: 100, height: 10 }
    expect(computePosition(atBottom, floating, 'left', viewport)).toEqual({
      x: 272,
      y: 756,
      placement: 'left',
    })
  })
})
