import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'

// These tests stay in independent practice mode. They never sign in or publish an actual product.
const sample = '/label/index.html?view=workshop&food=9'

test('real local OCR fills a teaching label without approving it', async ({page}) => {
  test.skip(process.env.SHIAN_TEST_OCR !== '1', 'Requires the optional Python OCR environment')
  test.setTimeout(50000)
  await page.goto('/label/index.html?view=workshop')
  const photo = fileURLToPath(new URL('../../资料/OCR教学标签.png', import.meta.url))
  await page.locator('#wsFileInput').setInputFiles(photo)
  await page.locator('#btnOcr').click()
  await expect(page.locator('#ocrStatus')).toContainText('已预填', {timeout:38000})
  await expect(page.locator('#wsPieceWeight')).toHaveValue('50')
  await expect(page.locator('#nEnergy')).toHaveValue('1380')
  await expect(page.locator('#nEnergyLabel')).toHaveValue('18')
  await expect(page.locator('#chkHumanConfirm')).not.toBeChecked()
  await expect(page.getByRole('button', {name:'一键更正为 16%'})).toBeVisible()
  await expect(page.locator('#btnGenerateCard')).toBeDisabled()
  await page.locator('#ocrSource summary').click()
  await page.locator('#ocrRows button').filter({hasText:'1380'}).click()
  await expect(page.locator('#ocrBox')).toBeVisible()
  await page.locator('#reportPhoto').check()
  const pending = page.waitForEvent('download')
  await page.locator('#btnDownloadReport').click()
  const download = await pending
  const report = await readFile(await download.path(), 'utf8')
  for (const value of ['尚未确认', '本机 OCR 辅助预填', 'data:image/jpeg;base64,', '初核签字', '16%'])
    expect(report).toContain(value)
})

test('switching versions requires new information and fresh confirmation', async ({page}) => {
  await page.goto(sample)
  await page.getByRole('button', {name: '一键更正为 16%'}).click()
  const confirm = page.locator('#chkHumanConfirm')
  const publish = page.locator('#btnGenerateCard')
  await confirm.check()
  await expect(publish).toBeEnabled()
  await page.locator('#chkPlan2025').check()
  await expect(confirm).not.toBeChecked()
  await expect(publish).toBeDisabled()
  await page.locator('#wsExpiry').fill('2027-08-01')
  await page.locator('#nSaturated').fill('1.2')
  await page.locator('#nSaturatedLabel').fill('6')
  await page.locator('#nSugar').fill('8')
  await confirm.check()
  await expect(publish).toBeDisabled()
  await page.locator('#chkLayout').check()
  await confirm.check()
  await expect(publish).toBeEnabled()
  await publish.click()
  await page.locator('#btnSwitchToConsumerCard').click()
  await expect(page.locator('#consumerProductCard')).toContainText('其中饱和脂肪 0.6 g')
  await expect(page.locator('#consumerProductCard')).toContainText('其中糖 4 g')
  await expect(page.locator('#consumerProductCard')).toContainText('2027-08-01')
})

test('edits during OCR invalidate the whole pending response', async ({page}) => {
  await page.goto('/label/index.html?view=workshop')
  let release
  const ready = new Promise(resolve => {release = resolve})
  await page.route('**/api/label/ocr/prefill', async route => {
    await ready
    await route.fulfill({json:{code:200,data:{rows:[],warnings:[],suggestions:[
      {key:'pieceWeight',value:'50'}, {key:'foodName',value:'过期建议'}
    ]}}})
  })
  const png = await page.locator('.topbar').screenshot()
  await page.locator('#wsFileInput').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png})
  const pending = page.waitForRequest('**/api/label/ocr/prefill')
  await page.locator('#btnOcr').click()
  await pending
  await page.locator('#wsFoodName').fill('新内容')
  release()
  await expect(page.locator('#ocrStatus')).toContainText('未应用')
  await expect(page.locator('#wsFoodName')).toHaveValue('新内容')
  await expect(page.locator('#wsPieceWeight')).toHaveValue('')
  await expect(page.locator('#btnGenerateCard')).toBeDisabled()
})

test('manual review remains possible without an OCR runtime', async ({page}) => {
  await page.goto('/label/index.html?view=workshop')
  await page.route('**/api/label/ocr/prefill', route => route.fulfill({
    status:503, json:{code:503, message:'本机 OCR 暂不可用，请手动填写。'}
  }))
  const png = await page.locator('.topbar').screenshot()
  await page.locator('#wsFileInput').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png})
  await page.locator('#wsFoodName').fill('保留录入')
  await page.locator('#btnOcr').click()
  await expect(page.locator('#ocrStatus')).toContainText('手动填写')
  await expect(page.locator('#wsFoodName')).toHaveValue('保留录入')
  await expect(page.locator('#chkHumanConfirm')).not.toBeChecked()
})
