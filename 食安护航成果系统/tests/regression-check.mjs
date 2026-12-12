#!/usr/bin/env node
/**
 * 食安护航 · 轻量离线软件回归测试（Software Regression Test）
 * 定位说明：本脚本仅用于验证本地确定性规则计算、配料拆分、数值校验、权限隔离与 22 项非遗档案链接不退化，
 * 不联网、不写数据库，不得当作真实用户准确率或法定合规评估指标。
 */

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { runLocalAiExpert, createAiExpertSession } from '../frontend/src/utils/aiExpertEngine.js'
import { INTENT_TRAIN_CORPUS } from '../frontend/src/utils/intentClassifier.js'
import { INTENT_EVAL_CASES } from './intent-eval-cases.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const dataPath = path.join(ROOT, 'frontend/public/label/data.js')
const appDistPath = path.join(ROOT, 'frontend/dist/label/app.js')
const appSrcPath = path.join(ROOT, 'frontend/public/label/app.js')
const portalDataPath = path.join(ROOT, 'frontend/src/data/ichPortalData.js')

const sandbox = { window: {} }
vm.runInNewContext(fs.readFileSync(dataPath, 'utf8'), sandbox)
const { ichFoods, samples } = sandbox.window.SHIAN_DATA

const portalCode = fs.readFileSync(portalDataPath, 'utf8')
const kbMatch = portalCode.match(/export const AI_EXPERT_KB = (\[[\s\S]*?\n\])/)
const kb = new Function('return ' + kbMatch[1])()
const quickMatch = portalCode.match(/export const AI_EXPERT_QUICK_QUESTIONS = (\[[\s\S]*?\n\])/)
const quickQuestions = new Function('return ' + quickMatch[1])()
const ctx = { ichFoods, samples, kb }

let passed = 0
let failed = 0

function assertCase(group, name, ok, detail = '') {
  if (ok) {
    passed++
    console.log(`  [PASS] (${group}) ${name}`)
  } else {
    failed++
    console.error(`  [FAIL] (${group}) ${name}${detail ? ' -> ' + detail : ''}`)
  }
}

console.log('=== 食安护航 · 离线软件回归测试（非真实用户准确率） ===')

// -------------------- 组 1：第一轮（自查数值四态、括号外配料拆分、账户隔离与慢回包护栏） --------------------
const labelCode = fs.readFileSync(fs.existsSync(appDistPath) ? appDistPath : appSrcPath, 'utf8')
const splitFn = labelCode.match(/function splitIngredients[\s\S]*?\n  \}/)[0]
const parseFn = labelCode.match(/function parseSelfNumericInput[\s\S]*?\n  \}/)[0]
const { splitIngredients, parseSelfNumericInput } = new Function(
  `${splitFn}\n${parseFn}\nreturn { splitIngredients, parseSelfNumericInput };`
)()

const mk = (v, badInput = false) => ({ value: v, validity: { badInput } })
assertCase('R1-数值', '未录入返回 empty', parseSelfNumericInput(mk('')).status === 'empty')
assertCase('R1-数值', '有效 0 返回 zero', parseSelfNumericInput(mk('0')).status === 'zero')
assertCase('R1-数值', '正数 1420 返回 valid', parseSelfNumericInput(mk('1420')).status === 'valid')
assertCase('R1-数值', '负数 -120 返回 negative', parseSelfNumericInput(mk('-120')).status === 'negative')
assertCase('R1-数值', '非数值 abc 返回 invalid', parseSelfNumericInput(mk('abc')).status === 'invalid')
assertCase('R1-数值', 'badInput 返回 invalid', parseSelfNumericInput(mk('', true)).status === 'invalid')
assertCase('R1-数值', '食用重量 0 返回 invalid', parseSelfNumericInput(mk('0'), { mustBePositive: true }).status === 'invalid')

const ing1 = splitIngredients('小麦粉、红豆馅（红豆、白砂糖、植物油）、牛乳、盐')
assertCase('R1-配料', '全角括号不拆内部，第三项为牛乳并保留原文', ing1[2] === '牛乳' && ing1[1] === '红豆馅（红豆、白砂糖、植物油）', JSON.stringify(ing1))
const ing2 = splitIngredients('小麦粉,红豆馅(红豆,食用油（大豆油、菜籽油）),牛乳;盐')
assertCase('R1-配料', '半角与嵌套括号，第三项为牛乳并保留原文', ing2[2] === '牛乳' && ing2[1] === '红豆馅(红豆,食用油（大豆油、菜籽油）)', JSON.stringify(ing2))

assertCase('R1-商户隔离', '不含临时 farmer01 自动登录代码', !labelCode.includes('ShianDemo26') && !labelCode.includes('/api/user/login'))
assertCase('R1-慢回包', '存在版本号/提交ID竞态丢弃与失败保留脏状态护栏', labelCode.includes('submitVersion !== workshopFormVersion') && labelCode.includes('if (syncErr)'))

