// AI BubbleList 规模基准页面入口：?scenario=100|500|1000（AI 样式依赖 Core 主题变量，两套样式一并加载）。
import '../../../packages/ui/src/style'
import '../../../packages/ai/src/style'
import { setupPage } from './scenarios/page'
import { runBubbleListScale } from './scenarios/bubble-list-scale'

const scenario = new URLSearchParams(window.location.search).get('scenario') ?? '100'
const count = Number(scenario)
if (!Number.isInteger(count) || count <= 0) {
  throw new Error(`非法 BubbleList 消息数：${scenario}`)
}
void setupPage(() => runBubbleListScale(count))
