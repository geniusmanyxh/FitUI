import { expect, test } from '../../../internal/testing/src/playwright/index'

// D02 交付项 1：history 路由 /demo/<演示ID>（通配）+ 首页 core/ai 分组索引。
// 演示 ID 约定见 ADR-003 第 2 节；示例用既有 config-provider/basic|dark，不依赖 button。

test('首页展示 core/ai 分组演示索引', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /core/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /ai/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'core/config-provider/basic' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'core/config-provider/dark' })).toBeVisible()
})

test('点击索引经 history 路由进入演示页并可后退', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'core/config-provider/basic' }).click()
  expect(new URL(page.url()).pathname).toBe('/demo/core/config-provider/basic')
  await expect(page.locator('.cp-example').first()).toBeVisible()

  await page.goBack()
  expect(new URL(page.url()).pathname).toBe('/')
  await expect(page.getByRole('link', { name: 'core/config-provider/basic' })).toBeVisible()
})

test('直接访问 /demo/<ID> 通配路由渲染示例并可返回首页', async ({ page }) => {
  await page.goto('/demo/core/config-provider/dark')
  await expect(page.locator('.cp-example-dark').first()).toBeVisible()

  await page.getByRole('link', { name: '返回首页' }).click()
  expect(new URL(page.url()).pathname).toBe('/')
  await expect(page.getByRole('link', { name: 'core/config-provider/dark' })).toBeVisible()
})

test('未知演示 ID 展示错误态而非白屏', async ({ page }) => {
  await page.goto('/demo/core/missing/basic')
  await expect(page.getByRole('alert')).toContainText('未找到示例')
})