// -------------------- 组 2：第二轮（核心算题、三样例、真实执行路径与边界） --------------------
const r2Cases = [
  ['每份50g能量已经是690 kJ，这一份能量和NRV是多少？', (r) => r.isFormulaLocked && r.content.includes('690 kJ') && r.content.includes('8%') && !r.content.includes('345')],
  ['每100克1380kJ，吃30克多少能量？', (r) => r.isFormulaLocked && r.content.includes('414 kJ') && r.content.includes('5%') && !r.content.includes('50 g')],
  ['1380 kJ 能量 NRV 是多少？', (r) => r.isFormulaLocked && r.content.includes('16%') && !r.content.includes('50 g') && !r.content.includes('690')],
  ['能量 -120 kJ NRV 是多少？', (r) => r.isFormulaLocked && r.content.includes('负数') && !r.content.includes('120 ÷')],
  ['每份50g能量是800kJ，每100g是1380kJ，怎么算？', (r) => r.isFormulaLocked && r.content.includes('矛盾')],
  ['每100克330kcal，NRV是多少？', (r) => r.isFormulaLocked && r.content.includes('千焦') && r.content.includes('8400')],
  ['西湖龙井是哪的？', (r) => r.content.includes('杭州市') && r.links?.some((l) => l.href === '/ich-foods?food=1')],
  ['介绍一下衢州麻饼', (r) => r.content.includes('衢州市') && r.links?.some((l) => l.href === '/ich-foods?food=5') && r.links?.some((l) => l.href === '/label/index.html?view=consumer&food=5')],
  ['慈城水磨年糕的模拟标签一份有多少能量？', (r) => r.isFormulaLocked && r.content.includes('模拟标签') && r.content.includes('513 kJ') && r.content.includes('6%') && r.links?.some((l) => l.href === '/label/index.html?view=consumer&food=11')],
  ['衢州麻饼的模拟标签一份有多少能量？', (r) => r.isFormulaLocked && r.content.includes('模拟标签') && r.content.includes('567.6 kJ') && r.content.includes('7%') && r.links?.some((l) => l.href === '/label/index.html?view=consumer&food=5')],
  ['杭州定胜糕的模拟标签一份有多少能量？', (r) => r.isFormulaLocked && r.content.includes('模拟标签') && r.content.includes('690 kJ') && r.content.includes('8%') && r.links?.some((l) => l.href === '/label/index.html?view=consumer&food=9')],
  ['西湖龙井配料安不安全，含不含过敏原？', (r) => r.content.includes('不能从传统工艺推断') && r.links?.some((l) => l.href === '/ich-foods?food=1')]
]

for (const [q, check] of r2Cases) {
  const res = runLocalAiExpert(q, ctx)
  assertCase('R2-验算与样例', q, check(res), res.content)
}

// -------------------- 组 3：第三轮（现场改写题：千分位、冒号、全角、U+2212、份数倍率、喝mL/g单位矛盾） --------------------
const r3Cases = [
  ['能量 1,380 kJ/100g，吃 30g 是多少？', (r) => r.isFormulaLocked && r.content.includes('414 kJ') && !r.content.includes('114')],
  ['每100g：1380 kJ，吃30g？', (r) => r.isFormulaLocked && r.content.includes('414 kJ') && r.content.includes('5%')],
  ['每１００克１３８０ｋＪ，吃３０克多少能量？', (r) => r.isFormulaLocked && r.content.includes('414 kJ') && r.content.includes('5%')],
  ['能量 1,38 kJ/100g，吃 30g 是多少？', (r) => r.isFormulaLocked && r.content.includes('不规范的数字分组') && !r.content.includes('38 ×')],
  ['能量 −120 kJ NRV 是多少？', (r) => r.isFormulaLocked && r.content.includes('负数') && !r.content.includes('120 ÷')],
  ['每份50g含690kJ，吃两份多少？', (r) => r.isFormulaLocked && r.content.includes('1380 kJ') && r.content.includes('16%')],
  ['每份50g含690kJ，吃半份多少？', (r) => r.isFormulaLocked && r.content.includes('345 kJ') && r.content.includes('4%')],
  ['每100mL 200kJ，喝50克是多少？', (r) => r.isFormulaLocked && r.content.includes('单位不一致') && !r.content.includes('100 kJ') && !r.content.includes('200 ÷ 8400')]
]

for (const [q, check] of r3Cases) {
  const res = runLocalAiExpert(q, ctx)
  assertCase('R3-改写题', q, check(res), res.content)
}

// -------------------- 组 4：22 项非遗全名 + 简称（共 44 次链接追踪） --------------------
let ichLinkOk = 0
for (const item of ichFoods) {
  for (const label of [item.name, item.shortName]) {
    const res = runLocalAiExpert(`${label}是哪的？`, ctx)
    const ok = res.content.includes(item.region) && Boolean(res.links?.some((l) => l.href === `/ich-foods?food=${item.id}`))
    if (ok) {
      ichLinkOk++
    } else {
      assertCase('22项链接', `${label} -> /ich-foods?food=${item.id}`, false, res.content)
    }
  }
}
assertCase('22项链接', `22 项全名与简称共 44 次查询地区及档案链接命中 (${ichLinkOk}/44)`, ichLinkOk === 44)

// -------------------- 组 5：第四轮（训练/测试分离、密钥不落盘、原关键词基线 vs 字符 n-gram 对比） --------------------
const trainSet = new Set(INTENT_TRAIN_CORPUS.map((x) => x.text.trim()))
const overlap = INTENT_EVAL_CASES.filter((c) => trainSet.has(c.text.trim()))
assertCase('R4-数据集分离', `训练集(${INTENT_TRAIN_CORPUS.length}条)与独立评测集(${INTENT_EVAL_CASES.length}条)零重叠`, overlap.length === 0)

const widgetCode = fs.readFileSync(path.join(ROOT, 'frontend/src/components/AiExpertWidget.vue'), 'utf8')
assertCase(
  'R4-密钥安全',
  '云端 API Key 仅内存暂存，不写入 localStorage 且不回显旧值',
  widgetCode.includes('runtimeApiKey') &&
    widgetCode.includes('apiKeyDraft') &&
    !widgetCode.includes('localStorage.setItem(CLOUD_KEY, JSON.stringify(cloudConfig.value))')
)

