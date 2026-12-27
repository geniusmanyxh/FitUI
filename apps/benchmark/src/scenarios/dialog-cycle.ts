// 场景：Dialog 挂载与卸载 100 次（计划 13.7）。
// 计时口径：宿主挂载后 100 次开/关循环总耗时（destroyOnClose 使 body 每次真实挂载/卸载；
// FitDialog 根节点为 v-show 常驻，开关语义即组件契约的挂载卸载路径）。
import { createVaporApp, nextTick } from 'vue'
import DialogView from '../components/dialog-view.vue'
import { assertCondition, assertIncludes } from './assertions'
import { dialogOpen } from './state'

export async function runDialogCycle(): Promise<number> {
  dialogOpen.value = false
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(DialogView)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  for (let i = 0; i < 100; i++) {
    dialogOpen.value = true
    await nextTick()
    dialogOpen.value = false
    await nextTick()
  }
  const elapsed = performance.now() - start
  // 负载自检：循环结束处于关闭态（destroyOnClose 下 body 已卸载），
  // 再执行一次计时外开/关探针确认 body 真实挂载与卸载（防止绑定失效空转计时）
  assertCondition(
    document.querySelector('.fit-dialog__body') === null,
    'Dialog 循环结束关闭态 body 卸载',
  )
  dialogOpen.value = true
  await nextTick()
  const body = document.querySelector('.fit-dialog__body')
  assertCondition(body !== null, 'Dialog 打开态 body 挂载')
  assertIncludes(body?.textContent, '确定性对话框内容', 'Dialog 内容')
  dialogOpen.value = false
  await nextTick()
  assertCondition(document.querySelector('.fit-dialog__body') === null, 'Dialog 关闭态 body 卸载')
  app.unmount()
  host.remove()
  return elapsed
}
