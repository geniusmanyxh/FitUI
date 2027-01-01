import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'
import {
  AVATAR_MISSING_PATTERN,
  fulfillAvatarMissing404,
} from '../../e2e/fixtures/avatar-missing-404'

// Q04 全量审计补口：C01/C02/C03 组件的 playground 示例此前仅有画廊整页 axe 覆盖，
// 本文件补齐逐示例 × 明暗两主题的独立 axe 扫描（serious/critical 零容忍）。
// 示例无统一根 testid：等待 main 下首个非加载/错误占位的演示根元素可见。
// minor/moderate 违规经 [q04-audit] 日志输出，供 Q04-a11y-audit.md 汇总分级。
const demos = [
  'button/basic',
  'button/group',
  'button/loading',
  'button/sizes',
  'button/variants',
  'card/basic',
  'card/slots',
  'config-provider/basic',
  'config-provider/dark',
  'divider/basic',
  'empty/basic',
  'empty/custom',
  'icon/basic',
  'result/basic',
  'result/actions',
  'skeleton/basic',
  'skeleton/item',
  'skeleton/toggle',
  'avatar/basic',
  'avatar/fallback',
  'badge/basic',
  'badge/dot',
  'badge/max',
  'progress/basic',
  'progress/circle',
  'progress/custom',
  'tag/basic',
  'tag/closable',
  'tag/variants',
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const demo of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      const missingRequests: string[] = []
      if (demo === 'avatar/fallback') {
        // 同源确定性 404（tests/e2e/fixtures 夹具）替代外部 URL：回退时序不再依赖
        // 外部 DNS；不新增等待、不延长超时，img 归零等待断言保持原样。
        await page.route(AVATAR_MISSING_PATTERN, (route) => {
          missingRequests.push(route.request().url())
          return fulfillAvatarMissing404(route)
        })
      }
      await page.goto(`/demo/core/${demo}?theme=${theme}`)
      const main = page.locator('.playground-main')
      await expect(
        main.locator('> :not([role="status"]):not([role="alert"])').first(),
      ).toBeVisible()
      if (demo === 'avatar/fallback') {
        // 两个 404 头像均完成回退（img 消失）后再采样，避免扫到加载中间态（c02 先例）
        await expect(main.locator('img')).toHaveCount(0)
        // 失败资源确实经同源夹具返回（外部 URL 请求不会进入该列表）
        expect(missingRequests.length).toBeGreaterThan(0)
        for (const url of missingRequests) {
          expect(new URL(url).origin).toBe(new URL(page.url()).origin)
        }
      }
      // 骨架屏/进度条等含动画，统一关动画后采样（c03 先例）
      await disableAnimations(page)
      const results = await expectAccessible(page)
      const soft = results.violations.filter((v) => v.impact === 'minor' || v.impact === 'moderate')
      console.log(
        `[q04-audit] core/${demo} ${theme} serious/critical=0 minor/moderate=${JSON.stringify(
          soft.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
        )}`,
      )
    })
  }
}

// 骨架屏交互态：loading 切换为实际内容后（aria-live 容器让位）再采样。
test('skeleton/toggle 加载完成态 light 无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/core/skeleton/toggle?theme=light')
  await page.getByRole('button', { name: '加载完成' }).click()
  await expect(page.locator('.skeleton-toggle-example__content')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})