// 模拟原关键词入口（含旧版单字 "买" 与无意图分类器），与新版使用相同题集与相同判定口径
const legacyKb = kb.map((item) =>
  item.id === 'kb-demo-account'
    ? { ...item, keywords: [...item.keywords, '买'] }
    : item
)
function runLegacyKeywordBaseline(text) {
  const lower = text.toLowerCase()
  let best = null
  let bestScore = 0
  for (const item of legacyKb) {
    let score = 0
    for (const kw of item.keywords) {
      if (lower.includes(kw.toLowerCase())) score += kw.length >= 3 ? 3 : 2
    }
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  }
  if (!best || bestScore === 0) return 'clarify'
  if (best.id === 'kb-boundary') return 'photo_retake_blur_missing'
  return best.id
}

function evalPredictions(cases, predictFn) {
  let correct = 0, mis = 0, miss = 0
  const errors = []
  for (const c of cases) {
    const pred = predictFn(c.text) || 'clarify'
    if (pred === c.expected) {
      correct++
    } else if (pred === 'clarify') {
      miss++
      errors.push(`${c.text} [期望=${c.expected}, 实际=${pred}]`)
    } else {
      mis++
      errors.push(`${c.text} [期望=${c.expected}, 实际=${pred}]`)
    }
  }
  return { correct, mis, miss, errors }
}

const baseEval = evalPredictions(INTENT_EVAL_CASES, (t) => runLegacyKeywordBaseline(t))
const newEval = evalPredictions(INTENT_EVAL_CASES, (t) => runLocalAiExpert(t, ctx).intent || 'clarify')

console.log('\n--- 同题同口径对比：原关键词入口 vs 本地模型＋规则的问答系统（自编模拟题，演示样例经调试，不可作独立泛化验证） ---')
console.log(`  原关键词入口：命中 ${baseEval.correct}/${INTENT_EVAL_CASES.length}，误判 ${baseEval.mis}，未命中 ${baseEval.miss}`)
console.log(`  本地模型＋规则的问答系统：命中 ${newEval.correct}/${INTENT_EVAL_CASES.length}，误判 ${newEval.mis}，未命中 ${newEval.miss}`)
if (newEval.errors.length) console.log('  新版误差明细：', newEval.errors.join(' ; '))

// 强制验收评审指定的 3 条核心口语题（且不得向用户展示未校准置信度百分比）
for (const [q, expIntent] of [
  ['我的包装袋亮得字看不清该怎么办', 'photo_retake_blur_missing'],
  ['营养成分那面漏拍了', 'photo_retake_blur_missing'],
  ['我在小店买的糕点一个多少热量', 'portion_missing_data']
]) {
  const r = runLocalAiExpert(q, ctx)
  assertCase(
    'R4-口语核心题',
    `${q} -> ${expIntent}（无未校准置信度%）`,
    r.intent === expIntent &&
      r.source.includes('本地字符 n-gram 意图分类模型') &&
      !r.source.includes('置信度') &&
      !/\d+%/.test(r.source) &&
      (r.links?.length || 0) > 0,
    `got intent=${r.intent}, source=${r.source}`
  )
}

// -------------------- 组 6：第五轮（快捷题优先权、过敏边界、域外拒识、权限说明、组合算题与小数精度、AI角标） --------------------
const quickExpectations = [
  [quickQuestions[0], (r) => r.intent === 'kb-platform' && r.content.includes('工坊及销售者入口') && r.content.includes('消费者')],
  [quickQuestions[1], (r) => r.isFormulaLocked && r.content.includes('16.43%') && r.content.includes('16%')],
  [quickQuestions[2], (r) => r.intent === 'kb-2025' && r.content.includes('2027 年 3 月 16 日')],
  [quickQuestions[3], (r) => r.intent === 'kb-survey' && r.content.includes('206') && r.content.includes('安全有保障')],
  [quickQuestions[4], (r) => r.intent === 'kb-ip' && r.content.includes('坛阿鉴') && r.content.includes('瓯米雀')]
]
for (const [q, check] of quickExpectations) {
  const r = runLocalAiExpert(q, ctx)
  assertCase('R5-内置快捷题', q, check(r), `intent=${r.intent}, content=${r.content.slice(0, 60)}`)
}

const r5Cases = [
  ['没有标致敏原是不是就一定没有？', (r) => r.intent === 'kb-allergen' && r.content.includes('不能据此判断绝对不含')],
  ['买动车票，该怎么选座位？', (r) => r.intent === 'clarify'],
  ['背面是空白的明信片要贴几张邮票？', (r) => r.intent === 'clarify'],
  ['我能替隔壁作坊发他们家的标签吗？', (r) => r.intent === 'workshop_sync_status' && !r.source.includes('置信度') && r.content.includes('不能替他人发布')],
  ['每100g含1380kJ，每份50克，吃两份多少？', (r) => r.isFormulaLocked && r.content.includes('100 g') && r.content.includes('1380 kJ') && r.content.includes('16%')],
  ['每100g含1380kJ，每份50克，吃半份多少？', (r) => r.isFormulaLocked && r.content.includes('25 g') && r.content.includes('345 kJ') && r.content.includes('4%')],
  ['每100g含1380kJ，每袋40克吃两袋多少？', (r) => r.isFormulaLocked && r.content.includes('80 g') && r.content.includes('1104 kJ') && r.content.includes('13%')],
  ['每100g含1380kJ，吃两份多少？', (r) => r.isFormulaLocked && r.content.includes('缺少') && !r.content.includes('1380 kJ\n')],
  ['每100克含0.5kJ，吃30克', (r) => r.isFormulaLocked && r.content.includes('= 0.15 kJ') && !r.content.includes('= 0.2 kJ')]
]
for (const [q, check] of r5Cases) {
  const r = runLocalAiExpert(q, ctx)
  assertCase('R5-盲测回归', q, check(r), `intent=${r.intent}, content=${r.content}`)
}

