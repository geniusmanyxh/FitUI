// 1.x 对照页面入口：?scenario=<id> 选择场景（id 与 v2 一致，run.mjs --legacy 驱动）。
// 样式消费 dist/es/fitui.css 全量产物（1.x 无按需样式出口，体积口径差异在报告披露）。
import '@legacy-style'
import { setupPage } from './page'
import {
  runButtonMount,
  runButtonUpdate,
  runDialogCycle,
  runInputUpdate,
  runTableRender,
  runTableSort,
} from './scenarios'

const runners = {
  'button-mount': runButtonMount,
  'button-update': runButtonUpdate,
  'input-update': runInputUpdate,
  'table-render': runTableRender,
  'table-sort': runTableSort,
  'dialog-cycle': runDialogCycle,
}

const scenario = new URLSearchParams(window.location.search).get('scenario')
const run = runners[scenario ?? '']
if (!run) throw new Error(`未知 legacy 场景：${scenario}`)
void setupPage(run)
