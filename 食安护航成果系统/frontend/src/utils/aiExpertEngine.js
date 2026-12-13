/**
 * 食安护航 · 离线确定性问答与验算引擎
 * 1. 支持全角数字/字母/标点、合法千分位（如 1,380）、冒号/斜杠格式与 Unicode 负号（− U+2212）
 * 2. 严格区分每份标示（含吃半份/两份/N份）、每100g(mL)+食用量、仅能量总量三种模式，绝不猜份重
 * 3. 拒绝负值、非法数字分组与单位/基准矛盾，绝不截断数字或把负数变正数
 * 4. 优先检索项目真实 22 项非遗图册与 3 款平级模拟样例，附带可追查链接
 * 5. 明确标示真实执行路径，公式结论锁定不被可选云端模型替换
 */

import { classifyColloquialIntent } from './intentClassifier.js'

const NRV_ENERGY_KJ = 8400

// 22 项非遗的常见简称/口语别名（用于提升离线精准召回）
const FOOD_ALIASES = {
  1: ['西湖龙井', '龙井茶', '龙井'],
  2: ['绍兴黄酒', '黄酒', '花雕'],
  3: ['金华火腿', '火腿'],
  4: ['五芳斋粽子', '五芳斋', '嘉兴粽子', '粽子'],
  5: ['衢州麻饼', '邵永丰麻饼', '邵永丰', '麻饼'],
  6: ['义乌红糖', '红糖'],
  7: ['缙云烧饼', '烧饼'],
  8: ['楼外楼', '西湖醋鱼'],
  9: ['杭州定胜糕', '定胜糕'],
  10: ['临安山核桃', '山核桃'],
  11: ['慈城水磨年糕', '慈城年糕', '水磨年糕', '年糕'],
  12: ['宁海麦饼', '麦饼'],
  13: ['温州鱼丸', '鱼丸'],
  14: ['矾山肉燕', '苍南矾山肉燕', '肉燕'],
  15: ['温州米塑', '米塑', '粉塑'],
  16: ['绍兴腐乳', '腐乳'],
  17: ['浦江一根面', '一根面'],
  18: ['南湖船菜', '船菜'],
  19: ['岱山鱼鲞', '岱山海洋鱼类', '鱼鲞'],
  20: ['丁莲芳千张包子', '千张包子', '丁莲芳'],
  21: ['台州食饼筒', '食饼筒'],
  22: ['下沙大麦烧', '大麦烧']
}

function formatNum(n, maxDecimals = 2) {
  if (Number.isInteger(n)) return String(n)
  return Number(n.toFixed(maxDecimals)).toString()
}

/**
 * 精确数值格式化：避免把舍入误差写成等式
 * 通常显示到 4 位小数；更小的非零值保留有效位，避免出现“0 kJ”。
 */
function formatCalcValue(n) {
  const clean = Number(n.toPrecision(12))
  if (Number.isInteger(clean)) {
    return { text: String(clean), eq: '=' }
  }
  const str = String(clean)
  const dotIdx = str.indexOf('.')
  if (dotIdx !== -1 && str.length - dotIdx - 1 <= 4) {
    return { text: str, eq: '=' }
  }
  const display = Number(clean.toFixed(4))
  return { text: String(display === 0 ? clean : display), eq: '≈' }
}

// 从十进制原值直接计算百分比。先做浮点乘法会让 520.8 × 250 / 100 的 15.5% 向下误舍。
function roundNrv(energy, basis = 1, ...factors) {
  const fraction = value => {
    const [digits, exponent = '0'] = String(value).split('e')
    const places = (digits.split('.')[1] || '').length - Number(exponent)
    return [BigInt(digits.replace('.', '')) * 10n ** BigInt(Math.max(0, -places)), 10n ** BigInt(Math.max(0, places))]
  }
  let [denominator, numerator] = fraction(basis)
  denominator *= BigInt(NRV_ENERGY_KJ / 100)
  for (const value of [energy, ...factors]) {
    const [top, bottom] = fraction(value)
    numerator *= top
    denominator *= bottom
  }
  const round = value => (2n * value + denominator) / (2n * denominator)
  const hundredths = round(numerator * 100n)
  const fixed2 = String(hundredths / 100n) + '.' + String(hundredths % 100n).padStart(2, '0')
  const isExact2 = (numerator * 100n) % denominator === 0n
  return { fixed2, eq: isExact2 ? '=' : '≈', rounded: Number(round(numerator)) }
}

/**
 * 归一化全角 ASCII（０-９、ａ-ｚ、Ａ-Ｚ、：、，、／、－等）及 Unicode 负号（− U+2212 / – U+2013）
 */
function normalizeQueryText(raw) {
  let s = String(raw || '').trim()
  // 全角 ASCII U+FF01..U+FF5E -> 半角 U+0021..U+007E，全角空格 -> 半角空格
  s = s.replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
  s = s.replace(/\u3000/g, ' ')
  // Unicode 负号/短破折号（U+2212, U+2013, U+2012, U+2010）统一转为 '-'
  s = s.replace(/[\u2212\u2013\u2012\u2010]/g, '-')
  return s
}

/**
 * 校验并规范化千分位数字：
 * - 合法千分位（如 1,380 或 12,345.5）→ 去掉逗号得到 1380 / 12345.5
 * - 非法分组（如 1,38 / 12,34,56 / 1,,380）→ 返回错误，绝不截取末几位！
 */
function normalizeThousandsGrouping(text) {
  // 检查双逗号或异常分组，如 1,,380 或 1,38 或 1234,567
  const badRepeatComma = text.match(/\d+(?:,{2,})\d+/)
  if (badRepeatComma) {
    return { ok: false, badToken: badRepeatComma[0] }
  }

  let badToken = null
  const normalized = text.replace(/(?<!\d)(\d+(?:,\d+)+(?:\.\d+)?)/g, (match) => {
    const intPart = match.split('.')[0]
    if (/^\d{1,3}(?:,\d{3})+$/.test(intPart)) {
      return match.replace(/,/g, '')
    }
    badToken = match
    return match
  })

  if (badToken) {
    return { ok: false, badToken }
  }
  return { ok: true, text: normalized }
}

/**
 * 解析份数倍率（吃两份/半份/3份/吃两袋/1.5块等）
 */