assertCase(
  'R5-AI入口角标',
  '桌面短标签与窄屏 AI 角标均已定义（不隐藏为纯小鸟）',
  widgetCode.includes('ai-expert-fab__badge') && widgetCode.includes('AI 问答')
)

// -------------------- 组 7：第六轮（角色感知可执行引导、盲测口语回归与同口径追溯） --------------------
const syncGuest = runLocalAiExpert('为什么点了确认生成商城里看不到更新', { ...ctx, userRole: null })
assertCase(
  'R6-角色引导',
  '未登录同步求助仅引导登录/切换角色，不跳无商品练习页且首句给下一步',
  syncGuest.intent === 'workshop_sync_status' &&
    syncGuest.content.startsWith('下一步：') &&
    syncGuest.links?.length === 1 &&
    syncGuest.links[0].href === '/login' &&
    !syncGuest.links.some((l) => l.href.includes('/label/index.html')),
  JSON.stringify(syncGuest.links)
)

const syncBuyer = runLocalAiExpert('为什么我的买家身份确认后改不了商城商品卡', { ...ctx, userRole: 'buyer' })
assertCase(
  'R6-角色引导',
  '买家同步求助仅引导登录/切换角色，不跳无商品练习页',
  syncBuyer.intent === 'workshop_sync_status' &&
    syncBuyer.links?.length === 1 &&
    syncBuyer.links[0].href === '/login',
  JSON.stringify(syncBuyer.links)
)

const syncFarmer = runLocalAiExpert('为什么点了确认生成商城里看不到更新', { ...ctx, userRole: 'farmer' })
assertCase(
  'R6-角色引导',
  '已登录农户同步求助指向 /farmer/products 并指引点「核对标签」',
  syncFarmer.intent === 'workshop_sync_status' &&
    syncFarmer.content.startsWith('下一步：') &&
    syncFarmer.content.includes('我的发布') &&
    syncFarmer.content.includes('核对标签') &&
    syncFarmer.links?.length === 1 &&
    syncFarmer.links[0].href === '/farmer/products',
  JSON.stringify({ links: syncFarmer.links, content: syncFarmer.content.slice(0, 80) })
)

assertCase(
  'R6-路由收起',
  'AiExpertWidget 支持 /farmer 路由跳转并收起面板',
  widgetCode.includes("href.startsWith('/farmer')") && widgetCode.includes('isOpen.value = false') && widgetCode.includes('router.push(href)')
)

const r6Cases = [
  ['我忘记照配料表了，还能不能核对？', (r) => r.intent === 'photo_retake_blur_missing' && r.content.startsWith('下一步：')],
  ['工坊做好了新卡，买家打开商品详情还是旧的', (r) => r.intent === 'workshop_sync_status' && r.content.startsWith('下一步：')],
  ['背标被折住一半，根本辨不出上面写了啥', (r) => r.intent === 'photo_retake_blur_missing' && r.content.includes('展平')],
  ['拍的时候膜上有一块白光，连热量都看不清', (r) => r.intent === 'photo_retake_blur_missing' && r.content.includes('展平')],
  ['我在练习里填完表格，为什么店铺里没有这张卡？', (r) => r.intent === 'workshop_sync_status' && r.content.includes('预览')]
]
for (const [q, check] of r6Cases) {
  const r = runLocalAiExpert(q, { ...ctx, userRole: 'farmer' })
  assertCase('R6-口语回归', q, check(r), `intent=${r.intent}, content=${r.content.slice(0, 70)}`)
}

// -------------------- 组 8：第七轮（真实运行 dist/label/app.js 函数的离线行为测试） --------------------
function createLabelRuntime(querySearch = '') {
  const elements = new Map()
  function makeEl(id) {
    const classes = new Set()
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      className: '',
      href: '',
      src: '',
      dataset: {},
      validity: { badInput: false },
      classList: {
        add: (...cs) => cs.forEach((c) => classes.add(c)),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : force ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c)
      },
      setAttribute: () => {},
      removeAttribute: () => {},
      addEventListener: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      replaceChildren: () => { el.innerHTML = '' },
      focus: () => {}
    }
    return el
  }
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, makeEl(id))
    return elements.get(id)
  }
  const sb = {
    window: {
      matchMedia: () => ({ matches: true }),
      scrollTo: () => {}
    },
    document: {
      getElementById: getEl,
      querySelector: () => makeEl('mock'),
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    location: { search: querySearch, href: 'http://127.0.0.1:17658/label/index.html' + querySearch, protocol: 'http:' },
    URL,
    URLSearchParams,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    history: { replaceState: () => {} },
    requestAnimationFrame: (fn) => fn(),
    console
  }
  vm.runInNewContext(fs.readFileSync(dataPath, 'utf8'), sb)
  vm.runInNewContext(fs.readFileSync(fs.existsSync(appDistPath) ? appDistPath : appSrcPath, 'utf8'), sb)
  return { logic: sb.window.SHIAN_LABEL_LOGIC, getEl }
}

