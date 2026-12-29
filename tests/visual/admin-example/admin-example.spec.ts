import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../../internal/testing/src/playwright/index'

// C15 订单管理参考应用视觉基准：固定视口（visual-chromium=1440×900）、关动画、等字体、
// maxDiffPixelRatio=0.002。主视图不含动态时间戳；debug 视图含操作日志时间不纳入基准。

const ADMIN_URL = 'http://localhost:' + (process.env.FIT_ADMIN_TEST_PORT ?? 5148)

test.use({ baseURL: ADMIN_URL })

async function openStable(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="admin-table"] .fit-table__row')).toHaveCount(5)
  await expect(page.locator('[data-testid="admin-table"] .fit-loading--cover')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

test('admin-example 亮色基准', async ({ page }) => {
  await openStable(page, 'light')
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'admin-example-light')
})

test('admin-example 暗色基准', async ({ page }) => {
  await openStable(page, 'dark')
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'admin-example-dark')
})

test('admin-example 明暗基准确为不同渲染结果（差异像素数 > 0）', async ({ page }) => {
  const light = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/admin-example-light.png', import.meta.url),
    ),
  ).toString('base64')
  const dark = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/admin-example-dark.png', import.meta.url),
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

  console.log(`admin-example 明暗基准差异像素数: ${diffPixels}`)
  expect(diffPixels).toBeGreaterThan(0)
})
