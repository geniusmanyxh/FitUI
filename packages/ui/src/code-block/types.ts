/** 支持的语言：js/ts/html/css 走异步高亮，plaintext 恒为纯文本。 */
export type FitCodeLanguage = 'js' | 'ts' | 'html' | 'css' | 'plaintext'

/** FitCodeBlock 属性（主题随祖先 data-fit-theme，不再提供 theme prop）。 */
export interface FitCodeBlockProps {
  /** 代码原文（复制与渲染均以此为准）。 */
  code?: string
  /** 语言，默认 js。 */
  language?: FitCodeLanguage
  /** 头部标题，默认语言字典（zh-CN：「代码示例」/ en-US：Code example）。 */
  title?: string
  /** 显示行号（新增能力，旧版无行号）。 */
  lineNumbers?: boolean
}
