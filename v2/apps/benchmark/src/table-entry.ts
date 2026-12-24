// C09 Table 基准页面入口：?scenario=render|sort 选择场景，运行器经 window 钩子驱动。
import '../../../packages/ui/src/style'
import { runTableRender } from './scenarios/table-render'
import { runTableSort } from './scenarios/table-sort'

declare global {
  interface Window {
    __FIT_BENCH_RUN__?: () => Promise<number>
    __FIT_BENCH_READY__?: boolean
  }
}

const scenario = new URLSearchParams(window.location.search).get('scenario')
window.__FIT_BENCH_RUN__ = scenario === 'sort' ? runTableSort : runTableRender
window.__FIT_BENCH_READY__ = true
