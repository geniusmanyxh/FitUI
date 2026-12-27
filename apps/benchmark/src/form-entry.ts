// Form 100 字段基准页面入口：?scenario=validate|update
import '../../../packages/ui/src/style'
import { setupPage } from './scenarios/page'
import { runFormUpdate, runFormValidate } from './scenarios/form'

const scenario = new URLSearchParams(window.location.search).get('scenario') ?? 'validate'
if (scenario !== 'validate' && scenario !== 'update') {
  throw new Error(`未知 Form 场景：${scenario}`)
}
void setupPage(scenario === 'update' ? runFormUpdate : runFormValidate)
