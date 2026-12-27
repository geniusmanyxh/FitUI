// E03 专项场景：Select 大列表（1000 / 10000 项筛选与键盘导航）。
// 计时口径：筛选为输入查询触发过滤 + nextTick（打开下拉不计入）；
// 键盘导航为 ArrowDown 打开 + 50 次 ArrowDown 逐次 nextTick（挂载不计入）。
import { createVaporApp, nextTick } from 'vue'
import { FitSelect } from '../../../../packages/ui/src/select/index'
import type { FitSelectOption } from '../../../../packages/ui/src/select/types'
import { assertCondition, assertCount, assertIncludes } from './assertions'
import { makeSelectOptions } from './data'

const optionCache = new Map<number, FitSelectOption[]>()

function optionsFor(count: number): FitSelectOption[] {
  let options = optionCache.get(count)
  if (!options) {
    options = makeSelectOptions(count)
    optionCache.set(count, options)
  }
  return options
}

function pressKey(target: HTMLElement, key: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function listboxFor(input: HTMLElement): HTMLElement | null {
  const listboxId = input.getAttribute('aria-controls')
  return listboxId ? document.getElementById(listboxId) : null
}

async function mountSelect(count: number): Promise<{
  host: HTMLElement
  input: HTMLInputElement
  app: ReturnType<typeof createVaporApp>
}> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitSelect, {
    options: optionsFor(count),
    filterable: true,
    modelValue: '',
    label: `Select 大列表 ${count}`,
  })
  app.mount(host)
  await nextTick()
  const input = host.querySelector<HTMLInputElement>('input.fit-select__input')
  if (!input) throw new Error('未找到 Select 搜索输入框')
  return { host, input, app }
}

export async function runSelectFilter(count: number): Promise<number> {
  const { host, input, app } = await mountSelect(count)
  // 打开下拉（不计入筛选计时）
  pressKey(input, 'ArrowDown')
  await nextTick()
  const query = '选项 99'
  const expected = optionsFor(count).filter((option) => option.label.includes(query)).length
  const start = performance.now()
  input.value = query
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  const elapsed = performance.now() - start
  const listbox = listboxFor(input)
  const rendered = listbox ? [...listbox.querySelectorAll('.fit-select__option')] : []
  assertCount(rendered.length, expected, `Select 筛选(${count}) 选项数`)
  assertIncludes(rendered[0]?.textContent, '选项 99', `Select 筛选(${count}) 首项`)
  assertCondition(
    host.querySelector('.fit-select')?.classList.contains('is-open') === true,
    `Select 筛选(${count}) 下拉保持打开`,
  )
  app.unmount()
  host.remove()
  return elapsed
}

export async function runSelectKeyboard(count: number): Promise<number> {
  const { host, input, app } = await mountSelect(count)
  const start = performance.now()
  pressKey(input, 'ArrowDown')
  await nextTick()
  for (let i = 0; i < 50; i++) {
    pressKey(input, 'ArrowDown')
    await nextTick()
  }
  const elapsed = performance.now() - start
  const listbox = listboxFor(input)
  assertCondition(listbox !== null, `Select 键盘(${count}) 列表渲染`)
  assertCount(
    listbox?.querySelectorAll('.fit-select__option').length ?? 0,
    count,
    `Select 键盘(${count}) 选项数`,
  )
  const activeId = input.getAttribute('aria-activedescendant')
  const active = activeId ? document.getElementById(activeId) : null
  assertCondition(active !== null, `Select 键盘(${count}) 活动项`)
  assertIncludes(active?.textContent, '选项 51', `Select 键盘(${count}) 活动项文本`)
  app.unmount()
  host.remove()
  return elapsed
}
