/* 食安护航 · 本地数据集（来源：挑战杯 11.25 报告 2.2.1 节 22 项非遗食品目录与 GB 7718/28050-2011 核对规则） */
window.SHIAN_DATA = {
  atlasNotice: "具体某款商品的配料表、致敏原及营养成分须以该商品实物预包装标签为准，两者严格区分。",

  // 22 项浙江非遗食品目录（严格对应 11.25 报告 2.2.1 节清单）
  ichFoods: [
    {
      id: 1,
      name: "绿茶制作技艺（西湖龙井）",
      shortName: "西湖龙井",
      region: "杭州市",
      level: "国家级",
      unit: "浙北江南水乡单元",
      category: "茶叶",
      hasDemoCase: false,
      craftIntro: "杭州传统炒青绿茶技艺，讲究采摘细嫩、摊青适度与手工辉锅整形，呈现扁平光滑、嫩绿鲜爽的江南茶韵。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装茶叶标签资料待工坊试点补充。"
    },
    {
      id: 2,
      name: "绍兴黄酒酿制技艺",
      shortName: "绍兴黄酒",
      region: "绍兴市",
      level: "国家级",
      unit: "浙中盆地商贸单元",
      category: "发酵酒",
      hasDemoCase: false,
      craftIntro: "以鉴湖水、糯米与麦曲为原料，遵循冬酿立冬开酿、落缸发酵、压榨煎酒与陈酿等传统工序。",
      packagingNote: "通用技艺档案；注：酒精度≥0.5% 饮料酒适用 GB 28050 营养标签豁免，酒精度≥10% 可免标保质期。"
    },
    {
      id: 3,
      name: "金华火腿腌制技艺",
      shortName: "金华火腿",
      region: "金华市",
      level: "国家级",
      unit: "浙中盆地商贸单元",
      category: "腌腊肉制品",
      hasDemoCase: false,
      craftIntro: "传统冬腌工艺，经修坯、上盐、洗晒、整形、发酵与竹签闻香检验等多道工序，形成咸鲜醇厚的传统风味。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装切片/礼盒标签资料待后续试点。"
    },
    {
      id: 4,
      name: "五芳斋粽子制作技艺",
      shortName: "嘉兴粽子",
      region: "嘉兴市",
      level: "国家级",
      unit: "浙北江南水乡单元",
      category: "米面制品",
      hasDemoCase: false,
      craftIntro: "以精选糯米、箬叶与经典馅料手工裹扎并文火煮制，体现江南稻作与端午岁时食俗。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装商品标签资料待后续试点。"
    },
    {
      id: 5,
      name: "衢州邵永丰麻饼制作技艺",
      shortName: "邵永丰麻饼",
      region: "衢州市",
      level: "国家级",
      unit: "浙中盆地商贸单元",
      category: "传统糕点",
      hasDemoCase: true,
      craftIntro: "衢州传统炭炉烘烤麻饼工艺，皮薄馅丰、表面满覆芝麻，兼具香酥口感与浙西商贸伴手礼文化。",
      packagingNote: "可选择教学模拟标签，练习配料核对与每份营养换算。示例数据与具体商家配方无关。"
    },
    {
      id: 6,
      name: "义乌红糖制作技艺",
      shortName: "义乌红糖",
      region: "金华市",
      level: "国家级",
      unit: "浙中盆地商贸单元",
      category: "食糖制品",
      hasDemoCase: false,
      craftIntro: "选用当地糖蔗压榨取汁，经连环灶大锅熬煮、赶水起砂与手工切块，保留甘蔗自然焦香。",
      packagingNote: "目前仅收录通用技艺档案；注：固态食糖类适用 GB 7718 保质期豁免。"
    },
    {
      id: 7,
      name: "缙云烧饼制作技艺",
      shortName: "缙云烧饼",
      region: "丽水市",
      level: "国家级",
      unit: "浙南生态山地单元",
      category: "烘焙小吃",
      hasDemoCase: false,
      craftIntro: "以老面发酵面团包入梅干菜与五花肉，贴于特制炭炉内壁烘烤，出炉外酥里嫩、麦香浓郁。",
      packagingNote: "线下多为现制现售；若转为真空预包装产品，需另行补充对应包装样本。"
    },
    {
      id: 8,
      name: "杭州楼外楼传统菜肴烹制技艺",
      shortName: "楼外楼传统菜肴",
      region: "杭州市",
      level: "省级",
      unit: "浙北江南水乡单元",
      category: "传统菜肴",
      hasDemoCase: false,
      craftIntro: "以西湖醋鱼、东坡肉、龙井虾仁等杭帮名菜为代表，注重选料鲜活、火候讲究与江南宴饮文化。",
      packagingNote: "目前仅收录通用技艺档案；堂食菜肴不适用预包装标签通则。"
    },
    {
      id: 9,
      name: "杭州定胜糕制作技艺",
      shortName: "杭州定胜糕",
      region: "杭州市",
      level: "省级",
      unit: "浙北江南水乡单元",
      category: "预包装米面糕点",
      hasDemoCase: true,
      craftIntro: "杭州传统蒸制米糕技艺，常与南宋韩世忠抗金凯旋典故相连，以“一口定胜、万事必胜”为文化寓意。传统以粳米粉、糯米粉拌糖夹豆沙入木模蒸制而成。",
      packagingNote: "可选择教学模拟标签，练习配料核对与每份营养换算。示例数据与具体商家配方无关。"
    },
    {
      id: 10,
      name: "杭州临安山核桃加工技艺",
      shortName: "临安山核桃",
      region: "杭州市",
      level: "省级",
      unit: "浙北江南水乡单元",
      category: "坚果炒货",
      hasDemoCase: false,
      craftIntro: "依托天目山产区小核桃，经采收脱蒲、筛选水煮、调味入味与低温烘炒，呈现香脆微甘的山野风味。",
      packagingNote: "目前仅收录通用技艺档案；预包装坚果涉及坚果类致敏提示。"
    },
    {
      id: 11,
      name: "宁波慈城水磨年糕制作技艺",
      shortName: "慈城水磨年糕",
      region: "宁波市",
      level: "省级",
      unit: "浙东海洋渔俗单元",
      category: "预包装米面制品（备选试点）",
      hasDemoCase: true,
      craftIntro: "以晚粳米浸米、水磨成浆、压滤沥干、蒸粉搡捣并切条成形，质地洁白细腻、久煮不糊。",
      packagingNote: "可选择教学模拟标签，练习配料核对与每份营养换算。示例数据与具体商家配方无关。"
    },
    {
      id: 12,
      name: "宁波宁海麦饼制作技艺",
      shortName: "宁海麦饼",
      region: "宁波市",
      level: "省级",
      unit: "浙东海洋渔俗单元",
      category: "传统面食",
      hasDemoCase: false,
      craftIntro: "以小麦粉包入海苔、虾皮、萝卜丝或肉末等山海风味馅料，手工擀薄烙制，体现浙东渔农饮食特色。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装商品标签资料待后续试点。"
    },
    {
      id: 13,
      name: "温州鱼丸制作技艺",
      shortName: "温州鱼丸",
      region: "温州市",
      level: "省级",
      unit: "浙南生态山地单元",
      category: "水产制品",
      hasDemoCase: false,
      craftIntro: "精选新鲜海鱼剔骨取肉，配姜葱黄酒与番薯粉手工摔打上劲，汆水成条状，鲜嫩弹滑。",
      packagingNote: "目前仅收录通用技艺档案；冷冻预包装涉及鱼类致敏原与贮存温度标示。"
    },
    {
      id: 14,
      name: "温州苍南矾山肉燕制作技艺",
      shortName: "矾山肉燕",
      region: "温州市",
      level: "省级",
      unit: "浙南生态山地单元",
      category: "肉制品",
      hasDemoCase: false,
      craftIntro: "以新鲜猪后腿肉反复木槌捶打成泥，掺番薯粉擀成薄如纸的肉燕皮，包肉馅煮食，爽脆鲜美。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装标签资料待后续试点。"
    },
    {
      id: 15,
      name: "温州米塑制作技艺",
      shortName: "温州米塑",
      region: "温州市",
      level: "省级",
      unit: "浙南生态山地单元",
      category: "民俗米塑",
      hasDemoCase: false,
      craftIntro: "又称“粉塑”，以煮熟米粉团经揉、捏、掐、刻、扮等手法塑成戏曲人物、花鸟瑞兽，与北方“面塑”并称双绝，传统上防蛀与保存难度较大。",
      packagingNote: "目前仅收录通用技艺档案；多为定制工艺食俗品，预包装食品标准适用性需按实际形态判定。"
    },
    {
      id: 16,
      name: "绍兴腐乳制作技艺",
      shortName: "绍兴腐乳",
      region: "绍兴市",
      level: "省级",
      unit: "浙中盆地商贸单元",
      category: "发酵豆制品",
      hasDemoCase: false,
      craftIntro: "传统酱园发酵技艺，经制坯、接种毛霉、搓盐腌坯、配入绍兴黄酒与酒糟装坛后熟，口感绵密醇香。",
      packagingNote: "通用技艺档案；需结合产品分类确认 GB 28050 小食用量豁免边界。"
    },
    {
      id: 17,
      name: "金华浦江一根面制作技艺",
      shortName: "浦江一根面",
      region: "金华市",
      level: "省级",
      unit: "浙中盆地商贸单元",
      category: "传统面食",
      hasDemoCase: false,
      craftIntro: "又称长寿面，手工揉醒搓条盘旋成一根不断的长面，下锅久煮不断，寓意团圆长寿。",
      packagingNote: "目前仅收录通用技艺档案；具体预包装干面/礼盒标签资料待后续试点。"
    },
    {
      id: 18,
      name: "嘉兴南湖船菜烹制技艺",
      shortName: "南湖船菜",
      region: "嘉兴市",
      level: "省级",
      unit: "浙北江南水乡单元",
      category: "传统菜肴",
      hasDemoCase: false,
      craftIntro: "起源于嘉兴南湖画舫宴饮，取材河鲜菱藕与水乡时蔬，讲究清鲜雅致与船宴礼序。",
      packagingNote: "目前仅收录通用技艺档案；餐饮现场烹制菜肴不适用预包装标签规则。"
    },
    {
      id: 19,
      name: "岱山海洋鱼类传统加工技艺",
      shortName: "岱山鱼鲞",
      region: "舟山市",
      level: "省级",
      unit: "浙东海洋渔俗单元",
      category: "水产干制品",
      hasDemoCase: false,
      craftIntro: "舟山群岛渔俗技艺，将鲜捕海鱼剖洗盐渍后借海风日晒成鲞，锁住海产鲜味并延长保存。",
      packagingNote: "目前仅收录通用技艺档案；预包装干制水产品标签资料待后续试点。"
    },
    {
      id: 20,
      name: "湖州丁莲芳千张包子制作技艺",
      shortName: "丁莲芳千张包子",
      region: "湖州市",
      level: "省级",
      unit: "浙北江南水乡单元",
      category: "传统小吃",
      hasDemoCase: false,
      craftIntro: "以薄韧豆皮千张包裹精肉、开洋、干贝等鲜馅，配粗粉丝高汤同煮，为湖州代表性水乡点心。",
      packagingNote: "目前仅收录通用技艺档案；冷冻预包装礼盒标签资料待后续试点。"
    },
    {
      id: 21,
      name: "台州食饼筒制作技艺",
      shortName: "台州食饼筒",
      region: "台州市",
      level: "省级",
      unit: "浙东海洋渔俗单元",
      category: "节庆小吃",
      hasDemoCase: false,
      craftIntro: "以极薄麦饼皮卷入炒米粉、蛋丝、绿豆芽、肉丝与海味等多道时令菜肴，流传戚家军行军粮民俗记忆。",
      packagingNote: "目前仅收录通用技艺档案；多为现制现食，非典型预包装食品。"
    },
    {
      id: 22,
      name: "下沙大麦烧传统酿制技艺",
      shortName: "下沙大麦烧",
      region: "杭州市",
      level: "市级",
      unit: "浙北江南水乡单元",
      category: "蒸馏酒",
      hasDemoCase: false,
      craftIntro: "杭州钱塘下沙沙地传统酿酒技艺，以当地大麦发酵蒸馏，酒体清冽绵甜，承载围垦沙地农耕记忆。",
      packagingNote: "通用技艺档案；高酒精度蒸馏酒适用酒类标签豁免条款。"
    }
  ],

  // foodId 对应图册，productId 仅用于显式从商城商品进入的核对流程。
  samples: [
  {
    foodId: 5, foodName: "衢州麻饼（芝麻味）", workshopName: "衢州点心工坊（模拟）",
    netWeight: "180 g（30 g × 6 份）", pieceWeight: 30, scCode: "SC00000000000005",
    standardCode: "示例编号 A-05（教学用）", dateMode: "see_pack", dateGuideText: "生产日期：见袋底",
    shelfLife: "30 天", storage: "阴凉干燥处保存", producerInfo: "【模拟】点心工坊 · 衢州示例路 5 号 · 000-00000000",
    ingredients: "小麦粉、芝麻、白砂糖、植物油、饮用水、食用盐",
    allergenExplicit: "小麦及其制品、芝麻", allergenMayContain: "可能含有花生",
    nutrition: { energyKj: 1892, energyNrvLabel: 25, proteinG: 9, proteinNrvLabel: 15,
      fatG: 18, fatNrvLabel: 30, carbG: 63, carbNrvLabel: 21, sodiumMg: 160, sodiumNrvLabel: 8 }
  },
  {
    productId: 1, saleUnit: "盒",
    isSample: true,
    sampleBadge: "教学与演示示例（模拟包装数据，非真实在售商品）",
    foodId: 9,
    foodName: "杭州定胜糕（红豆沙味）",
    workshopName: "【模拟示例】钱塘江南米糕工坊（教学演示用）",
    netWeight: "200g（50g × 4块）",
    pieceWeight: 50,
    standardCode: "GB/T 20977（糕点质量通则，模拟引用）",
    scCode: "SC12433010200018",
    dateMode: "see_pack", // "printed" | "see_pack" | "missing"
    dateGuideText: "生产日期：见包装封口处喷码",
    shelfLife: "30天（常温阴凉干燥处）",
    storage: "置于阴凉干燥处，开袋后请尽快食用",
    producerInfo: "【模拟】杭州某某非遗食品工坊 · 浙江省杭州市钱塘区示例路88号 · 0571-00000000",
    ingredients: "粳米粉、糯米粉、白砂糖、红豆沙（红小豆、白砂糖、食用植物油）、饮用水、小麦粉、食用盐",
    allergenExplicit: "含麸质谷物（小麦粉）",
    allergenMayContain: "本生产线也加工含花生、芝麻制品，可能含有微量花生、芝麻",
    // GB 28050-2011 每 100g 营养成分表（刻意构造：能量 1380 kJ 标示 NRV% 18%，实应为 16%）
    nutrition: {
      energyKj: 1380,
      energyNrvLabel: 18, // 刻意构造错误：1380 / 8400 = 16.43% -> 16%
      proteinG: 5.2,
      proteinNrvLabel: 9,
      fatG: 3.6,
      fatNrvLabel: 6,
      carbG: 68.5,
      carbNrvLabel: 23,
      sodiumMg: 125,
      sodiumNrvLabel: 6
    }
  },

  {
    foodId: 11, foodName: "慈城水磨年糕（原味）", workshopName: "宁波米食工坊（模拟）",
    netWeight: "240 g（60 g × 4 份）", pieceWeight: 60, scCode: "SC00000000000011",
    standardCode: "示例编号 A-11（教学用）", dateMode: "see_pack", dateGuideText: "生产日期：见袋身",
    shelfLife: "15 天", storage: "冷藏保存", producerInfo: "【模拟】米食工坊 · 宁波示例路 11 号 · 000-00000000",
    ingredients: "粳米、饮用水", allergenExplicit: "示例标签未标明", allergenMayContain: "可能含有大豆及其制品",
    nutrition: { energyKj: 855, energyNrvLabel: 12, proteinG: 4.2, proteinNrvLabel: 7,
      fatG: 0.6, fatNrvLabel: 1, carbG: 44.7, carbNrvLabel: 15, sodiumMg: 20, sodiumNrvLabel: 1 }
  }
  ],

  // 消费者端独立自查示例（与工坊卡隔离，仅供消费者模式点击试用）
  consumerSample: {
    sampleBadge: "消费者自查示例（模拟数据，与工坊商品卡相互独立）",
    productTitle: "【自查示例】桂花米饼（独立装）",
    pieceWeight: 45,
    ingredients: "糯米粉、粳米粉、白砂糖、饮用水、红豆沙、干桂花、小麦粉、花生碎",
    allergenExplicit: "含麸质谷物（小麦粉）、花生（花生碎）",
    allergenMayContain: "可能含有大豆、芝麻制品",
    energyKj: 1420,
    proteinG: 4.8,
    fatG: 4.2,
    carbG: 69.8,
    sodiumMg: 95
  },

  // GB 28050-2011 官方 NRV 基准值
  nrv2011: {
    energyKj: 8400,
    proteinG: 60,
    fatG: 60,
    carbG: 300,
    sodiumMg: 2000
  }
};
