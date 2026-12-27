// AI Markdown 流式基准页面入口（AI 样式依赖 Core 主题变量，两套样式一并加载）。
import '../../../packages/ui/src/style'
import '../../../packages/ai/src/style'
import { setupPage } from './scenarios/page'
import { runMarkdownStreaming } from './scenarios/markdown'

void setupPage(runMarkdownStreaming)
