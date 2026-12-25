/**
 * FitCodeBlock — 代码块。
 * 多语言轻量高亮（自研 tokenizer 动态 import 异步按需，首屏纯文本降级）、
 * 行号、复制按钮（可访问名称 + role=status 反馈）；主题随 data-fit-theme。
 */
import './style/index.css'

export { default as FitCodeBlock } from './code-block.vue'
export type { FitCodeBlockProps, FitCodeLanguage } from './types'
