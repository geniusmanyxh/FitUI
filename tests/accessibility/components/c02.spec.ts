import { expect, expectAccessible, test } from '../../../internal/testing/src/playwright/index'

// C02 展示组件专属 axe 扫描：include 限定四个 c02 section（light/dark 各一轮），
// 不依赖整页其余分片。前置断言 section 存在性，显式声明对 Lead 接线
// app.vue import/渲染 sections/c02.vue 的依赖（未接线时失败而非静默跳过）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

const sections = ['tag', 'badge', 'avatar', 'progress'] as const

for (const theme of ['light', 'dark'] as const) {
  test(`C02 展示组件${theme === 'light' ? '亮色' : '暗色'} axe 零 serious/critical`, async ({
    page,
  }) => {
    await page.goto(`/?theme=${theme}`)
    await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
    for (const name of sections) {
      await expect(page.getByTestId(`gallery-c02-section-${name}`)).toBeVisible()
    }

    // 确定性等待：成功图渲染完成、两个 404 头像均完成回退（img 消失），
    // 避免 axe 扫到加载中间态
    await expect(page.getByTestId('gallery-c02-avatar-img').locator('img')).toBeVisible()
    const textFallback = page.getByTestId('gallery-c02-avatar-fallback')
    const iconFallback = page.getByTestId('gallery-c02-avatar-icon-fallback')
    await expect(textFallback.locator('img')).toHaveCount(0)
    await expect(iconFallback.locator('img')).toHaveCount(0)

    await expectAccessible(page, {
      include: sections.map((name) => `[data-testid="gallery-c02-section-${name}"]`),
    })
  })
}
