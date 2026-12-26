import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../internal/testing/src/playwright/index'

// 视觉基准：固定视口（visual-chromium=1440×900）、关动画、等字体、maxDiffPixelRatio=0.002。
// 必须经 /?theme= 导航建立初始主题：stabilizeForVisual 只写 html 属性，
// 而 Provider 的 data-fit-theme 由应用主题状态驱动，仅改 html 无法覆盖组件子树。

test('playground 亮色基准', async ({ page }) => {
  await page.goto('/?theme=light')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'playground-light')
})

test('playground 暗色基准', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'playground-dark')
})

test('明暗基准确为不同渲染结果（差异像素数 > 0）', async ({ page }) => {
  const light = readFileSync(
    fileURLToPath(new URL('./__snapshots__/visual-chromium/playground-light.png', import.meta.url)),
  ).toString('base64')
  const dark = readFileSync(
    fileURLToPath(new URL('./__snapshots__/visual-chromium/playground-dark.png', import.meta.url)),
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

  // 输出差异像素数作为明暗主题真实生效的证据（总像素 1440×900=1296000）
  console.log(`明暗基准差异像素数: ${diffPixels}`)
  expect(diffPixels).toBeGreaterThan(0)
})
