import { test, expect } from '@playwright/test'

// 只在本机演示服务运行。除演示登录外禁止写请求，结算页只预览，助手回复由测试模拟。
test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(baseURL).hostname), '仅限本机演示')
  await page.route('**/api/**', route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.method() === 'GET' || (request.method() === 'POST' && path === '/api/user/login')) {
      return route.continue()
    }
    return route.abort()
  })
})

async function chooseRole(page, role) {
  await page.locator('.roles:visible').first().click()
  await page.locator('.choose-role .role').filter({ hasText: role }).click()
}

test('访客先选专家再登录，保留提问对象', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/expert-help')
  const expert = page.locator('.expert-card').first()
  const name = await expert.locator('.expert-name').innerText()
  await expert.getByRole('button', { name: '提问', exact: true }).click()
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await chooseRole(page, '买家')
  await expect(page).toHaveURL(/\/question\/ask\?expert=/)
  await expect(page.locator('.question-ask-page .el-select').first()).toContainText(name)
})

test('访客可点立即预约，登录后直接打开所选专家表单', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/reserve')
  const expert = page.locator('.expert-card').first()
  const name = await expert.locator('.expert-name').innerText()
  await expert.getByRole('button', { name: '立即预约' }).click()
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await chooseRole(page, '农户工坊')
  await expect(page).toHaveURL(/\/reserve\?expert=/)
  const dialog = page.getByRole('dialog', { name: '预约专家' })
  await expect(dialog.locator('input').first()).toHaveValue(name)
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
})

test('商品页切到买家后保留商品，空数量禁止下单，合法数量进入结算预览', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/product/1')
  await chooseRole(page, '买家')
  const count = page.locator('.quantity-selector input')
  const buy = page.getByRole('button', { name: '立即购买' })
  await count.fill('')
  await count.blur()
  await expect(buy).toBeDisabled()
  await expect(page.getByRole('button', { name: '加入购物车' })).toBeDisabled()
  await count.fill('2')
  await count.blur()
  await buy.click()
  await expect(page).toHaveURL(/\/buyer\/checkout\?items=/)
  const [item] = JSON.parse(new URL(page.url()).searchParams.get('items'))
  expect(item).toMatchObject({ productId: 1, count: 2 })
  await expect(page.getByText('确认订单', { exact: true }).first()).toBeVisible()
})

test('工作台带商品编号的快捷入口能打开详情，无权访问的登录目标返回自己工作台', async ({ page }) => {
  await page.goto('/login?redirect=/farmer/products')
  await chooseRole(page, '买家')
  await expect(page).toHaveURL(/\/buyer\/dashboard$/)
  await page.goto('/buyer/market?productId=1')
  await expect(page).toHaveURL(/\/product\/1$/)
  await expect(page.locator('.product-detail-page h1')).toContainText('定胜糕')
})

test('横屏可关闭业务助手，退出后迟到的回复不会恢复会话', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('token')) localStorage.setItem('agent_session_id', 'stale-session')
  })
  const agentRequests = []
  page.on('request', request => {
    const pathname = new URL(request.url()).pathname
    if (/\/assets\/(AgentWidget|element-china-area-data)-/.test(pathname)) agentRequests.push(pathname)
  })
  await page.goto('/login?redirect=/market')
  await expect(page.locator('.roles:visible').first()).toBeVisible()
  await expect(page.locator('.agent-fab')).toHaveCount(0)
  expect(agentRequests).toEqual([])
  await chooseRole(page, '买家')
  await expect(page).toHaveURL(/\/market$/)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('.agent-fab').click()
  expect(await page.evaluate(() => localStorage.getItem('agent_session_id'))).toBeNull()
  const panel = page.locator('.agent-panel')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.agent-header__close')).toBeInViewport()
  await expect(panel.locator('.agent-input')).toBeInViewport()

  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/api/agent/chat', async route => {
    await gate
    await route.fulfill({ json: { code: 200, data: { sessionId: 'previous-account', reply: '先前会话模拟答复' } } })
  })
  const request = page.waitForRequest('**/api/agent/chat')
  const input = panel.locator('.agent-input input')
  await input.fill('测试消息')
  await input.press('Enter')
  await request
  await panel.locator('.agent-header__close').click()
  await page.locator('.site-header .sign-in').click()
  await page.getByText('退出登录', { exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  const finished = page.waitForEvent('requestfinished', request => request.url().endsWith('/api/agent/chat'))
  release()
  await finished
  await expect(page.locator('.agent-fab')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('agent_session_id'))).toBeNull()
})