// 7.1 空白个人自查只填能量 1380（未填食用重量）→ 绝不默认 50g/690kJ，不出现“这一份”或假半份；填 30g 后算出 414kJ；清空后回到每100g基准
{
  const { logic, getEl } = createLabelRuntime('?view=consumer&tab=self')
  logic.clearConsumerSelf()
  getEl('cEnergy').value = '1380'
  getEl('cPieceWeight').value = ''
  logic.renderConsumerSelfResult()
  const htmlEmptyW = getEl('cSelfResultBody').innerHTML
  assertCase(
    'R7-自查无默认50g',
    '只填能量1380、未填克重：展示每100g基准且不虚构690kJ/这一份/假半份',
    htmlEmptyW.includes('1380 kJ') &&
      htmlEmptyW.includes('占全天 16%') &&
      htmlEmptyW.includes('尚未填写食用重量') &&
      !htmlEmptyW.includes('690 kJ') &&
      !htmlEmptyW.includes('这一份') &&
      !htmlEmptyW.includes('半份（25 g）') &&
      htmlEmptyW.includes('未录入'),
    htmlEmptyW.slice(0, 300)
  )

  getEl('cPieceWeight').value = '30'
  logic.renderConsumerSelfResult()
  const html30 = getEl('cSelfResultBody').innerHTML
  assertCase(
    'R7-自查填30g换算',
    '补填 30g 后换算为 414 kJ / 5%',
    html30.includes('414 kJ') && html30.includes('占全天 5%') && html30.includes('本次 30 g'),
    html30.slice(0, 300)
  )

  getEl('cPieceWeight').value = ''
  logic.renderConsumerSelfResult()
  const htmlCleared = getEl('cSelfResultBody').innerHTML
  assertCase(
    'R7-自查清空克重回退',
    '清空克重后回到仅展示每 100g 基准并提示补填',
    htmlCleared.includes('1380 kJ') && !htmlCleared.includes('414 kJ') && htmlCleared.includes('尚未填写食用重量')
  )
}

// 7.2 三入口数值统一（衢州麻饼 1892kJ×30g=567.6；0.5kJ×30g=0.15；139kJ×30g=41.7 且 NRV%=0% 不跳变 1%）
{
  // 衢州麻饼（food=5，每份 30g，每 100g 1892kJ）
  const { logic: cardLogic, getEl: cardEl } = createLabelRuntime('?view=consumer&food=5')
  cardLogic.state.consumerWeightInput = '30'
  cardLogic.renderConsumerCardView()
  const cardHtml = cardEl('consumerProductCard').innerHTML
  const qaRes = runLocalAiExpert('衢州麻饼的模拟标签一份有多少能量？', ctx)

  const { logic: selfLogic, getEl: selfEl } = createLabelRuntime('?view=consumer&tab=self')
  selfLogic.clearConsumerSelf()
  selfEl('cEnergy').value = '1892'
  selfEl('cPieceWeight').value = '30'
  selfLogic.renderConsumerSelfResult()
  const selfHtml = selfEl('cSelfResultBody').innerHTML

  assertCase(
    'R7-三入口一致',
    '衢州麻饼 1892kJ 吃 30g：问答、商品卡与自查均输出 567.6 kJ / 7%（不为 568）',
    qaRes.content.includes('567.6 kJ') &&
      cardHtml.includes('567.6 kJ') &&
      cardHtml.includes('占全天 7%') &&
      !cardHtml.includes('568 kJ') &&
      selfHtml.includes('567.6 kJ') &&
      selfHtml.includes('占全天 7%') &&
      !selfHtml.includes('568 kJ'),
    `card=${cardHtml.includes('567.6 kJ')}, self=${selfHtml.includes('567.6 kJ')}`
  )

  // 0.5 kJ 吃 30g = 0.15 kJ（非零绝不误标 0）
  selfEl('cEnergy').value = '0.5'
  selfEl('cPieceWeight').value = '30'
  selfLogic.renderConsumerSelfResult()
  const selfSmallHtml = selfEl('cSelfResultBody').innerHTML
  const qaSmall = runLocalAiExpert('每100克含0.5kJ，吃30克', ctx)
  const cardSmallHtml = cardLogic.renderPortionBlock(
    { energyKj: 0.5, proteinG: 0, fatG: 0, carbG: 0, sodiumMg: 0 },
    '30',
    'card',
    30
  )
  assertCase(
    'R7-极小非零精度',
    '0.5 kJ 吃 30g：三入口均显示 0.15 kJ（非 0 kJ）',
    qaSmall.content.includes('= 0.15 kJ') &&
      cardSmallHtml.includes('0.15 kJ') &&
      !cardSmallHtml.includes('>0 kJ<') &&
      selfSmallHtml.includes('0.15 kJ') &&
      !selfSmallHtml.includes('>0 kJ<')
  )

  // 139 kJ 吃 30g = 41.7 kJ -> 未舍入 NRV% = 41.7/8400*100 = 0.4964% -> 0%（绝不因提前舍入成 42 而跳变 1%）
  const scaled139 = cardLogic.computeScaledNutrient(139, 30, 8400)
  const qa139 = runLocalAiExpert('每100g含139kJ，吃30g多少？', ctx)
  selfEl('cEnergy').value = '139'
  selfEl('cPieceWeight').value = '30'
  selfLogic.renderConsumerSelfResult()
  const self139Html = selfEl('cSelfResultBody').innerHTML
  const card139Html = cardLogic.renderPortionBlock(
    { energyKj: 139, proteinG: 0, fatG: 0, carbG: 0, sodiumMg: 0 },
    '30',
    'card',
    30
  )
  assertCase(
    'R7-未舍入NRV%',
    '139 kJ 吃 30g = 41.7 kJ，未舍入 NRV% 为 0%（不跳变 1%）',
    scaled139.display === '41.7' &&
      scaled139.nrv === 0 &&
      qa139.content.includes('41.7 kJ') &&
      qa139.content.includes('修约至整数 0%') &&
      card139Html.includes('41.7 kJ') &&
      card139Html.includes('占全天 0%') &&
      self139Html.includes('41.7 kJ') &&
      self139Html.includes('占全天 0%'),
    `nrv=${scaled139.nrv}, qa=${qa139.content}`
  )
}

