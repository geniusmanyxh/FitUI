import type { Page } from '@playwright/test'
import { expect, test } from '../../../internal/testing/src/playwright/index'
import {
  FIT_DEMO_PROTOCOL_VERSION,
  FIT_DEMO_SOURCE,
} from '../../../packages/shared/src/demo-protocol'

// D02 交付项 3：postMessage 协议（ADR-003 第 1 节，契约源 packages/shared/src/demo-protocol.ts）。
// 顶层窗口 window.parent === window，故可在页面内 postMessage 模拟父页面命令；
// 事件经 addInitScript 注入的收集器捕获。示例固定用 core/config-provider/basic。

const DEMO = 'core/config-provider/basic'

interface FitEvent {
  type: string
  id: string
  height?: number
  message?: string
}

/** 注入事件收集器：捕获 iframe → 父页面方向的协议事件。 */
async function collectEvents(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __fitEvents: unknown[] }
    w.__fitEvents = []
    window.addEventListener('message', (e) => {
      const d = e.data as { source?: string; type?: string } | null
      if (
        d &&
        d.source === 'fit-demo' &&
        (d.type === 'demo:ready' || d.type === 'demo:resize' || d.type === 'demo:error')
      ) {
        w.__fitEvents.push(d)
      }
    })
  })
}

function getEvents(page: Page): Promise<FitEvent[]> {
  return page.evaluate(() => (window as unknown as { __fitEvents: FitEvent[] }).__fitEvents)
}

function demoURL(origin: string, id: string = DEMO): string {
  return `/demo/${id}?parentOrigin=${encodeURIComponent(origin)}`
}

/** 发送父页面命令（顶层窗口 postMessage 给自身，event.origin 为页面自身 origin）。 */
function postCommand(page: Page, payload: Record<string, unknown>): Promise<void> {
  const message = {
    source: FIT_DEMO_SOURCE,
    version: FIT_DEMO_PROTOCOL_VERSION,
    id: DEMO,
    ...payload,
  }
  return page.evaluate((m) => window.postMessage(m, window.location.origin), message)
}

/** 等待消息队列排空（用于断言"命令被拒绝"这类否定场景）。 */
function flushMessages(page: Page): Promise<void> {
  return page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)))
}

async function waitReady(page: Page): Promise<FitEvent> {
  await expect
    .poll(async () => (await getEvents(page)).find((e) => e.type === 'demo:ready'))
    .toBeTruthy()
  return (await getEvents(page)).find((e) => e.type === 'demo:ready')!
}

test('示例就绪后发送 demo:ready（含 id 与 height）', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin))
  await expect(page.locator('.cp-example').first()).toBeVisible()

  const ready = await waitReady(page)
  expect(ready.id).toBe(DEMO)
  expect(ready.height).toBeGreaterThan(0)
})

test('demo:update-props 作用于示例响应式 props，demo:reset 恢复初始', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin))
  await waitReady(page)

  // basic.vue 未声明 props，注入的 title 经 attrs 落到示例根元素（响应式 v-bind）
  const provider = page.locator('.fit-config-provider').first()
  await postCommand(page, { type: 'demo:update-props', props: { title: '协议注入' } })
  await expect(provider).toHaveAttribute('title', '协议注入')

  await postCommand(page, { type: 'demo:reset' })
  await expect(provider).not.toHaveAttribute('title', '协议注入')
})

