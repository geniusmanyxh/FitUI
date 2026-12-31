import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../../internal/testing/src/playwright/index'

// R05 迁移参考应用视觉基准：固定视口（visual-chromium=1440×900）、关动画、等字体、
// 默认状态（种子资料 + 6 位成员，无动态日志时间），maxDiffPixelRatio=0.002。

const APP_URL = 'http://localhost:' + (process.env.FIT_MIGRATION_TEST_PORT ?? 5153)

test.use({ baseURL: APP_URL })

async function openStable(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-team-table"] .fit-table__row')).toHaveCount(6)
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 6 位成员')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

test('migration-example 亮色基准', async ({ page }) => {
  await openStable(page, 'light')
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'migration-example-light')
})

test('migration-example 暗色基准', async ({ page }) => {
  await openStable(page, 'dark')
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'migration-example-dark')
})

test('migration-example 明暗基准确为不同渲染结果（差异像素数 > 0）', async ({ page }) => {
  const light = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/migration-example-light.png', import.meta.url),
    ),
  ).toString('base64')
  const dark = readFileSync(
    fileURLToPath(
      new URL('../__snapshots__/visual-chromium/migration-example-dark.png', import.meta.url),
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

  console.log(`migration-example 明暗基准差异像素数: ${diffPixels}`)
  expect(diffPixels).toBeGreaterThan(0)
})
