/**
 * 食安护航 · 轻量离线字符 n-gram 朴素贝叶斯意图分类器
 * 说明：
 * - 纯前端离线训练与推理（零外部依赖、零网络调用），基于字符 1/2/3-gram + 拉普拉斯平滑多项式朴素贝叶斯
 * - 仅用于口语求助意图识别与下一步入口引导；严禁编造营养数值、替人发布商品卡或判断过敏安全
 * - 训练语料为自编模拟题（小规模示例集），与 tests/intent-eval-cases.mjs 独立自编模拟测试题严格分离
 */

export const INTENT_LABELS = {
  photo_retake_blur_missing: '拍摄不清或漏拍指引',
  workshop_sync_status: '工坊卡同步与权限说明',
  portion_missing_data: '缺少数值的份量热量求助',
  out_of_domain: '无关或超出范围（需澄清）'
}

// 自编模拟训练集（小规模示例集，与独立自编模拟测试题严格无重复）
export const INTENT_TRAIN_CORPUS = [
  // 1. 看不清 / 反光 / 模糊 / 漏拍
  { intent: 'photo_retake_blur_missing', text: '拍出来的包装反光太严重看不清楚字' },
  { intent: 'photo_retake_blur_missing', text: '袋子皱巴巴的拍糊了数字辨认不出来' },
  { intent: 'photo_retake_blur_missing', text: '塑料膜反光白花花一片怎么拍清楚' },
  { intent: 'photo_retake_blur_missing', text: '背面忘了拍只传了正面行不行' },
  { intent: 'photo_retake_blur_missing', text: '少拍了一面没有拍到配料表怎么办' },
  { intent: 'photo_retake_blur_missing', text: '包装侧面生产许可那块漏掉了需要补拍吗' },
  { intent: 'photo_retake_blur_missing', text: '照片太暗字迹发虚看不清营养表' },
  { intent: 'photo_retake_blur_missing', text: '拍歪了裁掉了一半营养表怎么处理' },
  { intent: 'photo_retake_blur_missing', text: '灯光照在包装袋上反光发白读不出数字' },
  { intent: 'photo_retake_blur_missing', text: '没拍全缺了背面表格能直接出结果吗' },
  { intent: 'photo_retake_blur_missing', text: '外膜反光太刺眼连数字都辨认不出来怎么补救' },
  { intent: 'photo_retake_blur_missing', text: '标签折皱挡住了一角上面字迹读不出来怎么办' },
  { intent: 'photo_retake_blur_missing', text: '只照了正面忘了照配料与营养表那一面能核对吗' },
  { intent: 'photo_retake_blur_missing', text: '缺了一页包装图信息不全可以直接确认生成商品卡吗' },

  // 2. 工坊卡未同步 / 权限 / 仅本页预览
  { intent: 'workshop_sync_status', text: '为什么点了确认生成商城里看不到更新' },
  { intent: 'workshop_sync_status', text: '工坊确认完还是显示仅本页预览没有同步' },
  { intent: 'workshop_sync_status', text: '怎么把核对好的商品卡同步到本机商城' },
  { intent: 'workshop_sync_status', text: '买家账号登录为什么改不了工坊商品卡' },
  { intent: 'workshop_sync_status', text: '未登录状态提交的商品卡会覆盖商城吗' },
  { intent: 'workshop_sync_status', text: '别的农户账号能帮我同步定胜糕商品卡吗' },
  { intent: 'workshop_sync_status', text: '同步失败了刚才改的内容会丢吗' },
  { intent: 'workshop_sync_status', text: '为什么提示非所属工坊不能同步商城' },
  { intent: 'workshop_sync_status', text: '工坊端确认按钮点完商城详情页没变' },
  { intent: 'workshop_sync_status', text: '从图册进去核对怎么没写进商城商品卡' },
  { intent: 'workshop_sync_status', text: '其他商户可以代为发布或修改本店的预包装标签吗' },
  { intent: 'workshop_sync_status', text: '没有商品归属权的作坊能直接推送标签卡吗' },
  { intent: 'workshop_sync_status', text: '在示范练习页填完确认后店铺列表里怎么找不到' },
  { intent: 'workshop_sync_status', text: '新核对完的商品卡为什么顾客看到的还是旧信息' },
  { intent: 'workshop_sync_status', text: '表单核对完了商城前台展示的还是原来的旧卡片' },

  // 3. 吃了几块 / 买的点心多少热量（但缺少每100g或重量数值）
  { intent: 'portion_missing_data', text: '刚吃了一块点心大概有多少热量' },
  { intent: 'portion_missing_data', text: '超市买的一小包糕点吃两块算高热量吗' },
  { intent: 'portion_missing_data', text: '我手里这块传统米糕热量多不多怎么算' },
  { intent: 'portion_missing_data', text: '买了盒老字号点心不知道吃三个有多少大卡' },
  { intent: 'portion_missing_data', text: '路边买的零食没有看数字能帮我算一下热量吗' },
  { intent: 'portion_missing_data', text: '吃半块糕点会摄入多少能量怎么查' },
  { intent: 'portion_missing_data', text: '朋友送的礼盒糕点一块热量是多少' },
  { intent: 'portion_missing_data', text: '我想知道手里这包点心吃一份有多少千焦' },
  { intent: 'portion_missing_data', text: '外面买的非遗小吃没有配料数据能估算热量吗' },
  { intent: 'portion_missing_data', text: '下午吃了两块糕想知道能量占比怎么测' },

  // 4. 超出范围 / 无关问题（需澄清，不乱答）
  { intent: 'out_of_domain', text: '明天杭州天气怎么样要不要带伞' },
  { intent: 'out_of_domain', text: '帮我写一段旅游朋友圈文案' },
  { intent: 'out_of_domain', text: '糖尿病患者能不能吃这种甜点治病' },
  { intent: 'out_of_domain', text: '快递什么时候能送到我家门口' },
  { intent: 'out_of_domain', text: '给我推荐几部好看的电影' },
  { intent: 'out_of_domain', text: '股票今天涨了还是跌了' },
  { intent: 'out_of_domain', text: '这个牌子的老板是谁赚钱吗' },
  { intent: 'out_of_domain', text: '帮我写一份请假条发给老师' }
]

