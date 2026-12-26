// 场景：Button 状态更新 1000 个（计划 13.7）。
// 计时口径：共享 loading ref 翻转 → nextTick 完成（挂载不计入；每次全新挂载保证初态一致）。
import { createVaporApp, nextTick } from 'vue'
import ButtonUpdateGrid from '../components/button-update-grid.vue'
import { buttonLoading } from './state'

export async function runButtonUpdate(): Promise<number> {
  buttonLoading.value = false
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(ButtonUpdateGrid)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  buttonLoading.value = true
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：1000 个按钮必须全部进入 loading 态（防止更新未传播的空转计时）
  const busy = host.querySelectorAll('.fit-button[aria-busy="true"]').length
  if (busy !== 1000) throw new Error(`Button 更新自检失败：aria-busy ${busy} 个（期望 1000）`)
  app.unmount()
  host.remove()
  return elapsed
}
