import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitProgress from '../progress.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-progress')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitProgress', () => {
  it('默认线形：progressbar 语义、0% 宽度与文本', () => {
    const h = mountVapor(FitProgress)
    const el = root(h.container)
    expect(el.classList.contains('fit-progress--line')).toBe(true)
    expect(el.getAttribute('role')).toBe('progressbar')
    expect(el.getAttribute('aria-valuemin')).toBe('0')
    expect(el.getAttribute('aria-valuemax')).toBe('100')
    expect(el.getAttribute('aria-valuenow')).toBe('0')
    expect(h.container.querySelector('.fit-progress__bar')).not.toBeNull()
    expect(h.container.querySelector('.fit-progress__outer')).not.toBeNull()
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.style.width).toBe('0%')
    expect(h.container.querySelector('.fit-progress__text')?.textContent).toBe('0%')
    h.unmount()
  })

  it('percentage 更新：宽度、aria-valuenow、文本联动', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: 20 } })
    await h.setProps({ percentage: 60 })
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.style.width).toBe('60%')
    expect(root(h.container).getAttribute('aria-valuenow')).toBe('60')
    expect(h.container.querySelector('.fit-progress__text')?.textContent).toBe('60%')
    h.unmount()
  })

  it('percentage 越界钳制到 0-100', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: -10 } })
    expect(root(h.container).getAttribute('aria-valuenow')).toBe('0')
    expect((h.container.querySelector('.fit-progress__inner') as HTMLElement).style.width).toBe(
      '0%',
    )
    await h.setProps({ percentage: 150 })
    expect(root(h.container).getAttribute('aria-valuenow')).toBe('100')
    expect(h.container.querySelector('.fit-progress__text')?.textContent).toBe('100%')
    h.unmount()
  })

  it('showText=false 隐藏文本', () => {
    const h = mountVapor(FitProgress, { props: { percentage: 40, showText: false } })
    expect(h.container.querySelector('.fit-progress__text')).toBeNull()
    h.unmount()
  })

  it('format 自定义格式函数', () => {
    const h = mountVapor(FitProgress, {
      props: { percentage: 40, format: (p: number) => `进度 ${p}/100` },
    })
    expect(h.container.querySelector('.fit-progress__text')?.textContent).toBe('进度 40/100')
    h.unmount()
  })

  it('default 插槽覆盖显示文本', () => {
    const h = mountVapor(FitProgress, {
      props: { percentage: 40 },
      slots: { default: '自定义' },
    })
    const text = h.container.querySelector('.fit-progress__text')
    expect(text?.textContent).toContain('自定义')
    expect(text?.textContent).not.toContain('40%')
    h.unmount()
  })

  it('textInside：文本置于进度条内部', () => {
    const h = mountVapor(FitProgress, { props: { percentage: 50, textInside: true } })
    expect(h.container.querySelector('.fit-progress__text')).toBeNull()
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    const inside = inner.querySelector('.fit-progress__text-inner')
    expect(inside?.textContent).toBe('50%')
    h.unmount()
  })

  it('status 类切换：success/warning/exception', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: 100, status: 'success' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-progress--success')).toBe(true)
    await h.setProps({ status: 'warning' })
    expect(el.classList.contains('fit-progress--warning')).toBe(true)
    await h.setProps({ status: 'exception' })
    expect(el.classList.contains('fit-progress--exception')).toBe(true)
    h.unmount()
  })

  it('color 字符串设置进度条颜色', () => {
    const h = mountVapor(FitProgress, { props: { percentage: 30, color: 'red' } })
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.style.backgroundColor).toBe('red')
    h.unmount()
  })

  it('color 数组按百分比取段', async () => {
    const colors = ['red', 'green', 'blue']
    const h = mountVapor(FitProgress, { props: { percentage: 0, color: colors } })
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.style.backgroundColor).toBe('red')
    await h.setProps({ percentage: 50 })
    expect(inner.style.backgroundColor).toBe('green')
    await h.setProps({ percentage: 100 })
    expect(inner.style.backgroundColor).toBe('blue')
    h.unmount()
  })

  it('backgroundColor 设置轨道色（线形 outer / 环形 track）', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: 30, backgroundColor: 'gray' } })
    const outer = h.container.querySelector('.fit-progress__outer') as HTMLElement
    expect(outer.style.backgroundColor).toBe('gray')
    await h.setProps({ type: 'circle' })
    const track = h.container.querySelector('.fit-progress__track') as SVGPathElement
    expect(track.getAttribute('stroke')).toBe('gray')
    h.unmount()
  })

  it('环形：svg viewBox、宽度、dashoffset 按周长比例', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: 25, type: 'circle' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-progress--circle')).toBe(true)
    const wrap = h.container.querySelector('.fit-progress__circle') as HTMLElement
    expect(wrap.style.width).toBe('126px')
    const svg = wrap.querySelector('svg') as SVGSVGElement
    expect(svg.getAttribute('viewBox')).toBe('0 0 100 100')
    const r = 50 - 6 / 2
    const len = 2 * Math.PI * r
    const path = wrap.querySelector('.fit-progress__path') as SVGPathElement
    expect(path.getAttribute('stroke-dasharray')).toBe(`${len} ${len}`)
    expect(Number(path.getAttribute('stroke-dashoffset'))).toBeCloseTo(len * 0.75, 5)
    await h.setProps({ width: 200 })
    expect(wrap.style.width).toBe('200px')
    // 迁移对照：旧 stroke width 用例（环形轨道 stroke-width 透传）
    await h.setProps({ strokeWidth: 10 })
    const track = wrap.querySelector('.fit-progress__track') as SVGPathElement
    expect(track.getAttribute('stroke-width')).toBe('10')
    h.unmount()
  })

  it('仪表盘：270° 弧，dashoffset 按 0.75 周长比例', () => {
    const h = mountVapor(FitProgress, { props: { percentage: 50, type: 'dashboard' } })
    expect(root(h.container).classList.contains('fit-progress--dashboard')).toBe(true)
    const r = 50 - 6 / 2
    const len = 2 * Math.PI * r * 0.75
    const path = h.container.querySelector('.fit-progress__path') as SVGPathElement
    expect(path.getAttribute('stroke-dasharray')).toBe(`${len} ${len}`)
    expect(Number(path.getAttribute('stroke-dashoffset'))).toBeCloseTo(len * 0.5, 5)
    const d = path.getAttribute('d') as string
    expect(d).toContain('A')
    h.unmount()
  })

  it('indeterminate：无 aria-valuenow，动画类与时长', () => {
    const h = mountVapor(FitProgress, { props: { indeterminate: true, duration: 2000 } })
    expect(root(h.container).getAttribute('aria-valuenow')).toBeNull()
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.classList.contains('is-indeterminate')).toBe(true)
    expect(inner.style.animationDuration).toBe('2000ms')
    h.unmount()
  })

  it('striped / stripedFlow 类', async () => {
    const h = mountVapor(FitProgress, { props: { percentage: 40, striped: true } })
    const inner = h.container.querySelector('.fit-progress__inner') as HTMLElement
    expect(inner.classList.contains('is-striped')).toBe(true)
    expect(inner.classList.contains('is-striped-flow')).toBe(false)
    await h.setProps({ stripedFlow: true })
    expect(inner.classList.contains('is-striped-flow')).toBe(true)
    h.unmount()
  })

  it('aria-label：默认「进度」，ariaLabel 可自定义，aria-labelledby 透传', () => {
    const h = mountVapor(FitProgress)
    expect(root(h.container).getAttribute('aria-label')).toBe('进度')
    h.unmount()
    const h2 = mountVapor(FitProgress, { props: { ariaLabel: '上传进度' } })
    expect(root(h2.container).getAttribute('aria-label')).toBe('上传进度')
    h2.unmount()
    const h3 = mountVapor(FitProgress, { attrs: { 'aria-labelledby': 'ext-label' } })
    expect(root(h3.container).getAttribute('aria-labelledby')).toBe('ext-label')
    h3.unmount()
  })

  it('click 事件携带原生 MouseEvent', () => {
    const h = mountVapor(FitProgress, { props: { percentage: 10 } })
    root(h.container).click()
    const events = h.emitted().click
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })
})