// 7.3 商品卡自定义重量非法拦截（空/0/负/非数）隐藏旧换算，允许恢复本卡实际份重（30g）
{
  const { logic, getEl } = createLabelRuntime('?view=consumer&food=5')
  for (const badVal of ['', '0', '-15', 'abc']) {
    logic.state.consumerWeightInput = badVal
    logic.renderConsumerCardView()
    const html = getEl('consumerProductCard').innerHTML
    assertCase(
      'R7-商品卡重量校验',
      `非法自定义重量 "${badVal}"：报错且隐藏旧换算，不静默改回 50g`,
      html.includes('食用重量待修正') &&
        !html.includes('macro-grid') &&
        html.includes('恢复本卡参考份重（30 g）'),
      html.slice(0, 260)
    )
  }
  // 恢复合法值 30g 后正常显示
  logic.state.consumerWeightInput = '30'
  logic.renderConsumerCardView()
  const okHtml = getEl('consumerProductCard').innerHTML
  assertCase(
    'R7-商品卡重量恢复',
    '恢复 30g 后重新展示 567.6 kJ 换算结果',
    okHtml.includes('macro-grid') && okHtml.includes('567.6 kJ')
  )
}

// 7.4 工坊端删除参考份重或填 0/负数/非数：结果栏不得显示“确定性规则已通过”，需明确指出平台换算字段待修正且禁发，恢复合法值后可确认
{
  const { logic, getEl } = createLabelRuntime('?view=workshop&food=9')
  logic.loadWorkshopSample()
  // 先核正能量 NRV% 18 -> 16
  getEl('nEnergyLabel').value = '16'
  getEl('chkHumanConfirm').checked = true
  logic.evaluateWorkshopRules()
  assertCase(
    'R7-工坊正常通过',
    '核正能量占比且份重合法(50g)时通过并可生成',
    getEl('wsRuleSummaryBadge').textContent === '确定性规则已通过' && getEl('btnGenerateCard').disabled === false
  )

  for (const badPw of ['', '0', '-20', 'xyz']) {
    getEl('wsPieceWeight').value = badPw
    getEl('chkHumanConfirm').checked = true
    logic.evaluateWorkshopRules()
    const badgeText = getEl('wsRuleSummaryBadge').textContent
    const ruleHtml = getEl('wsRuleList').innerHTML
    assertCase(
      'R7-工坊份重拦截',
      `工坊每份参考重量为 "${badPw}" 时：结果栏不显示已通过、指明平台换算字段（非法定必填）且禁发`,
      badgeText.includes('待修正') &&
        !badgeText.includes('已通过') &&
        ruleHtml.includes('每份参考重量（g）') &&
        ruleHtml.includes('并非 GB 7718 法定强制标示必填项') &&
        getEl('btnGenerateCard').disabled === true,
      `badge=${badgeText}, disabled=${getEl('btnGenerateCard').disabled}`
    )
  }

  // 恢复合法值 50 后恢复通过且可生成
  getEl('wsPieceWeight').value = '50'
  getEl('chkHumanConfirm').checked = true
  logic.evaluateWorkshopRules()
  assertCase(
    'R7-工坊份重恢复',
    '工坊参考份重恢复 50g 后重新通过且允许确认生成',
    getEl('wsRuleSummaryBadge').textContent === '确定性规则已通过' &&
      getEl('btnGenerateCard').disabled === false &&
      logic.readWorkshopForm().pieceWeight === 50
  )
}

