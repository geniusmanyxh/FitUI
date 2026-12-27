// 场景：Button 首次挂载 1000 个（计划 13.7）。
// 计时口径：mount + nextTick 完成（组件模块加载与数据构造不计入）。
import { createVaporApp, nextTick } from 'vue'
import ButtonGrid from '../components/button-grid.vue'
import { assertCount, assertIncludes } from './assertions'

export async function runButtonMount(): Promise<number> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(ButtonGrid)
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：1000 个按钮必须全部渲染（防止挂载失效时空转计时）
  assertCount(host.querySelectorAll('.fit-button').length, 1000, 'Button 挂载')
  assertIncludes(host.textContent, '按钮 1000', 'Button 挂载')
  app.unmount()
  host.remove()
  return elapsed
}
