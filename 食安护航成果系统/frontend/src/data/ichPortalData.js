/**
 * 重建说明：原始模块未随仓库提交。图册、标签及商品关联沿用 public/label/data.js。
 * 首页前三张卡片的标题、图片和调研数字取自 资料/成果系统首页.png。
 * 正文、其余专题、文创说明和离线问答依据现有界面、交接说明与原图重写。
 * 问卷原始记录未附在仓库中，以下内容只转述截图摘要。
 */

// index.html 先加载 /label/data.js，再加载 Vue 入口。所有入口共享一份技艺和标签数据。
const { ichFoods, samples } = window.SHIAN_DATA
export const ICH_FOODS_22 = ichFoods

export function linkedSample(product) {
  if (!product?.productId || !product.title) return null
  return samples.find(sample =>
    sample.productId === Number(product.productId) && sample.foodName === product.title
  ) ?? null
}

export const CULTURAL_CREATIONS = [
  {
    id: 'jianhu', title: '鉴湖酒礼', image: '/images/ich/wc-jianhu.jpg',
    unit: '浙中盆地商贸单元', tag: '绍兴黄酒',
    desc: '酒红色盒面印着金色酒坛。细细的水纹从坛底荡开，连向鉴湖两岸的酿酒人家。'
  },
  {
    id: 'gusaobing', title: '姑嫂饼体验盒', image: '/images/ich/wc-gusaobing.jpg',
    unit: '浙北江南水乡单元', tag: '水乡糕点',
    desc: '蓝白线描画出河埠与沿街屋檐。打开盒盖，按图卡认识做饼的工具和步骤。'
  },
  {
    id: 'yunhe', title: '运河食盒', image: '/images/ich/wc-yunhe.jpg',
    unit: '浙东海洋渔俗单元', tag: '水路风物',
    desc: '沿着盒盖上的河道寻访水乡。四个小盒各有一枚食物图案，拼出一桌沿岸风味。'
  },
  {
    id: 'chagao', title: '节气茶糕', image: '/images/ich/wc-chagao.jpg',
    unit: '浙南生态山地单元', tag: '春日茶点',
    desc: '茶叶与新芽落在浅色纸包上，春分和立夏各用一种颜色，拆开一份便读到一个节气。'
  }
]

export const ICH_IP_CHARACTERS = [
  {
    id: 'tanajian', name: '坛阿鉴', region: '绍兴市', ichName: '绍兴黄酒酿制技艺',
    mainImg: '/images/ich/ip-tanajian.jpg', actionImg: '/images/ich/ip-tanajian-2d.jpg',
    story: '头戴红布封口，身披鉴湖水纹。跟着这只小酒坛，从冬日开酿一路看到封坛陈放。'
  },
  {
    id: 'oumique', name: '瓯米雀', region: '温州市', ichName: '温州米塑制作技艺',
    mainImg: '/images/ich/ip-oumique.jpg', actionImg: '/images/ich/ip-oumique-2d.jpg',
    story: '一团米粉捏出圆滚滚的小雀，再添上三色羽冠。它也在页面右下角，陪你读图册、换算每份能量。'
  }
]

