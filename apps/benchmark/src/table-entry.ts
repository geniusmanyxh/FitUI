// C09 Table 基准页面入口：?scenario=render|sort 选择场景，运行器经 window 钩子驱动。
import '../../../packages/ui/src/style'
import { setupPage } from './scenarios/page'
import { runTableRender } from './scenarios/table-render'
import { runTableSort } from './scenarios/table-sort'

const scenario = new URLSearchParams(window.location.search).get('scenario')
void setupPage(scenario === 'sort' ? runTableSort : runTableRender)