function extractCharNgrams(rawText) {
  const cleaned = String(rawText || '')
    .toLowerCase()
    .replace(/[\s，。！？、,.;:：；!?()（）【】[\]“”"'‘’~～\-—_\/\\]+/g, '')
  const grams = []
  const len = cleaned.length
  for (let i = 0; i < len; i++) {
    grams.push('1:' + cleaned[i])
    if (i + 1 < len) grams.push('2:' + cleaned.slice(i, i + 2))
    if (i + 2 < len) grams.push('3:' + cleaned.slice(i, i + 3))
  }
  return grams
}

/**
 * 从标注语料训练多项式朴素贝叶斯分类器（字符 1/2/3-gram + Laplace 平滑）
 */
export function trainCharNgramClassifier(corpus = INTENT_TRAIN_CORPUS) {
  const classDocCounts = new Map()
  const classTokenTotals = new Map()
  const classTokenCounts = new Map()
  const vocab = new Set()

  for (const row of corpus) {
    const c = row.intent
    classDocCounts.set(c, (classDocCounts.get(c) || 0) + 1)
    if (!classTokenCounts.has(c)) classTokenCounts.set(c, new Map())
    const tokenMap = classTokenCounts.get(c)

    const grams = extractCharNgrams(row.text)
    let total = classTokenTotals.get(c) || 0
    for (const g of grams) {
      vocab.add(g)
      // 2-gram 与 3-gram 赋予更高区分权重，减少单字噪声
      const weight = g.startsWith('1:') ? 1 : g.startsWith('2:') ? 2.2 : 2.5
      tokenMap.set(g, (tokenMap.get(g) || 0) + weight)
      total += weight
    }
    classTokenTotals.set(c, total)
  }

  const classes = Array.from(classDocCounts.keys())
  const totalDocs = corpus.length
  const vocabSize = vocab.size
  const alpha = 0.6

  function predict(query) {
    const grams = extractCharNgrams(query)
    if (grams.length === 0) {
      return { intent: 'out_of_domain', confidence: 0, margin: 0, scores: {} }
    }

    // 检查有多少特征命中词表（完全未命中则直接判为低置信）
    let matchedFeatures = 0
    let matchedBigramOrMore = 0
    for (const g of grams) {
      if (vocab.has(g)) {
        matchedFeatures++
        if (!g.startsWith('1:')) matchedBigramOrMore++
      }
    }
    if (matchedFeatures < 2) {
      return { intent: 'out_of_domain', confidence: 0, margin: 0, scores: {} }
    }

    const logProbs = {}
    let maxLog = -Infinity
    for (const c of classes) {
      const prior = Math.log((classDocCounts.get(c) || 1) / totalDocs)
      const tokenMap = classTokenCounts.get(c)
      const denom = (classTokenTotals.get(c) || 0) + alpha * vocabSize
      let lp = prior
      for (const g of grams) {
        if (!vocab.has(g)) continue
        const w = g.startsWith('1:') ? 1 : g.startsWith('2:') ? 2.2 : 2.5
        const cnt = tokenMap.get(g) || 0
        lp += w * Math.log((cnt + alpha) / denom)
      }
      logProbs[c] = lp
      if (lp > maxLog) maxLog = lp
    }

    // Softmax 归一化得到后验概率
    const scores = {}
    let sumExp = 0
    for (const c of classes) {
      const v = Math.exp(logProbs[c] - maxLog)
      scores[c] = v
      sumExp += v
    }
    for (const c of classes) {
      scores[c] = scores[c] / sumExp
    }

    const ranked = classes
      .map((c) => ({ intent: c, prob: scores[c] }))
      .sort((a, b) => b.prob - a.prob)

    const top1 = ranked[0]
    const top2 = ranked[1] || { prob: 0 }
    const margin = top1.prob - top2.prob

    return {
      intent: top1.intent,
      confidence: top1.prob,
      margin,
      matchedFeatures,
      matchedBigramOrMore,
      scores
    }
  }

  return { predict, classes, vocabSize, trainSize: totalDocs }
}

const defaultModel = trainCharNgramClassifier(INTENT_TRAIN_CORPUS)

/**
 * 主题依据与域外拒识校验：
 * 防止无食品/标签/工坊主题依据的日常闲聊（如购票、明信片、天气等）因局部单字或二字重叠被误判为业务意图
 */
function passesDomainTopicCheck(query, predictedIntent) {
  const q = String(query || '').toLowerCase()

  // 明显属于域外日常主题且不含食品/标签/工坊相关词时直接拒识
  const hasFoodOrLabelDomain = /食品|糕点|点心|零食|小吃|米糕|年糕|麻饼|定胜糕|包装|标签|配料|营养|成分|热量|能量|大卡|千焦|工坊|作坊|农户|商品卡|商城|预审|复核/.test(q)
  const hasUnrelatedTopic = /动车|高铁|火车|机票|航班|车票|座位|选座|退票|地铁|公交|明信片|邮票|寄信|邮寄|快递|天气|下雨|带伞|电影|股票|基金|治病|降血糖|处方|请假条|朋友圈|放假通知/.test(q)
  if (hasUnrelatedTopic && !hasFoodOrLabelDomain) {
    return false
  }

  if (predictedIntent === 'photo_retake_blur_missing') {
    const hasCaptureIssue = /拍|照|反光|白光|眩光|模糊|看不清|辨不出|认不出|读不出|糊|暗|裁|歪|漏|缺|忘|折|皱|遮|挡|亮|白|虚|重拍|补拍|不全/.test(q)
    const hasPackagingSurface = /包装|袋|膜|盒|标签|背标|正标|侧标|背面|正面|侧面|营养|热量|能量|配料|成分|生产许可|生产信息|生产日期|保质期|净含量|表格|字|数字|那一面|那面|一面|一页|缺页|表|写了啥/.test(q)
    return hasCaptureIssue && hasPackagingSurface
  }

  if (predictedIntent === 'workshop_sync_status') {
    // 明确涉及漏拍/少拍/缺页/反光/模糊时归入拍摄补拍指引，不误判为同步问题
    const isPhotoMissingOrBlur = /少拍|漏拍|缺页|没拍全|反光|白光|模糊|拍糊|看不清|折住/.test(q)
    if (isPhotoMissingOrBlur) return false
    const hasWorkshopEntity = /工坊|作坊|农户|商户|商家|商品卡|新卡|这张卡|商城|店铺|商品页|详情页|商品详情|练习|标签|账号|买家|所属/.test(q)
    const hasSyncOrPermAction = /同步|预览|确认|发布|发|改|覆盖|权限|所属|登录|帮|替|代|别的|其他|失败|没变|看不到|没有|旧|之前|原来|更新|核对|填完|做好|生成|没出现|没显示/.test(q)
    return hasWorkshopEntity && hasSyncOrPermAction
  }

  if (predictedIntent === 'portion_missing_data') {
    const hasCaptureGlareBlur = /反光|白光|看不清|辨不出|模糊|拍糊|折住/.test(q)
    if (hasCaptureGlareBlur) return false
    const hasFoodOrEating = /吃|点心|糕|零食|小吃|米糕|饼|年糕|礼盒|食品|食物|一块|两块|三块|半块|一份|一个|一小包/.test(q)
    const hasCalorieCue = /热量|能量|大卡|千焦|卡路里|kcal|kj|占比|高不高|多不多|多少/.test(q)
    return hasFoodOrEating && hasCalorieCue
  }

  return false
}

/**
 * 使用本地训练好的字符 n-gram 分类模型识别常见口语求助意图
 * 返回 matched: false 表示低置信度、缺乏主题依据或无关问题（交由澄清处理）
 */
export function classifyColloquialIntent(query, model = defaultModel, options = {}) {
  const res = model.predict(query)
  // 严格置信度、间隔门槛 + 主题依据/域外拒识：避免把无关问题强行归到业务意图
  const isConfident =
    res.intent !== 'out_of_domain' &&
    res.confidence >= 0.62 &&
    res.margin >= 0.22 &&
    (res.matchedBigramOrMore >= 1 || res.matchedFeatures >= 4) &&
    passesDomainTopicCheck(query, res.intent)

  if (!isConfident) {
    return {
      matched: false,
      predictedIntent: res.intent,
      confidence: res.confidence,
      margin: res.margin
    }
  }

  const intentLabel = INTENT_LABELS[res.intent] || res.intent

  if (res.intent === 'photo_retake_blur_missing') {
    return {
      matched: true,
      intent: res.intent,
      content:
        '下一步：请先展平包装袋并避开灯光直射，补拍完整的正面、背面配料与营养成分表及侧面生产许可信息；若局部仍反光、折皱或漏拍，可在核对页勾选“照片反光或模糊 / 照片缺页”，对照实物包装人工核对数字后再继续。',
      source: `执行路径：本地字符 n-gram 意图分类模型（识别意图：${intentLabel} · 未调用云端模型）`,
      links: [
        { label: '去消费者选图自查（含补拍提示）', href: '/label/index.html?view=consumer&tab=self' },
        { label: '去工坊包装核对', href: '/label/index.html?view=workshop' }
      ]
    }
  }

  if (res.intent === 'workshop_sync_status') {
    const isFarmer = options?.userRole === 'farmer'
    if (isFarmer) {
      return {
        matched: true,
        intent: res.intent,
        content:
          '下一步：请前往农户工作台「我的发布」，找到对应商品并点击「核对标签」，核对确认后商品卡才会主动同步至本机商城。若您是在普通练习页（无商品关联）或他人商品页填表，系统仅在本页预览，不会写入店铺或商城商品卡。',
        source: `执行路径：本地字符 n-gram 意图分类模型（识别意图：${intentLabel} · 未调用云端模型）`,
        links: [{ label: '前往「我的发布」选择商品核对', href: '/farmer/products' }]
      }
    }
    return {
      matched: true,
      intent: res.intent,
      content:
        '下一步：请先登录商品所属的农户工坊账号（或切换至农户工坊角色），再进入「我的发布」选择具体商品点击「核对标签」并确认，商品卡才会同步至本机商城。未登录、买家或其他农户账号在普通练习页或他人商品页确认均仅本页预览，系统不会自动切换身份，也不能替他人发布或覆盖商城商品卡。',
      source: `执行路径：本地字符 n-gram 意图分类模型（识别意图：${intentLabel} · 未调用云端模型）`,
      links: [{ label: '前往登录 / 切换角色', href: '/login' }]
    }
  }

  if (res.intent === 'portion_missing_data') {
    return {
      matched: true,
      intent: res.intent,
      content:
        '下一步：请查看实物包装背面的“每 100 g 能量（kJ）”并核对单块克数，在「消费者选图自查」中填入即可按块即时换算能量（也可直接在此输入如“每100克1380kJ，吃30克多少能量？”）。仅凭品名无法得知具体商品配方与重量，系统不会编造营养数值。',
      source: `执行路径：本地字符 n-gram 意图分类模型（识别意图：${intentLabel} · 未调用云端模型）`,
      links: [
        { label: '去消费者选图自查算一块能量', href: '/label/index.html?view=consumer&tab=self' },
        { label: '先看三款教学模拟商品卡', href: '/label/index.html?view=consumer' }
      ]
    }
  }

  return { matched: false, predictedIntent: res.intent, confidence: res.confidence, margin: res.margin }
}
