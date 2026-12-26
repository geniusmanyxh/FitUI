// 场景：Button 首次挂载 1000 个（计划 13.7）。
// 计时口径：mount + nextTick 完成（组件模块加载与数据构造不计入）。
import { createVaporApp, nextTick } from 'vue'
import ButtonGrid from '../components/button-grid.vue'

export async function runButtonMount(): Promise<number> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(ButtonGrid)
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  app.unmount()
  host.remove()
  return elapsed
}