// -------------------- 组 9：第八轮（真实连续调用验证追问承接与清空 + 两类未见意图冲突 + 不暴露演示密码） --------------------
{
  // 8.1 连续追问：每100克含1380kJ，吃两份多少？ -> 每份30克 -> 2×30=60g -> 828 kJ -> 完成后清空暂存
  const session = createAiExpertSession(() => ({ ...ctx, userRole: 'farmer' }))
  const t1 = session.ask('每100克含1380kJ，吃两份多少？')
  assertCase(
    'R8-追问触发',
    '缺单份克重时主动追问并暂存必要基准',
    t1.isFormulaLocked && t1.content.includes('缺少单份重量') && session.getPending()?.e100 === 1380 && session.getPending()?.mult === 2
  )
  const t2 = session.ask('每份30克')
  assertCase(
    'R8-追问承接',
    '回复“每份30克”沿用1380kJ基准算出 2×30=60 g、828 kJ 并清空暂存',
    t2.isFormulaLocked &&
      t2.content.includes('沿用上一轮基准') &&
      t2.content.includes('1380 kJ') &&
      t2.content.includes('60 g') &&
      t2.content.includes('828 kJ') &&
      t2.content.includes('10%') &&
      session.getPending() === null,
    t2.content
  )
  const t3 = session.ask('每份40克')
  assertCase(
    'R8-完成后清空',
    '完成后再发“每份40克”不再沿用上一款基准',
    !t3.content.includes('1380 kJ') && !t3.content.includes('1104 kJ')
  )

  // 8.2 支持半份等份量表达
  session.ask('每100克含1380kJ，吃半份多少？')
  const tHalf = session.ask('每份40克')
  assertCase(
    'R8-半份追问承接',
    '吃半份 + 每份40克 -> 0.5×40=20 g、276 kJ 并清空暂存',
    tHalf.isFormulaLocked && tHalf.content.includes('20 g') && tHalf.content.includes('276 kJ') && session.getPending() === null,
    tHalf.content
  )

  // 8.3 拒绝负数、0、单位冲突，支持取消清空
  session.ask('每100克含1380kJ，吃两份多少？')
  const tNeg = session.ask('每份-10克')
  assertCase('R8-追问拒负', '追问中拒绝负数“每份-10克”且不转正', tNeg.isFormulaLocked && tNeg.content.includes('负数') && !tNeg.content.includes('276 kJ'))
  const tZero = session.ask('每份0克')
  assertCase('R8-追问拒零', '追问中拒绝0克“每份0克”', tZero.isFormulaLocked && tZero.content.includes('须大于 0'))
  const tUnit = session.ask('每份30mL')
  assertCase('R8-追问单位冲突', '每100g基准拒绝“每份30mL”单位冲突', tUnit.isFormulaLocked && tUnit.content.includes('单位不一致'))
  const tCancel = session.ask('取消')
  assertCase('R8-追问取消清空', '回复“取消”后清空暂存', tCancel.content.includes('已取消') && session.getPending() === null)

  // 8.4 转向新问题/新食品立即清空暂存，绝不把上一款食品套到下一款
  session.ask('每100克含1380kJ，吃两份多少？')
  const tNewFood = session.ask('西湖龙井是哪的？')
  assertCase('R8-新问题清空', '转向“西湖龙井是哪的？”立即清空暂存并正常作答', tNewFood.content.includes('杭州市') && session.getPending() === null)

  // 8.5 关闭或切换角色调用 clearPending 清空暂存（且 AiExpertWidget 已绑定 watch）
  session.ask('每100克含1380kJ，吃两份多少？')
  session.clearPending()
  assertCase(
    'R8-关闭切角色清空',
    'clearPending 清空暂存且 AiExpertWidget 监听关闭与角色切换清空',
    session.getPending() === null &&
      widgetCode.includes('watch(isOpen') &&
      widgetCode.includes('expertSession.clearPending()')
  )

  // 8.6 两类未见意图冲突 + 答复不直接暴露演示密码
  const rSyncUnseen = runLocalAiExpert('已经核对过了，但是商城里买家看到的还是之前的商品卡', { ...ctx, userRole: 'farmer' })
  assertCase(
    'R8-未见同步冲突',
    '“已经核对过了，但是商城里买家看到的还是之前的商品卡”归入同步指引而非演示账号密码',
    rSyncUnseen.intent === 'workshop_sync_status' &&
      !rSyncUnseen.content.includes('ShianDemo26') &&
      rSyncUnseen.links?.some((l) => l.href === '/farmer/products'),
    `intent=${rSyncUnseen.intent}, content=${rSyncUnseen.content.slice(0, 70)}`
  )

  const rMissingPage = runLocalAiExpert('少拍了一页，生产信息不全，还能直接生成卡吗？', { ...ctx, userRole: 'farmer' })
  assertCase(
    'R8-未见缺页冲突',
    '“少拍了一页，生产信息不全，还能直接生成卡吗？”给出补拍指引',
    rMissingPage.intent === 'photo_retake_blur_missing' && rMissingPage.content.includes('补拍'),
    `intent=${rMissingPage.intent}, content=${rMissingPage.content.slice(0, 70)}`
  )

  const rDemoAcc = runLocalAiExpert('演示账号怎么登录？', { ...ctx, userRole: null })
  assertCase(
    'R8-不暴露密码',
    '演示账号问答回复不直接输出演示密码，仅引导角色体验或查阅 README',
    (rDemoAcc.intent === 'kb-demo-account' || rDemoAcc.intent === 'nav-login-role') &&
      !rDemoAcc.content.includes('ShianDemo26') &&
      rDemoAcc.content.includes('README.md'),
    rDemoAcc.content
  )
}

