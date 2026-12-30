import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../../internal/testing/src/playwright/index'

// A09 AI 工作台参考应用视觉基准：固定视口（visual-chromium=1440×900）、关动画、等字体、
// 等待 shiki 代码高亮与消息列表落底后截图，maxDiffPixelRatio=0.002。
// 默认会话内容来自固定种子，不含动态时间戳。

const APP_URL = 'http://localhost:' + (process.env.FIT_AI_WORKSPACE_TEST_PORT ?? 5163)

test.use({ baseURL: APP_URL })

async function openStable(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="aiw-app"]')).toBeVisible()
  await expect(page.locator('.fit-ai-bubble-list__item')).toHaveCount(4)
  await expect(page.locator('.fit-ai-markdown__token--keyword').first()).toBeVisible({
    timeout: 15_000,
  })
  await expect
    .poll(async () =>
      page
        .locator('.fit-ai-bubble-list__scroll')
        .evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight),
    )
    .toBeLessThanOrEqual(24)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

test('ai-workspace-example 亮色基准', async ({ page }) => {
  await openStable(page, 'light')
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'ai-workspace-example-light')
})

test('ai-workspace-example 暗色基准', async ({ page }) => {
  await openStable(page, 'dark')
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'ai-workspace-example-dark')
})

test('ai-workspace-example 明暗基准确为不同渲染结果（差异像素数 > 0）', async ({ page }) => {
  const light = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/ai-workspace-example-light.png', import.meta.url),
    ),
  ).toString('base64')
  const dark = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/ai-workspace-example-dark.png', import.meta.url),
    ),
  ).toString('base64')

  const diffPixels = await page.evaluate(
    async ([lightB64, darkB64]) => {
      async function loadPixels(b64: string): Promise<Uint8ClampedArray> {
        const img = new Image()
        img.src = `data:image/png;base64,${b64}`
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data
      }
      const [a, b] = await Promise.all([loadPixels(lightB64!), loadPixels(darkB64!)])
      if (a.length !== b.length) return -1
      let diff = 0
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) diff++
      }
      return diff
    },
    [light, dark],
  )

  console.log(`ai-workspace-example 明暗基准差异像素数: ${diffPixels}`)
  expect(diffPixels).toBeGreaterThan(0)
})
