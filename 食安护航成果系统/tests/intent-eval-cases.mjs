/**
 * 食安护航 · 独立自编模拟口语意图评测题集（与 frontend/src/utils/intentClassifier.js 自编模拟训练集严格分离）
 * 说明：本集为自编模拟题（非真实用户样本或团队实地标注数据），用于检验字符 n-gram 分类器相对原关键词匹配的改进，
 * 以及观察误判与未命中情况；不得作为真实用户在线准确率。
 */

export const INTENT_EVAL_CASES = [
  // 1. 看不清 / 反光 / 漏拍（含评审原题）
  { expected: 'photo_retake_blur_missing', text: '我的包装袋亮得字看不清该怎么办' },
  { expected: 'photo_retake_blur_missing', text: '营养成分那面漏拍了' },
  { expected: 'photo_retake_blur_missing', text: '包装袋反光拍出来白茫茫一片字糊掉了' },
  { expected: 'photo_retake_blur_missing', text: '只拍了正面没拍到背面配料那面要补拍吗' },

  // 2. 工坊卡未同步 / 权限
  { expected: 'workshop_sync_status', text: '我刚点了确认怎么商城商品页还是旧的' },
  { expected: 'workshop_sync_status', text: '工坊卡显示仅本页预览为什么没有同步出去' },
  { expected: 'workshop_sync_status', text: '没登录农户账号能把核对好的卡同步给消费者吗' },
  { expected: 'workshop_sync_status', text: '为什么我的买家身份确认后改不了商城商品卡' },

  // 3. 吃了几块 / 缺少数值的热量求助（含评审原题）
  { expected: 'portion_missing_data', text: '我在小店买的糕点一个多少热量' },
  { expected: 'portion_missing_data', text: '刚吃了三块传统点心想知道大概多少大卡' },
  { expected: 'portion_missing_data', text: '手里这盒老字号米糕吃两块热量高不高' },
  { expected: 'portion_missing_data', text: '外面买的一包糕点没看营养表怎么算一块能量' },

  // 4. 无关 / 超出范围（应澄清，不被单字带偏）
  { expected: 'clarify', text: '今天西湖边会不会下雨' },
  { expected: 'clarify', text: '帮我写一段国庆放假通知' },
  { expected: 'clarify', text: '吃这种传统糕点能不能降血糖' },
  { expected: 'clarify', text: '买火车票怎么退票手续费多少' }
]