test('demo:update-theme 切换明暗主题', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin))
  await waitReady(page)

  await postCommand(page, { type: 'demo:update-theme', theme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')

  await postCommand(page, { type: 'demo:update-theme', theme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('未声明 parentOrigin 时拒绝一切命令且不发送事件', async ({ page }) => {
  await collectEvents(page)
  await page.goto(`/demo/${DEMO}`)
  await expect(page.locator('.cp-example').first()).toBeVisible()

  await postCommand(page, { type: 'demo:update-theme', theme: 'dark' })
  await flushMessages(page)
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  expect(await getEvents(page)).toHaveLength(0)
})

test('来源 origin 与 parentOrigin 不符时拒绝命令', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  // 声明一个与实际页面 origin 不同的来源：页面内 postMessage 的 origin 必然不匹配
  const foreign = origin.replace('localhost', '127.0.0.1')
  await collectEvents(page)
  await page.goto(demoURL(foreign))
  await expect(page.locator('.cp-example').first()).toBeVisible()

  await postCommand(page, { type: 'demo:update-theme', theme: 'dark' })
  await flushMessages(page)
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('source/version/id 不符时拒绝命令', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin))
  await waitReady(page)

  await postCommand(page, { source: 'evil', type: 'demo:update-theme', theme: 'dark' })
  await postCommand(page, { version: 2, type: 'demo:update-theme', theme: 'dark' })
  await postCommand(page, { id: 'core/other/demo', type: 'demo:update-theme', theme: 'dark' })

  // 合法命令作为栅栏：其生效证明前面的非法命令均已被处理且未产生副作用
  await postCommand(page, { type: 'demo:update-props', props: { title: '栅栏' } })
  await expect(page.locator('.fit-config-provider').first()).toHaveAttribute('title', '栅栏')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('内容高度变化经 ResizeObserver 发送 demo:resize', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin))
  const ready = await waitReady(page)

  await page.evaluate(() => {
    const spacer = document.createElement('div')
    spacer.style.height = '1500px'
    document.body.appendChild(spacer)
  })
  await expect
    .poll(async () =>
      (await getEvents(page)).some(
        (e) => e.type === 'demo:resize' && (e.height ?? 0) > ready.height! + 1000,
      ),
    )
    .toBe(true)
})

// 评审 minor#1：非法 parentOrigin（'*' 或不可解析串）规范化为 null，等同未声明——
// 出站静默、入站拒绝，且 postMessage 不得抛 SyntaxError / 形成未处理 Promise 拒绝。
for (const invalid of ['*', 'abc']) {
  test(`非法 parentOrigin=${invalid} 等同未声明：出站静默、入站拒绝、错误态无异常`, async ({
    page,
  }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))
    await page.addInitScript(() => {
      const w = window as unknown as { __fitRejections: string[] }
      w.__fitRejections = []
      window.addEventListener('unhandledrejection', (e) => w.__fitRejections.push(String(e.reason)))
    })
    await collectEvents(page)
    await page.goto(`/demo/${DEMO}?parentOrigin=${encodeURIComponent(invalid)}`)
    await expect(page.locator('.cp-example').first()).toBeVisible()
    await flushMessages(page)
    expect(await getEvents(page)).toHaveLength(0)

    await postCommand(page, { type: 'demo:update-theme', theme: 'dark' })
    await flushMessages(page)
    await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')

    // 未知演示 ID：错误态照常渲染，notifyError 不得再抛形成未处理拒绝
    await page.goto(`/demo/core/missing/basic?parentOrigin=${encodeURIComponent(invalid)}`)
    await expect(page.getByRole('alert')).toContainText('未找到示例')
    await flushMessages(page)
    expect(await getEvents(page)).toHaveLength(0)
    expect(pageErrors).toHaveLength(0)
    expect(
      await page.evaluate(
        () => (window as unknown as { __fitRejections: string[] }).__fitRejections,
      ),
    ).toHaveLength(0)
  })
}

test('未知示例发送 demo:error 并展示错误态', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await collectEvents(page)
  await page.goto(demoURL(origin, 'core/missing/basic'))
  await expect(page.getByRole('alert')).toContainText('未找到示例')

  await expect
    .poll(async () => (await getEvents(page)).find((e) => e.type === 'demo:error'))
    .toBeTruthy()
  const error = (await getEvents(page)).find((e) => e.type === 'demo:error')!
  expect(error.id).toBe('core/missing/basic')
  expect(error.message).toContain('未找到示例')
})