function parseServingMultiplier(text) {
  // 先拦截负份数或 0 份
  if (/(?:吃|食用|喝|饮用|摄入|来|算)\s*-\s*(?:\d+(?:\.\d+)?|[半一二两三四五六七八九十])\s*(?:份|块|袋|包|瓶|杯)/i.test(text)) {
    return { status: 'negative' }
  }
  if (/(?:吃|食用|喝|饮用|摄入|来|算)\s*0(?:\.0+)?\s*(?:份|块|袋|包|瓶|杯)/i.test(text)) {
    return { status: 'zero' }
  }
  const halfMatch = text.match(/(?:吃|食用|喝|饮用|摄入|来|算|取)?\s*半\s*(份|块|袋|包|瓶|杯)/)
  if (halfMatch) {
    const u = halfMatch[1]
    return { status: 'valid', mult: 0.5, unit: u, label: `半${u}（0.5 ${u}）` }
  }
  const cnMap = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
  const cnMatch = text.match(/(?:吃|食用|喝|饮用|摄入|来|算|取)\s*([一二两三四五六七八九十])\s*(份|块|袋|包|瓶|杯)/)
  if (cnMatch && cnMap[cnMatch[1]] != null) {
    const m = cnMap[cnMatch[1]]
    const u = cnMatch[2]
    return { status: 'valid', mult: m, unit: u, label: `${cnMatch[1]}${u}（${m} ${u}）` }
  }
  const numMatch = text.match(/(?:吃|食用|喝|饮用|摄入|来|算|取)\s*(\d+(?:\.\d+)?)\s*(份|块|袋|包|瓶|杯)/i)
  if (numMatch) {
    const m = Number(numMatch[1])
    const u = numMatch[2]
    if (m <= 0) return { status: 'zero' }
    return { status: 'valid', mult: m, unit: u, label: `${formatNum(m, 2)} ${u}` }
  }
  return { status: 'none' }
}

/**
 * 解析能量与食用重量确定性算账（优先级最高；返回结果时 isFormulaLocked = true）
 */
