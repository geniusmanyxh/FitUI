import { expect, test } from '../../../internal/testing/src/playwright/index'

// B04 FitUpload e2e：打 playground 独立演示页（/demo/core/upload/<示例>）。
// 覆盖文件选择、拖拽、取消、重试、限制/类型过滤、表单校验、明暗主题与移动端适配。

test('Upload：文件选择、自动上传进度、成功链接与移除', async ({ page }) => {
  await page.goto('/demo/core/upload/basic?theme=light')
  const upload = page.getByTestId('upload-basic')
  const trigger = upload.locator('.fit-upload__trigger')
  await expect(trigger).toContainText('选择文件')
  await expect(page.getByTestId('upload-basic-state')).toHaveText('空')
  const chooserPromise = page.waitForEvent('filechooser')
  await trigger.click()
  const chooser = await chooserPromise
  await chooser.setFiles({
    name: 'report.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hello fit-ui'),
  })
  const item = upload.locator('.fit-upload__item')
  await expect(item).toHaveCount(1)
  await expect(item.locator('.fit-upload__name')).toHaveText('report.txt')
  await expect(item).toHaveClass(/is-uploading/)
  await expect(item.locator('.fit-upload__progress')).toHaveAttribute('role', 'progressbar')
  await expect(item).toHaveClass(/is-success/, { timeout: 5000 })
  await expect(item.locator('.fit-upload__status')).toHaveText('上传成功')
  const link = item.locator('.fit-upload__link')
  await expect(link).toHaveAttribute('href', 'https://example.com/files/report.txt')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(page.getByTestId('upload-basic-state')).toHaveText('report.txt:success')
  await item.locator('.fit-upload__action--remove').click()
  await expect(upload.locator('.fit-upload__item')).toHaveCount(0)
  await expect(page.getByTestId('upload-basic-state')).toHaveText('空')
})

test('Upload：拖拽上传、取消与重试、类型/重复拒绝与手动提交', async ({ page }) => {
  await page.goto('/demo/core/upload/features?theme=light')
  const drag = page.getByTestId('upload-features-drag')
  const dropzone = drag.locator('.fit-upload__dropzone')
  await expect(dropzone).toContainText('将文件拖到此处，或点击选择')
  await expect(dropzone).toContainText('支持拖拽上传')
  const dataTransfer = await page.evaluateHandle(() => {
    const dt = new DataTransfer()
    dt.items.add(new File(['x'.repeat(2048)], 'drop.png', { type: 'image/png' }))
    return dt
  })
  await dropzone.dispatchEvent('dragenter', { dataTransfer })
  await expect(dropzone).toHaveClass(/is-dragging/)
  await dropzone.dispatchEvent('drop', { dataTransfer })
  await dataTransfer.dispose()
  await expect(dropzone).not.toHaveClass(/is-dragging/)
  const item = drag.locator('.fit-upload__item')
  await expect(item).toHaveCount(1)
  await expect(item.locator('.fit-upload__name')).toHaveText('drop.png')
  await expect(item).toHaveClass(/is-uploading/)
  // 取消上传
  await item.getByRole('button', { name: '取消上传 drop.png' }).click()
  await expect(item).toHaveClass(/is-cancelled/)
  await expect(item.locator('.fit-upload__status')).toHaveText('已取消')
  // 重试并等待成功
  await item.getByRole('button', { name: '重试上传 drop.png' }).click()
  await expect(item).toHaveClass(/is-uploading/)
  await expect(item).toHaveClass(/is-success/, { timeout: 6000 })
  await expect(item.locator('.fit-upload__link')).toHaveAttribute(
    'href',
    'https://example.com/files/drop.png',
  )
  // 类型不符与重复文件拒绝
  const input = drag.locator('.fit-upload__input')
  await input.setInputFiles({
    name: 'bad.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('bad'),
  })
  await expect(page.getByTestId('upload-features-rejected')).toContainText('bad.txt（类型不符）')
  await input.setInputFiles({
    name: 'drop.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'.repeat(2048)),
  })
  await expect(page.getByTestId('upload-features-rejected')).toContainText('drop.png（重复文件）')
  await expect(drag.locator('.fit-upload__item')).toHaveCount(1)
  // 手动提交（autoUpload=false）
  const manual = page.getByTestId('upload-features-manual')
  await manual.locator('.fit-upload__input').setInputFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a') },
    { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('b') },
  ])
  await expect(page.getByTestId('upload-features-manual-state')).toHaveText(
    'a.pdf:ready, b.png:ready',
  )
  await page.getByTestId('upload-features-submit').click()
  await expect(page.getByTestId('upload-features-manual-state')).toHaveText(
    'a.pdf:success, b.png:success',
  )
})