export const PORTAL_ARTICLES = [
  {
    id: 'survey', tag: '调研洞察', title: '选购非遗食品，消费者最看重什么？',
    image: '/images/ich/wc-gusaobing.jpg', date: '消费调研，206 份问卷',
    summary: '206 份有效问卷的 IPA 分析显示，受访者重视“安全有保障”和“宣传与实际相符”。',
    content: [
      '项目调研摘要记录了 206 份有效问卷。其中，“安全有保障”的重要性评分为 5.00，“宣传与实际相符”为 4.72。两项分数反映受访者选购时的关注点，不能用于评价某款食品是否安全。',
      '读商品卡时，可以把食品名称、配料和致敏提示逐项对照实物包装。图册介绍一门技艺，商品卡只对应具体包装，二者分开查看。',
      '本页数字引自项目原有调研摘要，未附原始问卷及完整统计表。'
    ],
    actionLabel: '看一张示例商品卡', actionUrl: '/label/index.html?view=consumer&food=9'
  },
  {
    id: 'standards', tag: '食安科普', title: '预包装食品标签换版，工坊需要留意哪些变化？',
    image: '/images/ich/wc-chagao.jpg', date: '国家卫健委，2025 年',
    summary: '工坊准备印制新包装时，如何核对标准版本、日期和营养成分表？',
    content: [
      'GB 7718—2025《预包装食品标签通则》和 GB 28050—2025《预包装食品营养标签通则》的实施日期均为 2027 年 3 月 16 日。',
      '准备换版时，把现有包装、设计稿和产品资料放在一起，分别检查日期标示、致敏物质提示、营养成分表栏目与数据来源。涉及适用范围、豁免和过渡安排时，请逐条查阅正式文本与主管部门公告。',
      '工坊页的教学练习帮助发现漏填和算式错误。印刷前请由专业人员结合实物与适用标准复核。'
    ],
    actionLabel: '打开工坊核对页', actionUrl: '/label/index.html?view=workshop'
  },
  {
    id: 'servings', tag: '读懂标签', title: '一块定胜糕，怎样算出这一份的能量？',
    image: '/images/dingsheng.jpg', date: '商品卡换算示例',
    summary: '先看营养成分表的计量基准，再用一块糕的重量换算。',
    content: [
      '定胜糕的模拟包装写着每 100 克含 1380 千焦能量，一块重 50 克。把 1380 乘以 50，再除以 100，得到一块的能量 690 千焦。',
      '如果营养成分表已经按份列出数值，先核对一份到底有多重。只知道吃了几块，却不知道每块的重量时，请补充克数再算。',
      '示例方便你练习换算。查看自己买的食品时，记得把数字换成手中包装上的数值。'
    ],
    actionLabel: '试算半块和两块', actionUrl: '/label/index.html?view=consumer&food=9'
  },
  {
    id: 'gifts', tag: '非遗文创', title: '从绍兴黄酒到「鉴湖酒礼」，四种风味装进礼盒',
    image: '/images/ich/wc-jianhu.jpg', date: '文创设计成果',
    summary: '四款包装概念设计，串起水乡、海洋、商贸与山地风物。',
    content: [
      '鉴湖酒礼用一只酒坛和几道水纹讲述绍兴的冬酿。姑嫂饼体验盒把水乡街景画在盒内，让人一边打开点心，一边看图认识做饼的步骤。',
      '另一组设计从出行与时令出发。运河食盒用四枚图案标记不同风味，节气茶糕则让春分和立夏各有自己的纸包。',
      '礼盒为包装概念设计。要了解具体商品的配料、规格与食用提示，请核对对应实物。'
    ],
    actionLabel: '放大查看四款礼盒', actionUrl: '/ich-foods#creations'
  },
  {
    id: 'crafts', tag: '寻味浙江', title: '一片龙井茶，怎样炒成扁平的形状？',
    image: '/images/river.webp', date: '传统技艺，杭州',
    summary: '从摊青到辉锅，翻开西湖龙井的技艺档案。',
    content: [
      '采下的嫩叶先摊开，再由制茶人手工炒制。到了辉锅整形这一步，叶片逐渐呈现扁平光滑的外形。',
      '图册还收录了绍兴黄酒、慈城水磨年糕等技艺。可以按城市筛选，也可以直接查找食品名称。'
    ],
    actionLabel: '翻阅龙井档案', actionUrl: '/ich-foods?food=1'
  }
]

// 离线回归直接读取两个数组，保持为可独立解析的数据字面量。
export const AI_EXPERT_QUICK_QUESTIONS = [
  '食安护航怎么用？',
  '1380 kJ 的 NRV% 怎么算？',
  '2025 版新国标何时实施？',
  '调研中大家最看重什么？',
  '坛阿鉴和瓯米雀是谁？'
]