function tryEnergyCalculation(rawText) {
  const norm = normalizeQueryText(rawText)

  // 0. 校验千分位合法性（绝不截断非法分组数字）
  const groupRes = normalizeThousandsGrouping(norm)
  if (!groupRes.ok) {
    return {
      isFormulaLocked: true,
      content: `检测到不规范的数字分组（“${groupRes.badToken}”）。为避免误截数值，请核对原包装数字后按规范格式（如 1380 或 1,380）重新输入。`,
      source: '执行路径：本地确定性规则校验（非法分组拦截，未调用云端模型）'
    }
  }
  const text = groupRes.text

  // 1. 先检查负值（含 ASCII '-' 与已归一化的 Unicode '−' U+2212，绝不转正！）
  const negEnergy = text.match(/-\s*\d+(?:\.\d+)?\s*(?:kj|千焦|kcal|千卡|大卡)/i)
  const negWeight = text.match(/-\s*\d+(?:\.\d+)?\s*(?:g|克|mg|毫克|ml|毫升)/i)
  const negLoose = text.match(/(?:能量|重量|份重|每份|吃|喝|饮用|食用|钠|蛋白|脂肪|碳水)\s*(?:为|是|有|含|=|:)?\s*-\s*\d+(?:\.\d+)?/i)
  if (negEnergy || negWeight || negLoose) {
    const token = (negEnergy || negWeight || negLoose)[0].trim()
    return {
      isFormulaLocked: true,
      content: `检测到负数输入（“${token}”）。食品能量、营养素含量及食用重量均不能为负数，系统已拒绝计算且不会将其转为正数，请核对原包装标签数值后重新输入。`,
      source: '执行路径：本地确定性规则校验（拒绝负值，未调用云端模型）'
    }
  }

  // 2. 检查仅提供 kcal/千卡/大卡 而无 kJ 的单位提示
  const hasKj = /\d+(?:\.\d+)?\s*(?:kj|千焦)/i.test(text)
  const hasKcal = /\d+(?:\.\d+)?\s*(?:kcal|千卡|大卡)/i.test(text)
  if (hasKcal && !hasKj && /nrv|算|能量|多少|换算/i.test(text)) {
    return {
      isFormulaLocked: true,
      content:
        '检测到输入能量单位为千卡（kcal/大卡）。GB 28050-2011 规定预包装食品营养成分表的能量标示单位为千焦（kJ），官方 NRV 基准值为 8400 kJ。为避免单位混用出错，请先核对包装上的 kJ 数值后再复算（参考换算：1 kcal ≈ 4.184 kJ）。',
      source: '执行路径：本地确定性规则校验（单位核对提示，未调用云端模型）'
    }
  }

  if (!hasKj) return null

  // 3. 严格检查质量(g/克)与体积(mL/毫升)基准矛盾（覆盖 吃/喝/饮用/食用/每份 等）
  const per100MlMatch =
    text.match(/每\s*100\s*(?:ml|毫升)\s*[:：]?\s*(?:的)?(?:能量)?(?:为|是|含|约|有|标示|标)?\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:kj|千焦)/i) ||
    text.match(/(\d+(?:\.\d+)?)\s*(?:kj|千焦)\s*\/\s*100\s*(?:ml|毫升)/i)

  const per100GMatch =
    text.match(/每\s*100\s*(?:g|克)\s*[:：]?\s*(?:的)?(?:能量)?(?:为|是|含|约|有|标示|标)?\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:kj|千焦)/i) ||
    text.match(/(\d+(?:\.\d+)?)\s*(?:kj|千焦)\s*\/\s*100\s*(?:g|克)/i)

  const consumeGramMatch = text.match(/(?:吃|喝|饮|饮用|食用|摄入|取|拿|每块重|一块重|一块|单块|一份重)\s*(\d+(?:\.\d+)?)\s*(?:g|克)/i)
  const consumeMlMatch = text.match(/(?:吃|喝|饮|饮用|食用|摄入|取|拿|每杯|一杯|一份)\s*(\d+(?:\.\d+)?)\s*(?:ml|毫升)/i)

  if (per100MlMatch && consumeGramMatch) {
    return {
      isFormulaLocked: true,
      content:
        `检测到基准单位不一致：营养表基准为体积（每 100 mL 含 ${per100MlMatch[1]} kJ），而食用量按质量（${consumeGramMatch[1]} g）输入。缺少食品密度时无法直接换算，也不应当作总量计算，请先核对包装单位是否统一。`,
      source: '执行路径：本地确定性规则校验（单位矛盾拦截，未调用云端模型）'
    }
  }
  if (per100GMatch && consumeMlMatch) {
    return {
      isFormulaLocked: true,
      content:
        `检测到基准单位不一致：营养表基准为质量（每 100 g 含 ${per100GMatch[1]} kJ），而食用量按体积（${consumeMlMatch[1]} mL）输入。缺少食品密度时无法直接换算，请先核对包装单位是否统一。`,
      source: '执行路径：本地确定性规则校验（单位矛盾拦截，未调用云端模型）'
    }
  }

  // 提取“每份/每块/每袋/这一份”直接标示的能量（支持冒号与“含”）
  const perServingMatch = text.match(
    /(?:每份|这一份|一份|每块|一块|单份|单块|每袋|每包)\s*(?:(\d+(?:\.\d+)?)\s*(?:g|克|ml|毫升))?\s*[:：]?\s*(?:的)?(?:能量)?(?:已经|本身|直接)?(?:为|是|含|约|有|标示|标)?\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:kj|千焦)/i
  )

  const zeroWeightMatch = text.match(/(?:吃|喝|饮用|食用|每份|一份|一块|单块)\s*0(?:\.0+)?\s*(?:g|克|ml|毫升)/i)
  if (zeroWeightMatch) {
    return {
      isFormulaLocked: true,
      content: '检测到食用量为 0，请先核对实际食用克数/毫升数（须大于 0）后再进行份量换算。',
      source: '执行路径：本地确定性规则校验（无效份重拦截，未调用云端模型）'
    }
  }

  // 4. 检查“同时给出每100g能量与每份能量但数值矛盾”
  if (per100GMatch && perServingMatch) {
    const e100 = Number(per100GMatch[1])
    const srvG = perServingMatch[1] ? Number(perServingMatch[1]) : null
    const eSrv = Number(perServingMatch[2])
    if (srvG && srvG > 0) {
      const expected = (e100 * srvG) / 100
      if (Math.abs(expected - eSrv) > 2) {
        return {
          isFormulaLocked: true,
          content: `检测到基准数值矛盾：按每 100 g 能量 ${e100} kJ 计算，${srvG} g 应为 ${formatNum(expected, 1)} kJ，但输入中每份 ${srvG} g 能量为 ${eSrv} kJ。请先核对原包装标签基准后再复算。`,
          source: '执行路径：本地确定性规则校验（基准矛盾拦截，未调用云端模型）'
        }
      }
    }
  }

  // 5. 模式 A：明确给出“每份/每块能量”（支持：这一份 / 吃两份 / 吃半份 / 吃 N 份 / 吃 X 克）
  if (perServingMatch && !per100GMatch && !per100MlMatch) {
    const srvWeight = perServingMatch[1] ? Number(perServingMatch[1]) : null
    const srvEnergy = Number(perServingMatch[2])
    const weightNote = srvWeight ? `（${srvWeight} g）` : ''

    // 5a. 先检查份数倍率（如“吃两份”“吃半份”“吃3份”）
    const multInfo = parseServingMultiplier(text)
    if (multInfo.status === 'negative') {
      return {
        isFormulaLocked: true,
        content: '食用份数不能为负数，已拒绝计算，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（拒绝负值，未调用云端模型）'
      }
    }
    if (multInfo.status === 'zero') {
      return {
        isFormulaLocked: true,
        content: '食用份数须大于 0，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（无效份数拦截，未调用云端模型）'
      }
    }
    if (multInfo.status === 'valid' && multInfo.mult !== 1) {
      const totalKj = srvEnergy * multInfo.mult
      const totalFmt = formatCalcValue(totalKj)
      const nrv = roundNrv(srvEnergy, 1, multInfo.mult)
      return {
        isFormulaLocked: true,
        content:
          `基准识别：每份${weightNote}能量 ${srvEnergy} kJ，按食用 ${multInfo.label} 计算：\n` +
          `• 能量算式：${srvEnergy} × ${multInfo.mult} ${totalFmt.eq} ${totalFmt.text} kJ\n` +
          `• 能量 NRV%：${totalFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv.eq} ${nrv.fixed2}% → 修约至整数 ${nrv.rounded}%`,
        source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
      }
    }

    // 5b. 若用户指定了与每份不同的具体克重（如“每份50g是690kJ，吃30g多少”）
    const targetEat = text.match(/(?:吃|喝|饮用|食用|摄入)\s*(\d+(?:\.\d+)?)\s*(?:g|克)/i)
    if (srvWeight && targetEat && Number(targetEat[1]) !== srvWeight) {
      const targetG = Number(targetEat[1])
      if (targetG <= 0) {
        return {
          isFormulaLocked: true,
          content: '食用重量须大于 0 g，请核对后重新输入。',
          source: '执行路径：本地确定性规则校验（无效份重拦截，未调用云端模型）'
        }
      }
      const scaled = (srvEnergy * targetG) / srvWeight
      const scaledFmt = formatCalcValue(scaled)
      const nrv = roundNrv(srvEnergy, srvWeight, targetG)
      return {
        isFormulaLocked: true,
        content:
          `基准识别：每份（${srvWeight} g）能量 ${srvEnergy} kJ，按实际食用 ${targetG} g 换算：\n` +
          `• 能量算式：${srvEnergy} × (${targetG} ÷ ${srvWeight}) ${scaledFmt.eq} ${scaledFmt.text} kJ\n` +
          `• 能量 NRV%：${scaledFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv.eq} ${nrv.fixed2}% → 修约至整数 ${nrv.rounded}%`,
        source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
      }
    }

    // 5c. 这一份本身（不重复折半）
    const nrv = roundNrv(srvEnergy)
    return {
      isFormulaLocked: true,
      content:
        `基准识别：标签已按「每份${weightNote}」直接标示能量 ${srvEnergy} kJ，不再重复按每 100 g 折半或缩放。\n` +
        `• 这一份能量：${srvEnergy} kJ\n` +
        `• 这一份能量 NRV%：${srvEnergy} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv.eq} ${nrv.fixed2}% → 修约至整数 ${nrv.rounded}%`,
      source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
    }
  }

  // 6. 模式 B：明确给出“每 100 g 能量”或“每 100 mL 能量”
  if (per100GMatch || per100MlMatch) {
    const isMl = Boolean(per100MlMatch && !per100GMatch)
    const unitLabel = isMl ? 'mL' : 'g'
    const e100 = Number((isMl ? per100MlMatch : per100GMatch)[1])
    const nrv100 = roundNrv(e100)

    // 6a. 检查份数倍率（如“每份50克，吃两份 / 吃半份”“每袋40克吃两袋”）
    const multInfo = parseServingMultiplier(text)
    if (multInfo.status === 'negative') {
      return {
        isFormulaLocked: true,
        content: '食用份数不能为负数，已拒绝计算，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（拒绝负值，未调用云端模型）'
      }
    }
    if (multInfo.status === 'zero') {
      return {
        isFormulaLocked: true,
        content: '食用份数须大于 0，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（无效份数拦截，未调用云端模型）'
      }
    }

    const srvWeightMatch = isMl
      ? text.match(/(?:每份|一份|每袋|一袋|每包|一包|每瓶|一瓶|每杯|一杯|单份|单瓶)\s*(?:重|净含量|约|为|是)?\s*(\d+(?:\.\d+)?)\s*(?:ml|毫升)/i)
      : text.match(/(?:每份|一份|每袋|一袋|每块|一块|每包|一包|单份|单块|单袋)\s*(?:重|净含量|约|为|是)?\s*(\d+(?:\.\d+)?)\s*(?:g|克)/i)

    if (multInfo.status === 'valid') {
      if (srvWeightMatch) {
        const srvWeight = Number(srvWeightMatch[1])
        if (srvWeight <= 0) {
          return {
            isFormulaLocked: true,
            content: `单份重量须大于 0 ${unitLabel}，请核对后重新输入。`,
            source: '执行路径：本地确定性规则校验（无效份重拦截，未调用云端模型）'
          }
        }
        const actualAmt = srvWeight * multInfo.mult
        const actualFmt = formatCalcValue(actualAmt)
        const scaled = (e100 * actualAmt) / 100
        const scaledFmt = formatCalcValue(scaled)
        const nrvScaled = roundNrv(e100, 100, srvWeight, multInfo.mult)
        return {
          isFormulaLocked: true,
          content:
            `基准识别：每 100 ${unitLabel} 能量 ${e100} kJ，单${multInfo.unit} ${srvWeight} ${unitLabel}，食用 ${multInfo.label}。\n` +
            `• 实际食用量：${srvWeight} ${unitLabel} × ${multInfo.mult} ${actualFmt.eq} ${actualFmt.text} ${unitLabel}\n` +
            `• ${actualFmt.text} ${unitLabel} 能量算式：${e100} × (${actualFmt.text} ÷ 100) ${scaledFmt.eq} ${scaledFmt.text} kJ\n` +
            `• ${actualFmt.text} ${unitLabel} 能量 NRV%：${scaledFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrvScaled.eq} ${nrvScaled.fixed2}% → 修约至整数 ${nrvScaled.rounded}%`,
          source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
        }
      }
      // 有份数倍率但缺少每份/每袋克重，绝不猜测份重，要求澄清并仅暂存本次追问所需的基准与份数
      return {
        isFormulaLocked: true,
        pendingServingCalc: {
          e100,
          unitLabel,
          mult: multInfo.mult,
          multUnit: multInfo.unit,
          multLabel: multInfo.label
        },
        content:
          `检测到每 100 ${unitLabel} 能量为 ${e100} kJ，但仅说明了食用份数（${multInfo.label}），缺少单${multInfo.unit}重量（${unitLabel}）。\n` +
          `为避免猜测份重，请直接补充单${multInfo.unit}重量（例如回复“每${multInfo.unit}30${unitLabel}”），我再接着为您计算；如需结束请回复“取消”或直接提新问题。`,
        source: '执行路径：本地确定性规则校验（缺少份重追问，未调用云端模型）'
      }
    }

    let eatAmt = null
    if (!isMl && consumeGramMatch) {
      eatAmt = Number(consumeGramMatch[1])
    } else if (isMl && consumeMlMatch) {
      eatAmt = Number(consumeMlMatch[1])
    } else if (srvWeightMatch) {
      eatAmt = Number(srvWeightMatch[1])
    } else {
      const unitRe = isMl ? /(\d+(?:\.\d+)?)\s*(?:ml|毫升)/gi : /(\d+(?:\.\d+)?)\s*(?:g|克)/gi
      const allAmts = [...text.matchAll(unitRe)].map((m) => Number(m[1]))
      const other = allAmts.find((v) => v !== 100)
      if (other != null) eatAmt = other
    }

    if (eatAmt != null) {
      if (eatAmt <= 0) {
        return {
          isFormulaLocked: true,
          content: `食用量须大于 0 ${unitLabel}，请核对后重新输入。`,
          source: '执行路径：本地确定性规则校验（无效份重拦截，未调用云端模型）'
        }
      }
      const scaled = (e100 * eatAmt) / 100
      const scaledFmt = formatCalcValue(scaled)
      const nrvScaled = roundNrv(e100, 100, eatAmt)
      return {
        isFormulaLocked: true,
        content:
          `基准识别：每 100 ${unitLabel} 能量 ${e100} kJ，实际食用量 ${eatAmt} ${unitLabel}。\n` +
          `• ${eatAmt} ${unitLabel} 能量算式：${e100} × (${eatAmt} ÷ 100) ${scaledFmt.eq} ${scaledFmt.text} kJ\n` +
          `• ${eatAmt} ${unitLabel} 能量 NRV%：${scaledFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrvScaled.eq} ${nrvScaled.fixed2}% → 修约至整数 ${nrvScaled.rounded}%\n` +
          `• （附：每 100 ${unitLabel} 能量 NRV%：${e100} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv100.eq} ${nrv100.fixed2}% → ${nrv100.rounded}%）`,
        source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
      }
    }

    return {
      isFormulaLocked: true,
      content:
        `基准识别：每 100 ${unitLabel} 能量 ${e100} kJ（未提供具体食用量，仅按每 100 ${unitLabel} 复算，不猜测份重）。\n` +
        `• 每 100 ${unitLabel} 能量 NRV%：${e100} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv100.eq} ${nrv100.fixed2}% → 修约至整数 ${nrv100.rounded}%\n` +
        `如需按份换算，请补充具体食用量（例如“每 100 ${unitLabel} ${e100} kJ，吃 30 ${unitLabel} 多少能量”）。`,
      source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
    }
  }

  // 7. 模式 C：仅给出能量总量（未写每份也未写每100g）→ 只按该值复算 NRV%，绝不猜测份重！
  const plainKjMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kj|千焦)/i)
  if (plainKjMatch && /nrv|算|多少|百分|比例|能量|复算|换算/i.test(text)) {
    const kj = Number(plainKjMatch[1])
    const nrv = roundNrv(kj)
    return {
      isFormulaLocked: true,
      content:
        `仅给出能量总量 ${kj} kJ（未说明基准为每份还是每 100 g，仅按该值复算 NRV%，不猜测份重）：\n` +
        `• 能量 NRV%：${kj} ÷ ${NRV_ENERGY_KJ} × 100% ${nrv.eq} ${nrv.fixed2}% → 修约至整数 ${nrv.rounded}%\n` +
        `若需按食用克数换算，请注明“每 100 g 数值”与“实际食用克数”。`,
      source: '执行路径：本地确定性公式计算（未调用云端模型）；依据 GB 28050-2011 附录 A'
    }
  }

  return null
}

