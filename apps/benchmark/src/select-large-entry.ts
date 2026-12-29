// Select 大列表基准页面入口：?scenario=filter-1000|filter-10000|keyboard-1000|keyboard-10000
import '../../../packages/ui/src/style'
import { setupPage } from './scenarios/page'
import { runSelectFilter, runSelectKeyboard } from './scenarios/select-large'

const scenario = new URLSearchParams(window.location.search).get('scenario') ?? 'filter-1000'
const [mode, countText] = scenario.split('-')
const count = Number(countText)
if (mode !== 'filter' && mode !== 'keyboard') {
  throw new Error(`未知 Select 大列表场景：${scenario}`)
}
if (!Number.isInteger(count) || count <= 0) {
  throw new Error(`非法 Select 选项数：${countText ?? '(空)'}`)
}
void setupPage(mode === 'keyboard' ? () => runSelectKeyboard(count) : () => runSelectFilter(count))
