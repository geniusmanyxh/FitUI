// Table 批量操作基准页面入口：?scenario=select|select-all|refresh|cross-page
import '../../../packages/ui/src/style'
import { setupPage } from './scenarios/page'
import {
  runTableBatchCrossPage,
  runTableBatchRefresh,
  runTableBatchSelect,
  runTableBatchSelectAll,
} from './scenarios/table-batch'

const scenario = new URLSearchParams(window.location.search).get('scenario') ?? 'select'
const runners: Record<string, () => Promise<number>> = {
  select: runTableBatchSelect,
  'select-all': runTableBatchSelectAll,
  refresh: runTableBatchRefresh,
  'cross-page': runTableBatchCrossPage,
}
const run = runners[scenario]
if (!run) throw new Error(`未知 Table 批量操作场景：${scenario}`)
void setupPage(run)
