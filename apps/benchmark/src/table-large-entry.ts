// Table 大数据基准页面入口：?scenario=render-1000|render-5000|render-10000|sort-1000|sort-5000|sort-10000
import '../../../packages/ui/src/style'
import { setupPage } from './scenarios/page'
import { runTableLargeRender, runTableLargeSort } from './scenarios/table-large'

const scenario = new URLSearchParams(window.location.search).get('scenario') ?? 'render-1000'
const [mode, scaleText] = scenario.split('-')
const rowCount = Number(scaleText)
if (mode !== 'render' && mode !== 'sort') {
  throw new Error(`未知 Table 大数据场景：${scenario}`)
}
if (!Number.isInteger(rowCount) || rowCount <= 0) {
  throw new Error(`非法 Table 大数据行数：${scaleText ?? '(空)'}`)
}
void setupPage(
  mode === 'sort' ? () => runTableLargeSort(rowCount) : () => runTableLargeRender(rowCount),
)