// 实施日期核对自两项标准封面，分别为
// https://cdcp.gd.gov.cn/attachment/0/593/593527/4773893.pdf
// https://cdcp.gd.gov.cn/attachment/0/593/593529/4773905.pdf
export const AI_EXPERT_KB = [
  {
    id: 'kb-platform', keywords: ['食安护航', '两大入口', '平台功能'],
    answer: '工坊及销售者入口可以对照包装核对标签、复算营养数据，人工确认后生成商品卡。消费者可以查看商品卡、按实际食用量换算，也可单独选图自查。非遗图册收录 22 项技艺，其中三项配有模拟标签。',
    source: '使用指南',
    links: [
      { label: '工坊核对', href: '/label/index.html?view=workshop' },
      { label: '消费者看卡', href: '/label/index.html?view=consumer' },
      { label: '浏览图册', href: '/ich-foods' }
    ]
  },
  {
    id: 'kb-allergen', keywords: ['致敏', '过敏', '可能含有', '麸质'],
    answer: '如果包装没有标出某种致敏物质，不能据此判断绝对不含。请分别查看配料表、明确标示的致敏物质和“可能含有”提示。资料缺失时请向生产者核实，传统工艺介绍无法证明某件商品的过敏安全。',
    source: '商品卡致敏提示说明',
    links: [{ label: '选图自查', href: '/label/index.html?view=consumer&tab=self' }]
  },
  {
    id: 'kb-2025', keywords: ['新国标', '过渡期', '2025', '换版'],
    answer: 'GB 7718—2025 和 GB 28050—2025 的实施日期为 2027 年 3 月 16 日。换版时请核对标签日期、致敏物质提示和营养成分表。具体产品的适用要求请查阅标准原文及主管部门公告，页面预审仅供复核参考。',
    source: 'GB 7718—2025、GB 28050—2025 标准封面',
    links: [{ label: '工坊核对', href: '/label/index.html?view=workshop' }]
  },
  {
    id: 'kb-survey', keywords: ['调研', '问卷', '安全有保障'],
    answer: '项目原有的 206 份有效问卷摘要中，“安全有保障”和“宣传与实际相符”的重要性评分分别是 5.00 和 4.72。它们描述受访者的选购关注点，无法证明某款食品的安全性或模型的准确率。',
    source: '项目首页调研摘要，未附原始问卷',
    links: [{ label: '阅读首页专题', href: '/' }]
  },
  {
    id: 'kb-ip', keywords: ['坛阿鉴', '瓯米雀', '文创', '礼盒'],
    answer: '坛阿鉴的造型来自绍兴黄酒坛，瓯米雀取材于温州米塑，也是页面右下角的问答助手。图册里还能看到鉴湖酒礼、姑嫂饼体验盒、运河食盒和节气茶糕四款包装设计。',
    source: '非遗图册：原创形象与礼盒设计',
    links: [{ label: '认识两位角色', href: '/ich-foods#characters' }, { label: '查看礼盒', href: '/ich-foods#creations' }]
  },
  {
    id: 'kb-boundary', keywords: ['补拍', '反光', '缺页', '模糊', '看不清'],
    answer: '请先检查包装的所有面是否拍全。避开反光，将模糊或遗漏的部分重新拍清，特别留意配料表、营养成分表、日期和生产信息。按实物逐项核实后再确认。',
    source: '工坊拍摄与复核指引',
    links: [{ label: '工坊核对', href: '/label/index.html?view=workshop' }]
  },
  {
    id: 'kb-demo-account', keywords: ['角色体验', '演示账号', '登录', '买家', '农户'],
    answer: '请在“角色体验”中选择农户工坊、买家、专家或管理员。手动登录说明见项目 README.md。演示时请使用模拟资料。',
    source: '成果系统使用说明',
    links: [{ label: '角色体验', href: '/login' }]
  }
]
