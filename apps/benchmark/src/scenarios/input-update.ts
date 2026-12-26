// 场景：Input 受控更新 500 个（计划 13.7）。
// 计时口径：共享 modelValue ref 赋值 → nextTick 完成（挂载不计入；每次全新挂载保证初值一致）。
import { createVaporApp, nextTick } from 'vue'
import InputGrid from '../components/input-grid.vue'
import { inputValue } from './state'

export async function runInputUpdate(): Promise<number> {
  inputValue.value = ''
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(InputGrid)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  inputValue.value = '受控更新基准值'
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：500 个输入框必须全部反映受控新值
  const inputs = [...host.querySelectorAll('input')]
  if (inputs.length !== 500 || inputs.some((el) => el.value !== '受控更新基准值')) {
    throw new Error(`Input 更新自检失败：${inputs.length} 个输入框未全部受控更新`)
  }
  app.unmount()
  host.remove()
  return elapsed
}