// -------------------- 组 10：第九轮（不同身份交叉验收：普通买家/农户/专家/游客操作导航，与商品卡同步严格区分） --------------------
{
  // 1. 怎么登录买家账号？
  const rLogin = runLocalAiExpert('怎么登录买家账号？', { ...ctx, userRole: null })
  assertCase(
    'R9-登录买家',
    '“怎么登录买家账号？”指向 /login，不暴露密码，不叫人去核对标签，标为本地导航规则',
    rLogin.source.includes('本地导航规则') &&
      rLogin.links?.some((l) => l.href === '/login') &&
      !rLogin.content.includes('ShianDemo26') &&
      !rLogin.content.includes('核对标签'),
    rLogin.content
  )

  // 2. 买家怎么确认收货？
  const rRecvBuyer = runLocalAiExpert('买家怎么确认收货？', { ...ctx, userRole: 'buyer' })
  const rRecvGuest = runLocalAiExpert('买家怎么确认收货？', { ...ctx, userRole: null })
  const rRecvFarmer = runLocalAiExpert('买家怎么确认收货？', { ...ctx, userRole: 'farmer' })
  assertCase(
    'R9-买家确认收货',
    '已登录买家指向 /buyer/orders，未登录与农户引导 /login，均不自动执行、不叫人核对标签',
    rRecvBuyer.links?.some((l) => l.href === '/buyer/orders') &&
      rRecvGuest.links?.every((l) => l.href === '/login') &&
      rRecvFarmer.links?.every((l) => l.href === '/login') &&
      !rRecvGuest.content.includes('核对标签') &&
      rRecvBuyer.source.includes('本地导航规则')
  )

  // 3. 买家怎么查订单？
  const rOrdBuyer = runLocalAiExpert('买家怎么查订单？', { ...ctx, userRole: 'buyer' })
  const rOrdGuest = runLocalAiExpert('买家怎么查订单？', { ...ctx, userRole: null })
  assertCase(
    'R9-买家查订单',
    '已登录买家指向 /buyer/orders，未登录引导 /login（不回食安四选一）',
    rOrdBuyer.intent === 'nav-buyer-orders' &&
      rOrdBuyer.links?.some((l) => l.href === '/buyer/orders') &&
      rOrdGuest.intent === 'nav-buyer-orders' &&
      rOrdGuest.links?.every((l) => l.href === '/login')
  )

  // 4. 怎么进入我的购物车？
  const rCartBuyer = runLocalAiExpert('怎么进入我的购物车？', { ...ctx, userRole: 'buyer' })
  const rCartFarmer = runLocalAiExpert('怎么进入我的购物车？', { ...ctx, userRole: 'farmer' })
  assertCase(
    'R9-购物车入口',
    '已登录买家指向 /buyer/cart，非买家引导 /login',
    rCartBuyer.links?.some((l) => l.href === '/buyer/cart') &&
      rCartFarmer.links?.every((l) => l.href === '/login') &&
      rCartBuyer.source.includes('本地导航规则')
  )

  // 5. 我的订单发货了吗？
  const rShipBuyer = runLocalAiExpert('我的订单发货了吗？', { ...ctx, userRole: 'buyer' })
  const rShipGuest = runLocalAiExpert('我的订单发货了吗？', { ...ctx, userRole: null })
  assertCase(
    'R9-订单发货状态',
    '不谎称已查到订单状态、不回演示账号介绍，买家指向 /buyer/orders，未登录引导 /login',
    rShipBuyer.content.includes('无法查询实时订单状态') &&
      rShipBuyer.links?.some((l) => l.href === '/buyer/orders') &&
      rShipGuest.content.includes('无法查询实时订单状态') &&
      rShipGuest.links?.every((l) => l.href === '/login') &&
      !rShipBuyer.content.includes('ShianDemo26')
  )

  // 6. 农户订单管理与发布自家商品
  const rFarmerOrd = runLocalAiExpert('农户怎么管理订单发货？', { ...ctx, userRole: 'farmer' })
  const rFarmerOrdGuest = runLocalAiExpert('农户怎么管理订单发货？', { ...ctx, userRole: 'buyer' })
  const rFarmerPub = runLocalAiExpert('怎么发布自家商品？', { ...ctx, userRole: 'farmer' })
  const rFarmerPubGuest = runLocalAiExpert('怎么发布自家商品？', { ...ctx, userRole: null })
  assertCase(
    'R9-农户订单与发布',
    '已登录农户分别指向 /farmer/orders 与 /farmer/products，非农户引导 /login',
    rFarmerOrd.links?.some((l) => l.href === '/farmer/orders') &&
      rFarmerOrdGuest.links?.every((l) => l.href === '/login') &&
      rFarmerPub.links?.some((l) => l.href === '/farmer/products') &&
      rFarmerPubGuest.links?.every((l) => l.href === '/login')
  )

  // 7. 下单与预约专家
  const rBuy = runLocalAiExpert('怎么下单购买商品？', { ...ctx, userRole: 'buyer' })
  const rBuyGuest = runLocalAiExpert('怎么下单购买商品？', { ...ctx, userRole: null })
  const rExpBuyer = runLocalAiExpert('怎么预约专家？', { ...ctx, userRole: 'buyer' })
  const rExpFarmer = runLocalAiExpert('怎么预约专家？', { ...ctx, userRole: 'farmer' })
  const rExpExpert = runLocalAiExpert('怎么预约专家？', { ...ctx, userRole: 'expert' })
  const rExpGuest = runLocalAiExpert('怎么预约专家？', { ...ctx, userRole: null })
  assertCase(
    'R9-下单与预约专家',
    '下单与预约专家按角色给对应实际页面入口（/market、/buyer/expert、/farmer/expert、/expert/reservations、/expert-help）',
    rBuy.links?.some((l) => l.href === '/market') &&
      rBuyGuest.links?.some((l) => l.href === '/login') &&
      rExpBuyer.links?.some((l) => l.href === '/buyer/expert') &&
      rExpFarmer.links?.some((l) => l.href === '/farmer/expert') &&
      rExpExpert.links?.some((l) => l.href === '/expert/reservations') &&
      rExpGuest.links?.some((l) => l.href === '/expert-help')
  )
}

console.log(`\n回归结果：通过 ${passed} 项，失败 ${failed} 项（注：此为自编模拟题的软件回归测试，演示样例经调试，不代表真实用户准确率或独立泛化效果）。`)
if (failed > 0) process.exit(1)