/**
 * 检索真实 22 项非遗图册与 3 款平级模拟样例
 */
function findMatchedIchFood(text, ichFoods) {
  const lower = text.toLowerCase()
  let best = null
  let bestLen = 0

  for (const item of ichFoods) {
    const candidates = [
      item.name,
      item.shortName,
      ...(FOOD_ALIASES[item.id] || [])
    ].filter(Boolean)

    for (const alias of candidates) {
      if (lower.includes(alias.toLowerCase()) && alias.length > bestLen) {
        best = item
        bestLen = alias.length
      }
    }
  }
  return best
}

function answerFromIchOrSample(text, ichFoods, samples) {
  const food = findMatchedIchFood(text, ichFoods)
  if (!food) return null

  const sample = samples.find((s) => s.foodId === food.id) || null
  const asksNutritionOrSample = /模拟|标签|能量|nrv|多少|一份|每份|一块|配料|致敏|过敏|营养|蛋白|脂肪|碳水|钠|热|卡|吃\d|半份|两份/i.test(text)
  const asksAllergenOrIngredient = /配料|致敏|过敏|含不含|安全/i.test(text)

  const archiveLink = { label: `查看非遗档案（第 ${food.id} 项）`, href: `/ich-foods?food=${food.id}` }

  // 情况 1：命中三款平级模拟样例（衢州麻饼 / 杭州定胜糕 / 慈城水磨年糕）且询问模拟标签/能量/一份/配料
  if (sample && asksNutritionOrSample) {
    const n = sample.nutrition
    const e100 = Number(n.energyKj)
    const defaultServing = Number(sample.pieceWeight)
    const nrv100 = roundNrv(e100)

    const norm = normalizeQueryText(text)
    const multInfo = parseServingMultiplier(norm)
    const customGramMatch = norm.match(/(?:吃|喝|食用|摄入|按)\s*(\d+(?:\.\d+)?)\s*(?:g|克)/i)

    let targetG = defaultServing
    let weightTitle = `一份（${defaultServing} g）`
    if (multInfo.status === 'negative' || multInfo.status === 'zero') {
      return {
        isFormulaLocked: true,
        content: '食用份数须大于 0，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（无效份数拦截，未调用云端模型）'
      }
    }
    if (customGramMatch) {
      targetG = Number(customGramMatch[1])
      weightTitle = `${targetG} g`
    } else if (multInfo.status === 'valid' && multInfo.mult !== 1) {
      targetG = defaultServing * multInfo.mult
      weightTitle = `${multInfo.label}（${formatNum(targetG, 1)} g）`
    }

    if (targetG <= 0) {
      return {
        isFormulaLocked: true,
        content: '食用重量须大于 0 g，请核对后重新输入。',
        source: '执行路径：本地确定性规则校验（未调用云端模型）'
      }
    }
    const scaledKj = (e100 * targetG) / 100
    const scaledFmt = formatCalcValue(scaledKj)
    const targetFmt = formatCalcValue(targetG)
    const nrvScaled = !customGramMatch && multInfo.status === 'valid'
      ? roundNrv(e100, 100, defaultServing, multInfo.mult)
      : roundNrv(e100, 100, targetG)

    return {
      isFormulaLocked: true,
      content:
        `【教学模拟标签数据，非具体在售商家实物】「${sample.foodName}」（对应目录第 ${food.id} 项，${food.region}）：\n` +
        `• 模拟标签每 100 g 能量：${e100} kJ（按 8400 kJ 复算 NRV% ${nrv100.eq} ${nrv100.fixed2}% → ${nrv100.rounded}%；模拟稿故意标示 ${n.energyNrvLabel}% 供核对练习）\n` +
        `• ${weightTitle}能量算式：${e100} × (${targetFmt.text} ÷ 100) ${scaledFmt.eq} ${scaledFmt.text} kJ\n` +
        `• ${weightTitle}能量 NRV%：${scaledFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrvScaled.eq} ${nrvScaled.fixed2}% → 修约至整数 ${nrvScaled.rounded}%\n` +
        `• 模拟标签配料：${sample.ingredients}\n` +
        `• 模拟标签致敏提示：明确标示「${sample.allergenExplicit}」；可能含有「${sample.allergenMayContain}」。\n` +
        `提示：以上均为教学模拟样例，实际选购请核对具体商品的实物包装标签，不能由传统工艺推断商家配方或过敏安全。`,
      source: `执行路径：本地模拟样例检索 + 确定性公式计算（未调用云端模型）；样例 foodId=${food.id}`,
      links: [
        { label: '查看模拟商品卡', href: `/label/index.html?view=consumer&food=${food.id}` },
        { label: '工坊核对模拟标签', href: `/label/index.html?view=workshop&food=${food.id}` },
        archiveLink
      ]
    }
  }

  // 情况 2：非三款模拟样例，但用户追问配料/过敏安全
  if (!sample && asksAllergenOrIngredient) {
    return {
      isFormulaLocked: false,
      content:
        `【通用非遗技艺档案，目录第 ${food.id} 项】「${food.name}」（${food.region}，${food.level}，${food.unit}）：\n` +
        `• 通用工艺简介：${food.craftIntro}\n` +
        `• 包装与过敏安全边界：该项目前仅收录通用非遗技艺档案，未关联具体商品的预包装标签数据。不能从传统工艺推断某家商户的具体配料表或过敏安全性，实际选购请以实物包装标签为准。`,
      source: `执行路径：本地 22 项非遗档案检索（未调用云端模型）；目录第 ${food.id} 项`,
      links: [archiveLink]
    }
  }

  // 情况 3：通用非遗查询（如“西湖龙井是哪的？”“介绍一下衢州麻饼”）
  const links = [archiveLink]
  let sampleHint = ''
  if (sample) {
    sampleHint = `\n• 关联教学模拟样例：平台提供「${sample.foodName}」模拟标签（每份 ${sample.pieceWeight} g，每 100 g 能量 ${sample.nutrition.energyKj} kJ，仅作核对练习，与具体商家配方无关）。`
    links.push(
      { label: '查看模拟商品卡', href: `/label/index.html?view=consumer&food=${food.id}` },
      { label: '核对模拟标签', href: `/label/index.html?view=workshop&food=${food.id}` }
    )
  }

  return {
    isFormulaLocked: false,
    content:
      `【浙江非遗食品档案，第 ${food.id} 项】${food.name}\n` +
      `• 所属地区与级别：${food.region}，${food.level}（${food.unit}）\n` +
      `• 通用工艺与文化简介：${food.craftIntro}\n` +
      `• 包装资料状态：${food.packagingNote}${sampleHint}\n` +
      `说明：通用工艺档案不代表具体商家的配料或过敏安全，购买预包装食品请以实物标签为准。`,
    source: `执行路径：本地 22 项非遗档案检索（未调用云端模型）；目录第 ${food.id} 项`,
    links
  }
}

