import {test, expect} from '@playwright/test'
import {fileURLToPath} from 'node:url'

const label = '/label/index.html'
const practice = label + '?view=workshop&food=9'

test('workshop rounds exact half percentages up and flags a zero energy discrepancy', async ({page}) => {
  await page.goto(practice)
  await page.locator('#nFat').fill('8.7')
  await expect(page.locator('#calc-fat')).toHaveText('14.50% → 15%')
  await page.locator('#nEnergy').fill('1218')
  await expect(page.locator('#calc-energy')).toHaveText('14.50% → 15%')
  await page.locator('#nEnergy').fill('0')
  await page.locator('#nEnergyLabel').fill('0')
  await expect(page.locator('#wsRuleList .rule-item.warn')).toContainText(['无法计算相对偏差'])
  await expect(page.locator('#wsRuleList')).not.toContainText('偏差 0.00%')
})

test('new photo preserves selected edition, clears old values, and requires a fresh review after OCR', async ({page}) => {
  await page.route('**/api/label/ocr/prefill', route => route.fulfill({
    json: {code: 200, data: {rows: [], warnings: [], suggestions: [
      {key: 'foodName', value: '教学糕点'}, {key: 'ingredients', value: '粳米粉'},
      {key: 'saturatedFatG', value: '1.2'}, {key: 'saturatedFatNrv', value: '6'},
      {key: 'sugarG', value: '8'}
    ]}}
  }))
  await page.goto(practice)
  await page.locator('#chkPlan2025').check()
  await page.locator('#nSugar').fill('5')
  await page.locator('#chkLayout').check()
  await page.locator('#wsFileInput').setInputFiles(fileURLToPath(new URL('../../资料/OCR教学标签.png', import.meta.url)))
  await expect(page.locator('#chkPlan2025')).toBeChecked()
  await expect(page.locator('#nSugar')).toHaveValue('')
  await expect(page.locator('#chkLayout')).not.toBeChecked()
  await page.locator('#chkLayout').check()
  await page.locator('#btnOcr').click()
  await expect(page.locator('#nSugar')).toHaveValue('8')
  await expect(page.locator('#nSaturatedLabel')).toHaveValue('6')
  await expect(page.locator('#chkLayout')).not.toBeChecked()
  await expect(page.locator('#btnGenerateCard')).toBeDisabled()
})

test('card weight updates immediately and the first preset click works after editing', async ({page}) => {
  await page.goto(label + '?view=consumer&food=11')
  const weight = page.locator('#card-weight-input')
  const energy = page.locator('#consumerProductCard .macro-card').first()
  await weight.fill('1.765432')
  await expect(energy).toContainText('约 15.09 kJ')
  await page.locator('#consumerProductCard .seg').first().click()
  await expect(weight).toHaveValue('30')
  await expect(energy).toContainText('256.5 kJ')
  await weight.fill('-1')
  await expect(energy).toHaveCount(0)
  await page.getByRole('button', {name: /恢复本卡参考份重/}).click()
  await expect(weight).toHaveValue('60')
  await expect(energy).toContainText('513 kJ')
})

test('self-check preserves entered precision, rejects invalid weight and recomputes from unrounded values', async ({page}) => {
  await page.goto(label + '?view=consumer&tab=self')
  await page.locator('#cEnergy').fill('4200')
  await page.locator('#cPieceWeight').fill('30.987654')
  const grams = page.locator('#self-weight-input')
  const energy = page.locator('#cSelfResultBody .macro-card').first()
  await expect(grams).toHaveValue('30.987654')
  await grams.fill('abc')
  await expect(energy).toHaveCount(0)
  await expect(page.locator('#cPieceWeight')).toHaveValue('abc')
  await grams.fill('29')
  await expect(energy).toContainText('1218 kJ')
  await expect(energy).toContainText('占全天 15%')
  await grams.clear()
  await expect(energy).toContainText('4200 kJ')
})

test('unavailable product cannot borrow a teaching card or show a purchase link', async ({page}) => {
  await page.route('**/api/product/987654', route => route.fulfill({status: 404, json: {code: 404}}))
  await page.route('**/api/home/card/987654', route => route.fulfill({json: {code: 200, data: null}}))
  await page.goto(label + '?view=consumer&product=987654&food=9')
  await expect(page.locator('#consumerCardTopNotice')).toContainText('未找到')
  await expect(page.locator('#consumerProductCard')).toBeHidden()
  await expect(page.locator('#marketDetail')).toBeHidden()
})
