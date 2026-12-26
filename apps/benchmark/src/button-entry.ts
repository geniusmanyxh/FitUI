// Button 基准页面入口：?scenario=mount|update 选择场景，运行器经 window 钩子驱动。
import '../../../packages/ui/src/style'
import { runButtonMount } from './scenarios/button-mount'
import { runButtonUpdate } from './scenarios/button-update'
import { setupPage } from './scenarios/page'

const scenario = new URLSearchParams(window.location.search).get('scenario')
void setupPage(scenario === 'update' ? runButtonUpdate : runButtonMount)