/**
 * 优先匹配明确领域知识与过敏边界（优先于口语意图分类，避免内置快捷题与过敏安全边界被误分流）
 */
function matchPriorityDomainKb(normalized, kb) {
  if (!Array.isArray(kb) || kb.length === 0) return null
  const byId = new Map(kb.map((item) => [item.id, item]))
  const q = normalized.toLowerCase()

  const toHit = (item) =>
    item
      ? {
          isFormulaLocked: false,
          intent: item.id,
          content: item.answer,
          source: `执行路径：本地结构化知识检索（未调用云端模型）；${item.source}`,
          links: item.links || []
        }
      : null

  // 1. 致敏原与过敏安全边界（绝不转成热量）
  if (/致敏|过敏|麸质|花生|可能含有|三态/.test(q)) {
    return toHit(byId.get('kb-allergen'))
  }
  // 2. 2025 版新国标与过渡期
  if (/2025|新国标|2027|过渡期|提前执行|饱和脂肪|到期日|新标准|7718/.test(q)) {
    return toHit(byId.get('kb-2025'))
  }
  // 3. 浙江非遗食品调研发现
  if (/调研|问卷|206|ipa|安全有保障/.test(q)) {
    return toHit(byId.get('kb-survey'))
  }
  // 4. 原创 IP 与文创设计
  if (/坛阿鉴|瓯米雀|文创|鉴湖酒礼|姑嫂饼|运河食盒|茶糕|\bip\b/.test(q)) {
    return toHit(byId.get('kb-ip'))
  }
  // 5. 平台定位、网站功能与角色用法（排除具体工坊同步/预览故障求助）
  const isSpecificSyncIssue = /同步|仅本页预览|未同步|改不了|覆盖|没变|替.*发|帮.*发|代.*发|商品卡|还是旧|还是之前/.test(q)
  if (!isSpecificSyncIssue && /网站|平台|食安护航|有哪些功能|怎么用|两大入口/.test(q)) {
    return toHit(byId.get('kb-platform'))
  }
  return null
}

