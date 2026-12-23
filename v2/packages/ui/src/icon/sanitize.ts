/**
 * SVG 片段白名单清洗（计划 6.5 安全约定）：
 * 仅保留几何/描边元素与属性，剔除脚本、事件处理器、外链等一切可执行内容。
 */

const ALLOWED_ELEMENTS = new Set([
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'g',
])

const ALLOWED_ATTRIBUTES = new Set([
  'd',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'cx',
  'cy',
  'r',
  'x',
  'y',
  'width',
  'height',
  'rx',
  'ry',
  'points',
  'x1',
  'y1',
  'x2',
  'y2',
  'transform',
  'opacity',
  'fill-rule',
  'clip-rule',
  'stroke-dasharray',
  'stroke-dashoffset',
])

function cleanElement(el: Element): void {
  // Array.from 快照 live 集合，避免遍历中移除导致漏检
  for (const attr of Array.from(el.attributes)) {
    if (!ALLOWED_ATTRIBUTES.has(attr.name)) {
      el.removeAttribute(attr.name)
    }
  }
  for (const child of Array.from(el.children)) {
    if (!ALLOWED_ELEMENTS.has(child.tagName.toLowerCase())) {
      child.remove()
    } else {
      cleanElement(child)
    }
  }
}

/** 解析并清洗 SVG body 为可安全插入的元素列表；非法标记返回空列表并告警。 */
export function sanitizeSvgBody(body: string): Element[] {
  const doc = new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`,
    'image/svg+xml',
  )
  if (doc.querySelector('parsererror')) {
    console.warn('[FitIcon] 图标 body 不是合法 SVG 标记，已忽略。')
    return []
  }
  const nodes: Element[] = []
  for (const child of Array.from(doc.documentElement.children)) {
    if (!ALLOWED_ELEMENTS.has(child.tagName.toLowerCase())) continue
    cleanElement(child)
    nodes.push(child)
  }
  return nodes
}
