import { expect, test } from '../../../internal/testing/src/playwright/index'
import type { Page } from '@playwright/test'

// Q04 移动端兼容专项（计划 13.4/13.6，WCAG 2.2 AA 2.5.8）：
// 390px 触控目标尺寸（含间距豁免）、Dialog/Drawer 滚动锁定与触控关闭、
// Select/Dropdown 触控展开收起、Table 横向滚动、Sender 输入布局与软键盘模拟。
// 仅在 mobile-390 视口项目执行（桌面/平板视口按设计跳过，非规避失败）；
// hasTouch 经 spec 级 test.use 覆盖（冻结 config 的桌面设备默认无触控）。

test.describe('Q04 移动端专项', () => {
  test.use({ hasTouch: true })
  test.skip(({ viewport }) => (viewport?.width ?? 0) !== 390, '移动端专项仅在 mobile-390 视口执行')

  /** WCAG 2.2 2.5.8：目标 ≥24×24，或满足间距豁免（24px 直径圆互不相交）。 */
  async function undersizedTargets(page: Page): Promise<string[]> {
    return page.evaluate(() => {
      const selector =
        'button, a[href], input, select, textarea, [role="button"], [role="combobox"], [role="option"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [tabindex="0"]'
      const all = [...document.querySelectorAll(selector)] as HTMLElement[]
      const visible = all.filter((el) => {
        const rect = el.getBoundingClientRect()
        if (rect.width < 1 || rect.height < 1) return false
        const style = getComputedStyle(el)
        if (style.visibility === 'hidden' || style.display === 'none') return false
        if ((el as HTMLButtonElement).disabled) return false
        if (el.getAttribute('aria-disabled') === 'true') return false
        return true
      })
      // 嵌套交互元素只计最外层（如 label 包裹 input 视为单一目标）
      const outer = visible.filter(
        (el) => !visible.some((other) => other !== el && other.contains(el)),
      )
      const boxes = outer.map((el) => {
        const rect = el.getBoundingClientRect()
        return {
          el,
          cx: rect.x + rect.width / 2,
          cy: rect.y + rect.height / 2,
          w: rect.width,
          h: rect.height,
        }
      })
      const bad: string[] = []
      for (const box of boxes) {
        if (box.w >= 24 && box.h >= 24) continue
        // 间距豁免（WCAG 2.5.8）：欠尺寸目标中心的 24px 直径圆不得与其他目标
        // 包围盒相交 ⇔ 中心到其他目标矩形的 clamp 距离 ≥12（圆-矩形，非圆-圆）
        const spaced = boxes.every((other) => {
          if (other === box) return true
          const dx = Math.max(Math.abs(box.cx - other.cx) - other.w / 2, 0)
          const dy = Math.max(Math.abs(box.cy - other.cy) - other.h / 2, 0)
          return Math.hypot(dx, dy) >= 12
        })
        if (!spaced) {
          bad.push(
            `${box.el.tagName.toLowerCase()}.${box.el.className} ${Math.round(box.w)}x${Math.round(box.h)}`,
          )
        }
      }
      return bad
    })
  }

  const targetScenes = [
    'core/button/sizes',
    'core/tag/closable',
    'core/pagination/basic',
    'core/select/basic',
    'ai/sender/basic',
  ] as const

  for (const scene of targetScenes) {
    test(`触控目标尺寸 ${scene} ≥24×24 或满足间距豁免`, async ({ page }) => {
      await page.goto(`/demo/${scene}?theme=light`)
      const main = page.locator('.playground-main')
      await expect(
        main.locator('> :not([role="status"]):not([role="alert"])').first(),
      ).toBeVisible()
      expect(await undersizedTargets(page)).toEqual([])
    })
  }

  test('触控目标尺寸 dialog/basic 打开态（含关闭图标按钮）', async ({ page }) => {
    await page.goto('/demo/core/dialog/basic?theme=light')
    await page.getByTestId('dlg-basic-open').tap()
    await expect(page.getByTestId('dlg-basic')).toBeVisible()
    expect(await undersizedTargets(page)).toEqual([])
  })

  test('Dialog 移动端滚动锁定与触控关闭', async ({ page }) => {
    await page.goto('/demo/core/dialog/basic?theme=light')
    // 测试插桩：注入高度占位使文档可滚动（不改组件源码）
    await page.evaluate(() => {
      const spacer = document.createElement('div')
      spacer.style.height = '2000px'
      document.querySelector('.playground-main')!.appendChild(spacer)
    })
    await page.getByTestId('dlg-basic-open').tap()
    await expect(page.getByTestId('dlg-basic')).toBeVisible()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
    // 滚动锁合约为 body overflow:hidden（既有 e2e/c06 口径）：阻止用户滚动（滚轮/触控），
    // 不约束程序化 window.scrollTo，故仅断言滚轮不移动文档
    await page.mouse.wheel(0, 300)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    // 触控关闭按钮 → 解锁且滚动恢复
    await page.getByTestId('dlg-basic').locator('.fit-dialog__close').tap()
    await expect(page.getByTestId('dlg-basic')).toBeHidden()
    await expect(page.getByTestId('dlg-basic-state')).toHaveText('关')
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
    await page.evaluate(() => window.scrollTo(0, 200))
    expect(await page.evaluate(() => window.scrollY)).toBe(200)
  })

  test('Drawer 移动端滚动锁定与触控关闭', async ({ page }) => {
    await page.goto('/demo/core/drawer/basic?theme=light')
    await page.evaluate(() => {
      const spacer = document.createElement('div')
      spacer.style.height = '2000px'
      document.querySelector('.playground-main')!.appendChild(spacer)
    })
    await page.getByTestId('drw-basic-open').tap()
    await expect(page.getByTestId('drw-basic')).toBeVisible()
    // 滚动锁合约为 body overflow:hidden（不约束程序化 scrollTo，见 Dialog 用例说明）
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
    await page.mouse.wheel(0, 300)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await page.getByTestId('drw-basic').locator('.fit-drawer__close').tap()
    await expect(page.getByTestId('drw-basic')).toBeHidden()
    await expect(page.getByTestId('drw-basic-state')).toHaveText('关')
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
    await page.evaluate(() => window.scrollTo(0, 200))
    expect(await page.evaluate(() => window.scrollY)).toBe(200)
  })

  test('Select 触控展开选择与外部点击收起', async ({ page }) => {
    await page.goto('/demo/core/select/basic?theme=light')
    const combobox = page.getByTestId('select-basic').getByRole('combobox')
    await combobox.tap()
    await expect(combobox).toHaveAttribute('aria-expanded', 'true')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await listbox.getByRole('option', { name: '北京' }).tap()
    await expect(page.getByTestId('select-basic-state')).toHaveText('bj')
    await expect(listbox).toBeHidden()
    // 再次展开后触控外部区域收起：页头标题为真正裸露的非交互区域
    // （select-basic-state 位于触发器正下方，会被展开的 dropdown 遮挡拦截 pointer events）
    await combobox.tap()
    await expect(listbox).toBeVisible()
    await page.locator('.playground-header__title').tap()
    await expect(listbox).toBeHidden()
    await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  })

  test('Dropdown 触控展开选择与外部点击收起', async ({ page }) => {
    await page.goto('/demo/core/dropdown/basic?theme=light')
    const trigger = page.getByTestId('dd-basic-trigger')
    await trigger.tap()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await page.getByTestId('dd-basic-edit').tap()
    await expect(page.getByTestId('dd-basic-result')).toHaveText('最近命令：edit')
    await expect(menu).toBeHidden()
    await trigger.tap()
    await expect(menu).toBeVisible()
    await page.getByTestId('dd-basic-result').tap()
    await expect(menu).toBeHidden()
  })

  test('Table 移动端横向滚动且页面无水平溢出', async ({ page }) => {
    await page.goto('/demo/core/table/advanced?theme=light')
    // 选合并表（4 列，声明宽度 56+110+100+110=376 > 390-48 可用宽），排序表仅 2 列本就不溢出
    const table = page.getByTestId('table-advanced-merge')
    await expect(table).toBeVisible()
    const overflow = await table.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      colWidths: [...el.querySelectorAll('thead th')].map((th) =>
        Math.round(th.getBoundingClientRect().width),
      ),
    }))
    // 断言消息携带实测列宽：minWidth 契约失守时可直接从日志取证（声明 56/110/100/110）
    expect(
      overflow.scrollWidth,
      `实测列宽 ${JSON.stringify(overflow.colWidths)}，容器 ${overflow.clientWidth}px`,
    ).toBeGreaterThan(overflow.clientWidth)
    await table.evaluate((el) => {
      el.scrollLeft = 80
    })
    expect(await table.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    // 横向滚动收敛在表格容器内，文档本身不产生水平溢出
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
  })

  test('Sender 移动端输入布局与软键盘视口收缩模拟', async ({ page }) => {
    await page.goto('/demo/ai/sender/basic?theme=light')
    const sender = page.getByTestId('sender-basic')
    await expect(sender).toBeVisible()
    const textarea = sender.locator('textarea')
    await expect(textarea).toBeVisible()
    const box = await sender.boundingBox()
    expect(box!.width).toBeLessThanOrEqual(390)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
    // 触控输入并经发送按钮提交
    await textarea.tap()
    await textarea.fill('你好，移动端')
    await sender.getByRole('button', { name: '发送' }).tap()
    await expect(page.getByTestId('sender-basic-state')).toHaveText('你好，移动端')
    // 软键盘模拟：聚焦时视口高度收缩，布局不产生水平溢出且输入区仍可见
    await textarea.tap()
    await page.setViewportSize({ width: 390, height: 500 })
    await expect(textarea).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
    const shrunk = await sender.boundingBox()
    expect(shrunk!.width).toBeLessThanOrEqual(390)
  })
})