test('Upload：状态类、文件状态列表与表单校验联动（含上传中提交）', async ({ page }) => {
  await page.goto('/demo/core/upload/states?theme=light')
  await expect(page.getByTestId('upload-sm')).toHaveClass(/fit-upload--sm/)
  await expect(page.getByTestId('upload-md')).toHaveClass(/fit-upload--md/)
  await expect(page.getByTestId('upload-lg')).toHaveClass(/fit-upload--lg/)
  await expect(page.getByTestId('upload-disabled').locator('.fit-upload__trigger')).toBeDisabled()
  await expect(page.getByTestId('upload-disabled').locator('.fit-upload__actions')).toHaveCount(0)
  const readonly = page.getByTestId('upload-readonly')
  await expect(readonly).toHaveClass(/is-readonly/)
  await expect(readonly.locator('.fit-upload__actions')).toHaveCount(0)
  const error = page.getByTestId('upload-error')
  await expect(error).toHaveClass(/is-error/)
  await expect(error.locator('.fit-upload__trigger')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByTestId('upload-success')).toHaveClass(/is-success/)
  await expect(page.getByTestId('upload-warning')).toHaveClass(/is-warning/)
  // 五种文件状态静态展示
  const stateItems = page.getByTestId('upload-states-files').locator('.fit-upload__item')
  await expect(stateItems).toHaveCount(5)
  await expect(stateItems.nth(0)).toHaveClass(/is-ready/)
  await expect(stateItems.nth(1)).toHaveClass(/is-uploading/)
  await expect(stateItems.nth(1).locator('.fit-upload__status')).toHaveText('上传中 45%')
  await expect(stateItems.nth(1).locator('.fit-upload__progress')).toHaveAttribute(
    'aria-valuenow',
    '45',
  )
  await expect(stateItems.nth(2)).toHaveClass(/is-success/)
  await expect(stateItems.nth(2).locator('.fit-upload__link')).toHaveAttribute(
    'href',
    'https://example.com/files/done.pdf',
  )
  await expect(stateItems.nth(3)).toHaveClass(/is-error/)
  await expect(stateItems.nth(4)).toHaveClass(/is-cancelled/)
  // 表单校验：必填 → 上传中提交被拒绝 → 上传完成自动清除 → 提交通过
  await page.getByTestId('upload-form-submit').click()
  await expect(page.locator('.fit-form-item__error')).toHaveText('请上传文件')
  await expect(page.getByTestId('upload-form-result')).toHaveText('false')
  const formUpload = page.getByTestId('upload-form-files')
  await formUpload.locator('.fit-upload__input').setInputFiles({
    name: 'form.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('form'),
  })
  await expect(formUpload.locator('.fit-upload__item')).toHaveClass(/is-uploading/)
  await page.getByTestId('upload-form-submit').click()
  await expect(page.locator('.fit-form-item__error')).toHaveText('文件正在上传，请稍候')
  await expect(page.getByTestId('upload-form-result')).toHaveText('false')
  await expect(formUpload.locator('.fit-upload__item')).toHaveClass(/is-success/, {
    timeout: 5000,
  })
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('upload-form-submit').click()
  await expect(page.getByTestId('upload-form-result')).toHaveText('true')
  await expect(
    page.getByTestId('upload-form-disabled-files').locator('.fit-upload__trigger'),
  ).toBeDisabled()
})

test('Upload：暗色主题真实配色切换', async ({ page }) => {
  await page.goto('/demo/core/upload/basic?theme=dark')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'dark')
  const darkBg = await page
    .getByTestId('upload-basic')
    .locator('.fit-upload__trigger')
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  await page.goto('/demo/core/upload/basic?theme=light')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'light')
  const lightBg = await page
    .getByTestId('upload-basic')
    .locator('.fit-upload__trigger')
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkBg).not.toBe(lightBg)
})

test('Upload：视口内布局、触控尺寸与移动端无横向溢出', async ({ page }) => {
  await page.goto('/demo/core/upload/features?theme=light')
  const dropzone = page.getByTestId('upload-features-drag').locator('.fit-upload__dropzone')
  await expect(dropzone).toBeVisible()
  const box = await dropzone.boundingBox()
  const viewport = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
  expect(box!.height).toBeGreaterThanOrEqual(120)
  await page
    .getByTestId('upload-features-drag')
    .locator('.fit-upload__input')
    .setInputFiles({
      name: 'mobile.png',
      mimeType: 'image/png',
      buffer: Buffer.from('x'.repeat(512)),
    })
  const item = page.getByTestId('upload-features-drag').locator('.fit-upload__item')
  await expect(item).toHaveCount(1)
  const actionBox = await item.locator('.fit-upload__action').first().boundingBox()
  expect(actionBox!.width).toBeGreaterThanOrEqual(24)
  expect(actionBox!.height).toBeGreaterThanOrEqual(24)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
