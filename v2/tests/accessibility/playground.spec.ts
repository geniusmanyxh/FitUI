import { expect, expectAccessible, test } from '../../internal/testing/src/playwright/index'
import { meetsContrast } from '../../internal/testing/src/contrast'

// 无障碍：axe-core 断言（禁未处理 serious/critical）+ 真实渲染对比度辅助。

test('playground 无 serious/critical 无障碍违规', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await expectAccessible(page)
})

test('playground 标题与背景对比度满足 WCAG AA', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()

  const { fg, bg } = await page.evaluate(() => {
    const heading = document.querySelector('h1') as HTMLElement
    const fg = getComputedStyle(heading).color
    let el: HTMLElement | null = heading
    let bg = 'rgba(0, 0, 0, 0)'
    while (el) {
      const c = getComputedStyle(el).backgroundColor
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
        bg = c
        break
      }
      el = el.parentElement
    }
    if (bg === 'rgba(0, 0, 0, 0)') bg = 'rgb(255, 255, 255)'
    return { fg, bg }
  })

  expect(meetsContrast(fg, bg, 'text')).toBe(true)
})