/**
 * 角色感知的普通账号/订单/商城/预约本地导航规则：
 * - 严格避让商品卡同步、拍摄补拍、致敏原与域外无关问句
 * - 只提供实际存在的页面下一步，绝不自动切换角色、不自动执行操作、不谎称已查到实时订单状态、不暴露演示密码
 */
function matchRoleActionNav(normalized, userRole) {
  const q = normalized.toLowerCase()

  // 严格避让商品卡同步、标签核对、拍摄补拍、致敏原及域外主题
  if (/商品卡|工坊卡|核对标签|标签|仅本页预览|同步|配料|营养|反光|模糊|漏拍|少拍|缺页|致敏|过敏/.test(q)) {
    return null
  }
  if (/动车|高铁|火车|机票|航班|车票|座位|退票|明信片|邮票|快递什么时候|天气|股票|电影|治病|降血糖|请假条/.test(q)) {
    return null
  }

  const navSource = '执行路径：本地导航规则（未调用云端模型，不自动切换角色或执行操作）'

  // 1. 购物车
  if (/购物车/.test(q)) {
    if (userRole === 'buyer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-buyer-cart',
        content: '下一步：请直接进入「购物车」查看已加入的商品，并按需前往模拟结算（本问答不会自动下单）。',
        source: navSource,
        links: [{ label: '前往「购物车」', href: '/buyer/cart' }]
      }
    }
    return {
      isFormulaLocked: false,
      intent: 'nav-buyer-cart',
      content: '下一步：购物车仅对买家身份开放，请先前往登录页选择「买家」身份登录，再进入「购物车」查看商品。系统不会自动切换角色。',
      source: navSource,
      links: [{ label: '前往登录 / 选择买家身份', href: '/login' }]
    }
  }

  // 2. 订单查询、确认收货、发货状态与农户订单管理
  if (/订单|确认收货|收货|发货了吗|发没发|怎么发货|给买家发货/.test(q)) {
    const asksBuyerOrder = /买家|确认收货|收货/.test(q)
    const asksFarmerOrder = /农户|工坊|怎么发货|给买家发货|订单管理/.test(q) || (userRole === 'farmer' && !asksBuyerOrder)

    if (asksFarmerOrder && !asksBuyerOrder) {
      if (userRole === 'farmer') {
        return {
          isFormulaLocked: false,
          intent: 'nav-farmer-orders',
          content: '下一步：请前往农户工作台「订单管理」查看订单并执行模拟发货。本离线问答不查询实时订单状态，也不会自动执行发货。',
          source: navSource,
          links: [{ label: '前往农户「订单管理」', href: '/farmer/orders' }]
        }
      }
      return {
        isFormulaLocked: false,
        intent: 'nav-farmer-orders',
        content: '下一步：订单管理与发货操作仅对农户工坊身份开放，请先前往登录页选择「农户工坊」身份登录，再进入「订单管理」查看处理。系统不会自动切换角色。',
        source: navSource,
        links: [{ label: '前往登录 / 选择农户身份', href: '/login' }]
      }
    }

    // 买家查订单 / 确认收货 / 问是否发货（绝不谎称已查到实时订单状态）
    if (userRole === 'buyer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-buyer-orders',
        content: '下一步：请前往买家「我的订单」自行查看订单发货状态或点击「确认收货」。本离线问答无法查询实时订单状态，也不会自动为您确认收货。',
        source: navSource,
        links: [{ label: '前往买家「我的订单」', href: '/buyer/orders' }]
      }
    }
    return {
      isFormulaLocked: false,
      intent: 'nav-buyer-orders',
      content: '下一步：查询订单发货状态或确认收货需使用「买家」身份，请先前往登录页选择买家登录，再进入「我的订单」查看或操作。本离线问答无法查询实时订单状态，也不会自动切换角色。',
      source: navSource,
      links: [{ label: '前往登录 / 选择买家身份', href: '/login' }]
    }
  }

  // 3. 农户发布自家商品
  if (/发布.*商品|上架.*商品|我的发布|发布农产品|发自家商品/.test(q)) {
    if (userRole === 'farmer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-farmer-products',
        content: '下一步：请前往农户工作台「我的发布」发布或管理自家商品；发布后也可在具体商品上点击「核对标签」。',
        source: navSource,
        links: [{ label: '前往「我的发布」', href: '/farmer/products' }]
      }
    }
    return {
      isFormulaLocked: false,
      intent: 'nav-farmer-products',
      content: '下一步：发布自家商品仅对农户工坊身份开放，请先前往登录页选择「农户工坊」身份登录，再进入「我的发布」操作。系统不会自动切换角色。',
      source: navSource,
      links: [{ label: '前往登录 / 选择农户身份', href: '/login' }]
    }
  }

  // 4. 预约专家 / 专家咨询
  if (/预约专家|专家预约|咨询专家|找专家|专家助力/.test(q)) {
    if (userRole === 'buyer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-expert',
        content: '下一步：请前往买家「专家服务」提交咨询问题或发起专家预约（本问答不会自动替您提交预约）。',
        source: navSource,
        links: [{ label: '前往买家「专家服务」', href: '/buyer/expert' }]
      }
    }
    if (userRole === 'farmer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-expert',
        content: '下一步：请前往农户工作台「专家服务」提交咨询问题或发起专家预约（本问答不会自动替您提交预约）。',
        source: navSource,
        links: [{ label: '前往农户「专家服务」', href: '/farmer/expert' }]
      }
    }
    if (userRole === 'expert') {
      return {
        isFormulaLocked: false,
        intent: 'nav-expert',
        content: '下一步：请前往专家工作台「预约管理」查看并处理用户提交的预约请求。',
        source: navSource,
        links: [{ label: '前往专家「预约管理」', href: '/expert/reservations' }]
      }
    }
    return {
      isFormulaLocked: false,
      intent: 'nav-expert',
      content: '下一步：您可以先浏览「专家助力」公开页；如需提交提问或预约专家，请先前往登录页选择买家或农户身份登录（本问答不会自动替您预约）。',
      source: navSource,
      links: [
        { label: '浏览「专家助力」', href: '/expert-help' },
        { label: '前往登录 / 选择角色', href: '/login' }
      ]
    }
  }

  // 5. 下单 / 逛助农商城 / 模拟付款
  if (/怎么下单|如何下单|下单|去商城|助农商城|怎么买东西|模拟付款|怎么支付/.test(q)) {
    if (userRole === 'buyer') {
      return {
        isFormulaLocked: false,
        intent: 'nav-market-order',
        content: '下一步：请前往「助农商城」挑选商品，在商品详情页加入购物车或立即购买并完成本机模拟付款（本问答不会自动下单）。',
        source: navSource,
        links: [
          { label: '前往「助农商城」', href: '/market' },
          { label: '查看「购物车」', href: '/buyer/cart' }
        ]
      }
    }
    return {
      isFormulaLocked: false,
      intent: 'nav-market-order',
      content: '下一步：您可以先浏览「助农商城」查看商品；如需加入购物车、下单或模拟付款，请先前往登录页选择「买家」身份登录（系统不会自动切换角色）。',
      source: navSource,
      links: [
        { label: '前往「助农商城」', href: '/market' },
        { label: '前往登录 / 选择买家身份', href: '/login' }
      ]
    }
  }

  // 6. 登录账号 / 角色切换 / 演示账号说明（绝不直接输出密码）
  if (/怎么登录|如何登录|登录买家|登录农户|登录专家|切换角色|角色切换|角色体验|演示账号|测试账号|登录密码/.test(q)) {
    return {
      isFormulaLocked: false,
      intent: 'nav-login-role',
      content:
        '下一步：请前往「登录页」选择对应身份（买家、农户工坊、专家或管理员）登录，或在成果大厅右上角通过「角色体验」手动切换身份。系统不会自动切换角色，问答回复不直接显示演示密码（手动登录说明请查阅项目根目录 README.md）。',
      source: navSource,
      links: [{ label: '前往登录 / 选择角色', href: '/login' }]
    }
  }

  return null
}

