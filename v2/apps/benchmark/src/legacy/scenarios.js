// 1.x 对照六场景：与 v2 同名场景同负载、同计时口径（mount/更新 → nextTick 完成）。
// 差异披露：1.x 为 VDOM createApp + h 渲染函数（无 vapor）；FModal 走 Teleport 到 body，
// destroyOnClose 下整个 wrapper 随开关真实挂载/卸载（v2 FitDialog 根节点 v-show 常驻）。
import { createApp, h, nextTick } from 'vue'
import FButton from '@legacy-src/FButton/index2.js'
import FInput from '@legacy-src/FInput/index2.js'
import FModal from '@legacy-src/FModal/index2.js'
import FTable from '@legacy-src/FTable/index2.js'
import { makeColumns, makeRows } from './data'
import { buttonLoading, dialogOpen, inputValue } from './state'

const buttonItems = Array.from({ length: 1000 }, (_, i) => i + 1)
const inputItems = Array.from({ length: 500 }, (_, i) => i + 1)
const columns = makeColumns(10)
const sortColumns = makeColumns(10, 'c3')
const rows = makeRows(1000, 10)

function mountApp(render) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render })
  return { app, host }
}

function teardown(app, host) {
  app.unmount()
  host.remove()
}

export async function runButtonMount() {
  const { app, host } = mountApp(() =>
    buttonItems.map((i) => h(FButton, { key: i }, () => `按钮 ${i}`)),
  )
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  const count = host.querySelectorAll('.f-button').length
  if (count !== 1000) throw new Error(`1.x Button 挂载自检失败：${count} 个（期望 1000）`)
  teardown(app, host)
  return elapsed
}

export async function runButtonUpdate() {
  buttonLoading.value = false
  const { app, host } = mountApp(() =>
    buttonItems.map((i) => h(FButton, { key: i, loading: buttonLoading.value }, () => `按钮 ${i}`)),
  )
  app.mount(host)
  await nextTick()
  const start = performance.now()
  buttonLoading.value = true
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：1.x loading 态以 is-loading 类表达（无 aria-busy），1000 个必须全部进入
  const loading = host.querySelectorAll('.f-button.is-loading').length
  if (loading !== 1000)
    throw new Error(`1.x Button 更新自检失败：is-loading ${loading} 个（期望 1000）`)
  teardown(app, host)
  return elapsed
}

export async function runInputUpdate() {
  inputValue.value = ''
  const { app, host } = mountApp(() =>
    inputItems.map((i) =>
      h(FInput, {
        key: i,
        modelValue: inputValue.value,
        'onUpdate:modelValue': (value) => {
          inputValue.value = value
        },
      }),
    ),
  )
  app.mount(host)
  await nextTick()
  const start = performance.now()
  inputValue.value = '受控更新基准值'
  await nextTick()
  const elapsed = performance.now() - start
  const inputs = [...host.querySelectorAll('input')]
  if (inputs.length !== 500 || inputs.some((el) => el.value !== '受控更新基准值')) {
    throw new Error(`1.x Input 更新自检失败：${inputs.length} 个输入框未全部受控更新`)
  }
  teardown(app, host)
  return elapsed
}

export async function runTableRender() {
  const { app, host } = mountApp(() => h(FTable, { data: rows, columns, rowKey: 'id' }))
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  const bodyRows = host.querySelectorAll('.f-table__body tbody tr').length
  if (bodyRows !== 1000) throw new Error(`1.x Table 渲染自检失败：${bodyRows} 行（期望 1000）`)
  teardown(app, host)
  return elapsed
}

export async function runTableSort() {
  const { app, host } = mountApp(() =>
    h(FTable, { data: rows, columns: sortColumns, rowKey: 'id' }),
  )
  app.mount(host)
  await nextTick()
  // 1.x 排序触发器为可排序表头 th（v2 为表头内 button，语义等价：点击 → 内部排序 → 重渲染）
  const trigger = host.querySelector('th.f-table__header-cell--sortable')
  if (!trigger) throw new Error('1.x 未找到可排序表头')
  const start = performance.now()
  trigger.click()
  await nextTick()
  const elapsed = performance.now() - start
  if (!host.querySelector('.f-table__sort-icon--asc')) {
    throw new Error('1.x Table 排序自检失败：未进入升序态')
  }
  teardown(app, host)
  return elapsed
}

export async function runDialogCycle() {
  dialogOpen.value = false
  const { app, host } = mountApp(() =>
    h(
      FModal,
      {
        modelValue: dialogOpen.value,
        'onUpdate:modelValue': (value) => {
          dialogOpen.value = value
        },
        title: '基准对话框',
        destroyOnClose: true,
      },
      () => h('p', '确定性对话框内容：性能基准挂载卸载循环。'),
    ),
  )
  app.mount(host)
  await nextTick()
  const start = performance.now()
  for (let i = 0; i < 100; i++) {
    dialogOpen.value = true
    await nextTick()
    // 首轮自检：Teleport 到 body 的弹窗内容必须真实挂载（防止空转计时）
    if (i === 0 && !document.querySelector('.modal_body')) {
      throw new Error('1.x Dialog 自检失败：打开后 body 未挂载')
    }
    dialogOpen.value = false
    await nextTick()
  }
  const elapsed = performance.now() - start
  if (document.querySelector('.modal_wrapper')) {
    throw new Error('1.x Dialog 自检失败：关闭后 wrapper 未卸载')
  }
  teardown(app, host)
  return elapsed
}
