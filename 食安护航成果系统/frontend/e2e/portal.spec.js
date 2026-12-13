import { test, expect } from '@playwright/test'

test('专题阅读可关闭，快捷服务可直接进入消费者自查', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const stories = page.locator('.story-grid button')
  await expect(stories).toHaveCount(5)
  for (const story of await stories.all()) {
    const title = await story.locator('strong').textContent()
    await story.click()
    const reader = page.getByRole('dialog', { name: title })
    await expect(reader).toBeVisible()
    await reader.getByRole('button', { name: '关闭文章' }).click()
    await expect(story).toBeFocused()
  }
  await page.getByRole('navigation', { name: '快捷服务' }).getByRole('link', { name: '包装自查' }).click()
  await expect(page.locator('#consumer-panel-self')).toBeVisible()
})

test('题款连续按方向键保留焦点，回车打开当前技艺档案', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const inscription = page.locator('.inscription')
  await inscription.focus()
  for (const city of ['绍兴', '舟山']) {
    await page.keyboard.press('ArrowRight')
    await expect(inscription).toContainText(city)
    await expect(inscription).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: /岱山/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL('/ich-foods')
})

test.describe('触屏画卷', () => {
  test.use({ hasTouch: true })
  test('点按城市和继续按钮都不会让轮播卡在悬停状态', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const hero = page.locator('.landscape')
    const city = hero.getByRole('button', { name: /绍兴/ })
    await city.tap()
    await expect(city).toHaveAttribute('aria-pressed', 'true')
    await expect(city.locator('.line i')).toHaveCSS('animation-play-state', 'running')
    await hero.getByRole('button', { name: '暂停轮播' }).tap()
    await expect(city.locator('.line i')).toHaveCSS('animation-play-state', 'paused')
    await hero.getByRole('button', { name: '继续轮播' }).tap()
    await expect(city.locator('.line i')).toHaveCSS('animation-play-state', 'running')
  })
})

test('图册同一章节可重复定位，翻页关闭后保留筛选和焦点', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '非遗图册' }).click()
  const chapters = page.getByRole('navigation', { name: '图册目录' })
  const gifts = chapters.getByRole('link', { name: '文创礼盒' })
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => window.scrollTo(0, 0))
    await gifts.click()
    await expect(page.getByRole('heading', { name: /文创礼盒/ })).toBeInViewport()
  }
  await chapters.getByRole('link', { name: '传统技艺' }).click()
  const filter = page.getByRole('checkbox', { name: '仅看标签示例' })
  await filter.check()
  await expect(page.locator('.food-card')).toHaveCount(3)
  const cake = page.getByRole('button', { name: /杭州定胜糕/ })
  await cake.click()
  await expect(page.getByRole('dialog', { name: /杭州定胜糕/ })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('dialog', { name: /慈城水磨年糕/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL('/ich-foods#crafts')
  await expect(filter).toBeChecked()
  await expect(cake).toBeFocused()
})

test('游客从大厅阅读公开知识，点击返回列表回到大厅', async ({ page }) => {
  // 与演示库中的商品数量、发布顺序和用户操作无关。
  const article = { knowledgeId: 42, title: '包装上的日期在哪里', content: '查看包装喷码。', status: 1 }
  const reply = data => route => route.fulfill({ json: { code: 200, data } })
  await page.route('**/api/product/page**', reply({ records: [] }))
  await page.route('**/api/expert/list**', reply([]))
  await page.route('**/api/knowledge/list**', reply({ records: [article] }))
  await page.route('**/api/knowledge/42', reply(article))
  await page.route('**/api/knowledge/42/discuss/list', reply([]))
  await page.goto('/')
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '平台大厅' }).click()
  await page.getByRole('button', { name: article.title }).click()
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await page.getByRole('button', { name: /返回列表/ }).click()
  await expect(page).toHaveURL('/hub')
})
