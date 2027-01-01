import type { Page } from '@playwright/test'
import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A09 AI 工作台参考应用无障碍：axe-core 断言（禁未处理 serious/critical），
// 覆盖明暗主视图、空会话欢迎区、历史会话、失败错误态、确认弹窗与移动端。

const APP_URL = 'http://localhost:' + (process.env.FIT_AI_WORKSPACE_TEST_PORT ?? 5163)

test.use({ baseURL: APP_URL })

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="aiw-app"]')).toBeVisible()
  await expect(page.locator('.fit-ai-bubble-list__item')).toHaveCount(4)
}

for (const theme of ['light', 'dark'] as const) {
  test(`ai-workspace-example ${theme} 主视图无 serious/critical 无障碍违规`, async ({ page }) => {
    await openApp(page, theme)
    await disableAnimations(page)
    await expectAccessible(page)
  })
}

test('ai-workspace-example 空会话欢迎区无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.locator('[data-conversation-id="conv-notes"]').click()
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await expect(page.locator('.fit-ai-prompts__item')).toHaveCount(4)
  await disableAnimations(page)
  await expectAccessible(page)
})

test('ai-workspace-example 历史会话与来源/操作检查器无 serious/critical 无障碍违规', async ({
  page,
}) => {
  await openApp(page)
  await page.locator('[data-conversation-id="conv-release"]').click()
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('发布检查清单')
  await expect(page.locator('.fit-ai-bubble-list__item')).toHaveCount(8)
  await disableAnimations(page)
  await expectAccessible(page)
})

test('ai-workspace-example 失败错误态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.click('[data-testid="aiw-new-conversation"]')
  await page.locator('[data-testid="aiw-sim-fail"]').click()
  const textarea = page.locator('.fit-ai-sender__inner')
  await textarea.fill('生成一份发布前检查清单。')
  await textarea.press('Enter')
  await expect(page.locator('.fit-ai-bubble--assistant')).toHaveClass(/is-error/, {
    timeout: 10_000,
  })
  await expect(page.locator('[data-testid="aiw-tool-call"] .fit-ai-tool-call__retry')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('ai-workspace-example 清空确认弹窗无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.click('[data-testid="aiw-clear-conversation"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
  await page.click('[data-testid="aiw-confirm-cancel"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toBeHidden()
})

test.describe('mobile-390', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('ai-workspace-example 移动端主视图/会话抽屉/欢迎区无 serious/critical 无障碍违规', async ({
    page,
  }) => {
    await openApp(page)
    await disableAnimations(page)
    await expectAccessible(page)

    // 会话抽屉打开形态：面板为带名称的 dialog，焦点在触发元素
    await page.locator('[data-testid="aiw-open-sessions"]').click()
    await expect(page.locator('[data-testid="aiw-sidebar"]')).toBeVisible()
    await disableAnimations(page)
    await expectAccessible(page)

    // 选择会话后抽屉自动关闭，焦点恢复到触发元素，进入欢迎区
    await page.locator('[data-conversation-id="conv-notes"]').click()
    await expect(page.locator('[data-testid="aiw-sidebar"]')).toBeHidden()
    await expect(page.locator('[data-testid="aiw-open-sessions"]')).toBeFocused()
    await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
    await disableAnimations(page)
    await expectAccessible(page)
  })

  test('ai-workspace-example 移动端检查器抽屉无 serious/critical 无障碍违规', async ({ page }) => {
    await openApp(page)
    await page.locator('[data-testid="aiw-open-inspector"]').click()
    await expect(page.locator('[data-testid="aiw-simulation"]')).toBeVisible()
    await disableAnimations(page)
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-testid="aiw-inspector"]')).toBeHidden()
    await expect(page.locator('[data-testid="aiw-open-inspector"]')).toBeFocused()
  })
})
