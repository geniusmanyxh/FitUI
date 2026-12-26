// BubbleList 基准页面入口（AI 样式依赖 Core 主题变量，两套样式一并加载）。
import '../../../packages/ui/src/style'
import '../../../packages/ai/src/style'
import { runBubbleList } from './scenarios/bubble-list'
import { setupPage } from './scenarios/page'

void setupPage(runBubbleList)