/**
 * 仅针对“系统主动追问单份重量”场景的有限两轮承接：
 * - 支持取消、拒绝负值/0/非法分组/单位冲突
 * - 遇到新算式、新食品名或新问题时返回 null，交由主流程清空暂存并按新问题处理
 */
function tryPendingServingFollowUp(rawText, pending, ichFoods) {
  if (!pending) return null
  const norm = normalizeQueryText(rawText)
  if (!norm) return null

  // 1. 显式取消
  if (/^(?:取消|算了|不用了|不用算了|换一个|重新算|退出|结束)[。！!？?]?$/.test(norm)) {
    return {
      isFormulaLocked: true,
      clearPendingServingCalc: true,
      content: '已取消本次单份重量追问。您可以直接输入新的食品名称、营养算式或平台使用问题。',
      source: '执行路径：本地追问状态已清空（未调用云端模型）'
    }
  }

  // 2. 若包含新的能量/热量数值或提及 22 项非遗食品名，视为新问题（绝不套用上一款食品基准）
  if (/\d+(?:\.\d+)?\s*(?:kj|千焦|kcal|千卡|大卡)/i.test(norm) || findMatchedIchFood(norm, ichFoods)) {
    return null
  }

  // 3. 校验非法千分位分组
  const groupRes = normalizeThousandsGrouping(norm)
  if (!groupRes.ok) {
    return {
      isFormulaLocked: true,
      clearPendingServingCalc: false,
      content: `检测到不规范的数字分组（“${groupRes.badToken}”）。请按规范格式补充单${pending.multUnit}重量（如“每${pending.multUnit}30${pending.unitLabel}”），或回复“取消”。`,
      source: '执行路径：本地确定性规则校验（追问非法分组拦截，未调用云端模型）'
    }
  }
  const text = groupRes.text

  // 4. 拒绝负值（绝不转正）
  const negMatch = text.match(/^(?:每份|一份|每袋|一袋|每块|一块|每包|一包|每瓶|一瓶|每杯|一杯|单份|单块|单袋|单瓶|重量|重|约|是|为)?\s*(?:重|净含量|为|是|约)?\s*(-\s*\d+(?:\.\d+)?)\s*(?:g|克|ml|毫升)?\s*[。！!？?]?$/i)
  if (negMatch) {
    return {
      isFormulaLocked: true,
      clearPendingServingCalc: false,
      content: `检测到负数输入（“${negMatch[1].replace(/\s+/g, '')}”）。单${pending.multUnit}重量不能为负数，系统已拒绝计算且不会转为正数；请核对后输入大于 0 的${pending.unitLabel}数，或回复“取消”。`,
      source: '执行路径：本地确定性规则校验（追问拒绝负值，未调用云端模型）'
    }
  }

  // 5. 匹配明确补充的单份重量与单位
  const weightReply = text.match(
    /^(?:每份|一份|每袋|一袋|每块|一块|每包|一包|每瓶|一瓶|每杯|一杯|单份|单块|单袋|单瓶|重量|重|约|是|为)?\s*(?:重|净含量|为|是|约)?\s*(\d+(?:\.\d+)?)\s*(g|克|ml|毫升)\s*[。！!？?]?$/i
  )
  if (!weightReply) {
    return null
  }

  const srvWeight = Number(weightReply[1])
  const replyIsMl = /ml|毫升/i.test(weightReply[2])
  const replyUnitLabel = replyIsMl ? 'mL' : 'g'

  if (srvWeight <= 0) {
    return {
      isFormulaLocked: true,
      clearPendingServingCalc: false,
      content: `单${pending.multUnit}重量须大于 0 ${pending.unitLabel}，系统已拒绝计算；请核对后重新输入，或回复“取消”。`,
      source: '执行路径：本地确定性规则校验（追问无效份重拦截，未调用云端模型）'
    }
  }

  if (replyUnitLabel !== pending.unitLabel) {
    return {
      isFormulaLocked: true,
      clearPendingServingCalc: false,
      content: `检测到单位不一致：上一轮基准为每 100 ${pending.unitLabel}（${pending.e100} kJ），本次补充的单${pending.multUnit}重量单位为 ${replyUnitLabel}。缺少食品密度时无法直接换算，请核对单位统一后重新输入，或回复“取消”。`,
      source: '执行路径：本地确定性规则校验（追问单位冲突拦截，未调用云端模型）'
    }
  }

  const actualAmt = pending.mult * srvWeight
  const actualFmt = formatCalcValue(actualAmt)
  const scaled = (pending.e100 * actualAmt) / 100
  const scaledFmt = formatCalcValue(scaled)
  const nrvScaled = roundNrv(pending.e100, 100, pending.mult, srvWeight)

  return {
    isFormulaLocked: true,
    clearPendingServingCalc: true,
    content:
      `沿用上一轮基准：每 100 ${pending.unitLabel} 能量 ${pending.e100} kJ，食用 ${pending.multLabel}，本次补充单${pending.multUnit} ${srvWeight} ${pending.unitLabel}：\n` +
      `• 实际食用量：${pending.mult} × ${srvWeight} ${pending.unitLabel} ${actualFmt.eq} ${actualFmt.text} ${pending.unitLabel}\n` +
      `• ${actualFmt.text} ${pending.unitLabel} 能量算式：${pending.e100} × (${actualFmt.text} ÷ 100) ${scaledFmt.eq} ${scaledFmt.text} kJ\n` +
      `• ${actualFmt.text} ${pending.unitLabel} 能量 NRV%：${scaledFmt.text} ÷ ${NRV_ENERGY_KJ} × 100% ${nrvScaled.eq} ${nrvScaled.fixed2}% → 修约至整数 ${nrvScaled.rounded}%`,
    source: '执行路径：本地确定性公式计算（承接上一轮份重追问，未调用云端模型）；依据 GB 28050-2011 附录 A'
  }
}

