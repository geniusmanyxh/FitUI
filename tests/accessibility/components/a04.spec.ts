import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A04 无障碍验收：playground 九个示例明暗两主题 axe 零 serious/critical 违规，
// 以及操作组/反馈 aria-pressed、来源安全降级、附件 aria-busy/错误文本/移除命名语义。
const demos = [
  ['actions/basic', 'actions-basic'],
  ['actions/feedback', 'actions-feedback'],
  ['actions/custom', 'actions-custom'],
  ['sources/basic', 'sources-basic'],
  ['sources/rich', 'sources-rich'],
  ['sources/unsafe-url', 'sources-unsafe'],
  ['attachments/basic', 'attachments-basic'],
  ['attachments/status', 'attachments-status'],
  ['attachments/removable', 'attachments-removable'],
] as const

test.beforeEach(async ({ page }) => {
  // 演示占位图片统一 404：回退文件图标，避免外部/本地资源加载不确定性
  await page.route('**/media/**', (route) => route.fulfill({ status: 404, body: '' }))
})

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/ai/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }
}

test('A04 语义断言：操作组/aria-pressed、来源安全降级、附件 aria-busy/错误文本/移除命名', async ({
  page,
}) => {
  await page.goto('/demo/ai/actions/basic?theme=light')
  const actions = page.getByTestId('actions-basic')
  await expect(actions).toHaveAttribute('role', 'group')
  await expect(actions).toHaveAttribute('aria-label', '基础消息操作')
  await expect(actions.getByRole('button', { name: '赞' })).toHaveAttribute('aria-pressed', 'false')
  await actions.getByRole('button', { name: '赞' }).click()
  await expect(actions.getByRole('button', { name: '赞' })).toHaveAttribute('aria-pressed', 'true')
  await expect(actions.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  // 键盘可达：聚焦踩按钮后 Enter 触发
  const dislike = actions.getByRole('button', { name: '踩' })
  await dislike.focus()
  await expect(dislike).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dislike).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/demo/ai/sources/rich?theme=light')
  const sources = page.getByTestId('sources-rich')
  await expect(sources).toHaveAttribute('role', 'group')
  await expect(sources.locator('ol')).toHaveCount(1)
  await expect(sources.getByRole('button', { name: '展开其余 2 条来源' })).toBeVisible()
  const toggle = sources.locator('button.fit-ai-sources__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(toggle).toHaveText('收起来源')

  await page.goto('/demo/ai/sources/unsafe-url?theme=light')
  const unsafe = page.getByTestId('sources-unsafe')
  await expect(unsafe.getByRole('link')).toHaveCount(2)
  await expect(unsafe.locator('button.fit-ai-sources__trigger')).toHaveCount(3)
  await expect(unsafe.locator('a[href^="javascript"]')).toHaveCount(0)
  await expect(unsafe.locator('a[href^="data"]')).toHaveCount(0)

  await page.goto('/demo/ai/attachments/status?theme=light')
  const status = page.getByTestId('attachments-status')
  const uploading = status.locator('.fit-ai-attachments__item.is-uploading')
  await expect(uploading).toHaveAttribute('aria-busy', 'true')
  await expect(uploading.getByRole('status')).toHaveText('上传中…')
  await expect(status.locator('.fit-ai-attachments__item.is-error').getByRole('status')).toHaveText(
    ['上传失败', '上传失败'],
  )
  await expect(status.locator('a')).toHaveCount(0)

  await page.goto('/demo/ai/attachments/removable?theme=light')
  const removable = page.getByTestId('attachments-removable')
  const remove = removable.getByRole('button', { name: '移除 季度报告.pdf' })
  await expect(remove).toBeVisible()
  await remove.focus()
  await expect(remove).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(removable.locator('.fit-ai-attachments__item')).toHaveCount(2)
})

// 画廊侧（A04 分片）：baseURL 覆盖为 component-gallery 宿主，按分片限定扫描。
test.describe('画廊 A04 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a04')).toBeVisible()
      await expectAccessible(page, { include: ['[data-testid="gallery-a04"]'] })
    })
  }
})