/**
 * 统一入口：按 追问承接(仅限缺份重) -> 确定性计算 -> 22项非遗与三样例 -> 明确领域知识与过敏边界 -> 本地意图分类 -> 通用知识库 -> 澄清 顺序作答
 */
export function runLocalAiExpert(query, { ichFoods = [], samples = [], kb = [], userRole = null, pendingServingCalc = null } = {}) {
  const raw = String(query || '').trim()
  if (!raw) {
    return {
      isFormulaLocked: false,
      content: '请输入您想了解的浙江非遗食品名称、营养能量算式或平台使用问题。',
      source: '执行路径：本地提示（未调用云端模型）'
    }
  }

  const normalized = normalizeQueryText(raw)
  // 拦截会变成 Infinity 的数值，覆盖单轮提问、教学样例和份重追问。
  if ((normalized.replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).some(token => !Number.isFinite(Number(token)))) {
    return {
      isFormulaLocked: true,
      content: '数值超出计算范围，请核对包装上的数字和单位。',
      source: '执行路径：本地确定性规则校验（数值溢出拦截，未调用云端模型）'
    }
  }

  // 0. 若存在上一轮主动追问单份重量的暂存状态，先尝试承接；若为新问题则清空暂存并走正常路由
  if (pendingServingCalc) {
    const followRes = tryPendingServingFollowUp(raw, pendingServingCalc, ichFoods)
    if (followRes) return followRes
  }

  // 1. 若包含显式 kJ/kcal、负号（含 U+2212）或异常数字分组，先走确定性公式与校验
  const hasExplicitNumericCalc = /-\s*\d|\d+(?:,\d+)+(?:\.\d+)?\s*(?:kj|千焦|kcal|千卡|大卡|g|克|ml|毫升)|\d+(?:\.\d+)?\s*(?:kj|千焦|kcal|千卡|大卡)/i.test(normalized)
  if (hasExplicitNumericCalc) {
    const calcRes = tryEnergyCalculation(raw)
    if (calcRes) return calcRes
  }

  // 2. 优先检索项目真实 22 项非遗图册与 3 款平级样例
  const ichRes = answerFromIchOrSample(normalized, ichFoods, samples)
  if (ichRes) return ichRes

  // 3. 兜底再检查一次计算
  const fallbackCalc = tryEnergyCalculation(raw)
  if (fallbackCalc) return fallbackCalc

  // 4. 明确领域知识与过敏边界优先（确保内置快捷题、国标过渡期、调研发现、文创 IP 与过敏安全边界逐条答到点上）
  const priorityKbRes = matchPriorityDomainKb(normalized, kb)
  if (priorityKbRes) return priorityKbRes

  // 4.5 角色感知的普通账号/订单/购物车/下单/预约专家本地导航（严格避让商品卡同步与拍摄补拍）
  const roleNavRes = matchRoleActionNav(normalized, userRole)
  if (roleNavRes) return roleNavRes

  // 5. 本地训练的字符 n-gram 意图分类模型（处理口语求助：反光/漏拍、工坊卡同步与权限、缺少数值的份量热量求助）
  const intentRes = classifyColloquialIntent(normalized, undefined, { userRole })
  if (intentRes.matched) {
    return {
      isFormulaLocked: false,
      intent: intentRes.intent,
      content: intentRes.content,
      source: intentRes.source,
      links: intentRes.links || []
    }
  }

  // 6. 关键词匹配其余通用知识库（仅在意图分类未命中时，要求多字词，避免单字带偏）
  const lower = normalized.toLowerCase()
  let best = null
  let bestScore = 0
  for (const item of kb) {
    let score = 0
    for (const kw of item.keywords) {
      if (kw.length < 2) continue
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length >= 3 ? 3 : 2
      }
    }
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  }

  if (best && bestScore >= 2) {
    return {
      isFormulaLocked: false,
      intent: best.id,
      content: best.answer,
      source: `执行路径：本地结构化知识检索（未调用云端模型）；${best.source}`,
      links: best.links || []
    }
  }

  return {
    isFormulaLocked: false,
    intent: 'clarify',
    content:
      '我还不能确定您想解决哪类问题，为了不胡乱猜测，请补充一下方向：\n' +
      '1. 拍包装反光、模糊或漏拍了某一面（可告诉我哪一面没拍清）；\n' +
      '2. 工坊确认后为什么没同步到商城（请确认是否登录商品所属农户账号）；\n' +
      '3. 算糕点能量或 NRV%（请提供每 100 g 能量 kJ 与食用克数，或点进“选图自查”）；\n' +
      '4. 查浙江 22 项非遗食品或三款模拟标签（直接输入食品名称即可）。',
    source: '执行路径：本地意图分类低置信澄清（未调用云端模型，不编造数值或结论）',
    links: [
      { label: '浏览 22 项非遗图册', href: '/ich-foods' },
      { label: '去消费者选图自查', href: '/label/index.html?view=consumer&tab=self' }
    ]
  }
}

/**
 * 轻量内存会话控制器（仅在页面内存中暂存单轮“缺份重追问”数值，绝不落盘、不发云端、不保留任意长记忆）
 */
export function createAiExpertSession(getContext) {
  let pendingServingCalc = null

  function clearPending() {
    pendingServingCalc = null
  }

  function getPending() {
    return pendingServingCalc
  }

  function ask(query) {
    const ctx = typeof getContext === 'function' ? getContext() : (getContext || {})
    const res = runLocalAiExpert(query, { ...ctx, pendingServingCalc })
    if (res.pendingServingCalc) {
      pendingServingCalc = res.pendingServingCalc
    } else if (res.clearPendingServingCalc === false) {
      // 保留当前追问状态以等待用户纠正负数/0/单位冲突（或取消/提新问题）
    } else {
      // 完成计算、显式取消或转向新问题时立即清空暂存，避免把上一款食品套到下一款
      pendingServingCalc = null
    }
    return res
  }

  return { ask, clearPending, getPending }
}
