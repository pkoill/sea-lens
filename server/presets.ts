import type { AnalysisReport, HotTopicItem, PresetSummary, TargetRegion } from '../shared/types.js';

export const REGION_META: Record<
  TargetRegion,
  {
    label: string;
    shortLabel: string;
    certifications: string[];
    platforms: string[];
    paymentTerms: string;
  }
> = {
  us_eu: {
    label: '欧美市场（美/欧/英）',
    shortLabel: '欧美',
    certifications: ['FCC / UL 电气安规', 'CE / RoHS / WEEE', 'FDA / LFGB 食品接触', '欧代 / 美代与 EPR 包装法'],
    platforms: ['Amazon FBA', 'Shopify 独立站', 'Kickstarter 众筹'],
    paymentTerms: '30% T/T 预付 + 70% 见提单副本或信用证（严防纯 OA 60 天账期）',
  },
  sea: {
    label: '东南亚市场（新/马/泰/越/印尼）',
    shortLabel: '东南亚',
    certifications: ['泰国 TISI / 马来 SIRIM', '印尼 SNI / SDPPI', '电压插头（英标三脚/欧标双圆）适配', '清真/本地语包装规范'],
    platforms: ['Shopee', 'TikTok Shop', 'Lazada'],
    paymentTerms: '小额多批预付或平台担保结算，警惕货到付款（COD）拒收率',
  },
  gba_hk: {
    label: '粤港澳双城与转口贸易',
    shortLabel: '粤港澳',
    certifications: ['香港机电工程署 EMSD 电气安全符合声明', '英标 BS 1363 十三安培插头', '繁体中文/英文双语说明书与保修卡'],
    platforms: ['HKTVmall', '港澳线下买手店/百老汇', '香港离岸转口贸易'],
    paymentTerms: '港币/美元离岸 T/T 或本地商业票据，注意清关原产地证（CO）',
  },
  mea_latam: {
    label: '中东与拉美新兴市场',
    shortLabel: '中东/拉美',
    certifications: ['沙特 SABER / GCC G-Mark', '巴西 ANATEL / INMETRO', '阿拉伯语/西语/葡语合规铭牌'],
    platforms: ['Noon', 'Amazon.ae', 'Mercado Libre'],
    paymentTerms: '高比例预付（40%-50% T/T）或保兑不可撤销信用证，防清关弃货',
  },
};

export const PRESET_LIST: PresetSummary[] = [
  {
    key: 'coffee-us-eu',
    mode: 'market',
    region: 'us_eu',
    regionLabel: '欧美市场（美/欧/英）',
    label: '深圳便携意式咖啡机 → 欧美',
    query: '便携意式咖啡机 出海 欧美 亚马逊 独立站',
    tag: '湾区智能硬件',
  },
  {
    key: 'pet-sea',
    mode: 'market',
    region: 'sea',
    regionLabel: '东南亚市场（新/马/泰/越/印尼）',
    label: '智能宠物喂食器 → 东南亚',
    query: '智能宠物喂食器 东南亚 Shopee TikTok Shop 出海',
    tag: '消费电子增量',
  },
  {
    key: 'inquiry-oem',
    mode: 'inquiry',
    region: 'us_eu',
    regionLabel: '欧美市场（美/欧/英）',
    label: '欧美 5,000 台 OEM 急单询盘验真',
    query:
      'Dear Supplier, We are a leading retail distributor in Texas looking for 5,000 units of portable espresso makers with custom logo. Please send your lowest EXW price, 2 free working samples via DHL immediately, and confirm if you accept 100% OA 60 days payment term for our first trial order. Reply urgently with your full product catalog and bank details.',
    tag: '询盘防坑验真',
  },
];

export const PRESET_REPORTS: Record<string, AnalysisReport> = {
  'coffee-us-eu': {
    id: 'preset-coffee-us-eu',
    presetKey: 'coffee-us-eu',
    mode: 'market',
    region: 'us_eu',
    regionLabel: '欧美市场（美/欧/英）',
    query: '便携意式咖啡机 出海 欧美 亚马逊 独立站',
    createdAt: '2026-12-04T22:00:00+08:00',
    dataSource: 'preset_demo',
    engineMode: 'rule_synthesizer',
    degradedNotice: '当前展示为「海镜湾区精选案例库」基准样本。点击上方「实时拉取知乎双源」可直接消耗当日额度调取知乎实时全网与站内情报。',
    overallScore: 68,
    signal: 'amber',
    headlineVerdict: '结构性机会存在，但属于「高客单高退货、认证强门槛」的谨慎通航航线',
    veteranSummary:
      '海外户外露营与车载咖啡场景在欧美保持高增长，独立站与 Kickstarter 众筹起量快；但据深圳硬件代工与跨境大卖复盘，便携加热+高压水泵极易因漏水、电池鼓包和不会清洁引发 12%~18% 高退货率，且欧美食品接触（FDA/LFGB）+ 锂电 UN38.3 认证缺一不可。切忌直接上亚马逊打低价公模战，必须走「差异化自加热温控 + 配件耗材复购」路线。',
    redFlags: [
      '高压水泵+内置锂电属危险品与食品接触双重监管，缺 FDA/LFGB 或 UL/UN38.3 极易被亚马逊直接下架锁仓',
      '公模同质化严重，$49-$69 价格带已被深圳大卖内卷穿底，CPC 广告点击单价居高不下',
      '欧美消费者普遍习惯用 Nespresso 胶囊与细研磨粉，不写清粉碗兼容规格会导致大量“萃取不出油脂”一星差评',
    ],
    opportunities: [
      '$99-$149 中高端「自加热+20Bar 稳压+USB-C 快充」细分区间仍有品牌溢价空间',
      '大湾区顺德/深圳小家电供应链 15 天可快速开模微改，适合先走 Kickstarter 众筹验款回笼现金流',
      '配套硬壳便携包、双阀粉碗与车载支架做 Bundle 套装，可拉高客单价并摊薄 FBA 尾程运费',
    ],
    radar: [
      {
        key: 'compliance',
        label: '合规准入',
        score: 48,
        riskLevel: 'high',
        rationale: '同时触及锂电运输（UN38.3/MSDS）、美欧电气安规（FCC/CE/UL）及食品接触材料（FDA/LFGB），合规成本前置。',
      },
      {
        key: 'margin',
        label: '价格与毛利',
        score: 64,
        riskLevel: 'medium',
        rationale: '公模低价带净利已被广告费吃光；自加热+快充差异化款定价 $119+ 仍可守住 22%-28% 净利。',
      },
      {
        key: 'returns',
        label: '退货可控度',
        score: 52,
        riskLevel: 'high',
        rationale: '密封圈漏水、电池续航衰减与磨豆粗细误操作是三大差评源，需要随箱附带 30 秒图示卡与备用硅胶圈。',
      },
      {
        key: 'localization',
        label: '本土化适配',
        score: 82,
        riskLevel: 'low',
        rationale: '欧美露营、Vanlife、公路旅行与办公室场景清晰，英语视觉素材与兼容 Nespresso 胶囊直击需求。',
      },
      {
        key: 'insider',
        label: '知乎内行评估',
        score: 76,
        riskLevel: 'low',
        rationale: '深圳出海硬件团队普遍认可该品类“众筹好讲故事”，但强烈建议首批备货不超过 1,500 台先测退货率。',
      },
    ],
    confrontations: [
      {
        id: 'cf-1',
        topic: '表面高毛利 vs 真实净利账本',
        globalClaim: '海外消费趋势报道普遍指出便携咖啡机零售价 $99-$159，出厂 BOM 仅 ¥120-¥180，表面毛利高达 65% 以上。',
        zhihuReality: '知乎深圳跨境大卖拆账实测：叠加头程带电海运、Amazon FBA 配送费、旺季 25% ACOS 广告费及 12% 不可售退货损耗后，公模贴牌款真实净利率往往只有 8%-14%。',
        verdict: 'conflict',
        verdictLabel: '双源冲突 · 谨防算错毛利',
        advice: '定价比 BOM 至少放大 4.8 倍以上（建议零售 $119+），并把 12% 退货准备金提前计入定价模型。',
        globalRefUrl: 'https://www.zhihu.com/search?type=content&q=%E4%BE%BF%E6%90%BA%E5%92%96%E5%95%A1%E6%9C%BA+%E5%87%BA%E6%B5%B7',
        zhihuRefUrl: 'https://www.zhihu.com/search?type=content&q=%E6%B7%B1%E5%9C%B3+%E5%B0%8F%E5%AE%B6%E7%94%B5+%E4%BA%9A%E9%A9%AC%E9%80%8A+%E9%80%80%E8%B4%A7%E7%8E%87',
      },
      {
        id: 'cf-2',
        topic: '「带电自加热」到底是卖点还是雷区',
        globalClaim: '欧美露营博主与众筹页面最追捧“冷水 4 分钟直接烧开萃取”，点击转化率是纯手压款的 2.4 倍。',
        zhihuReality: '知乎顺德/深圳家电结构工程师指出：7500mAh 三节电芯满载加热温升极快，若温控 NTC 和泄压阀偷工减料，低温户外环境直接触发保护停机，差评率翻倍。',
        verdict: 'caution',
        verdictLabel: '高转高危 · 工程品控决胜',
        advice: '宁可多花 ¥14 成本上双路 NTC 温控 + 车规级 21700 电芯，并在详情页明确标注「冷水可萃 3-4 杯 / 热水可萃 50+ 杯」管理预期。',
        globalRefUrl: 'https://www.zhihu.com/search?type=content&q=Kickstarter+%E5%92%96%E5%95%A1%E6%9C%BA+%E4%BC%97%E7%AD%B9',
        zhihuRefUrl: 'https://www.zhihu.com/search?type=content&q=%E4%BE%BF%E6%90%BA%E5%92%96%E5%95%A1%E6%9C%BA+%E7%94%B5%E6%B1%A0+%E5%8A%A0%E7%83%AD+%E8%AF%84%E6%B5%8B',
      },
      {
        id: 'cf-3',
        topic: '合规准入与欧洲 EPR/欧代门槛',
        globalClaim: '欧盟新电池法规与亚马逊食品接触类目审核持续收紧，无完整测试报告将触发批量下架。',
        zhihuReality: '知乎跨境合规顾问分享：不少中小工厂只提供过期的旧版 CE 报告，实际抽查时缺 LFGB 食品接触测试和德国 WEEE 注册号，导致整柜货卡在德国海外仓产生高额滞仓费。',
        verdict: 'verified',
        verdictLabel: '双源印证 · 绝对红线',
        advice: '发货前 45 天必须拿到以自有品牌名签发的 FDA/LFGB、FCC/CE-EMC、UN38.3 报告并完成欧代绑定。',
        globalRefUrl: 'https://www.zhihu.com/search?type=content&q=%E6%AC%A7%E7%9B%9F+EPR+%E7%94%B5%E6%B1%A0%E6%B3%95+%E4%BA%9A%E9%A9%AC%E9%80%8A',
        zhihuRefUrl: 'https://www.zhihu.com/search?type=content&q=%E5%B0%8F%E5%AE%B6%E7%94%B5+%E5%87%BA%E6%B5%B7+%E8%AE%A4%E8%AF%81+%E9%81%BF%E5%9D%91',
      },
    ],
    globalEvidence: [
      {
        id: 'ge-1',
        source: 'global',
        title: '北美户外露营与便携咖啡设备市场趋势：自加热与胶囊兼容成为核心增长点',
        summary: '2025-2026 年北美 Vanlife 与轻量化露营渗透率提升，支持 Nespresso 原厂胶囊与现磨咖啡粉双模式、Type-C 车载充电的便携意式机在众筹与 DTC 站客单价集中在 $109-$149。',
        url: 'https://www.zhihu.com/search?type=content&q=%E5%8C%97%E7%BE%8E+%E4%BE%BF%E6%90%BA%E5%92%96%E5%95%A1%E6%9C%BA+%E5%87%BA%E6%B5%B7',
        authorityLevel: '3',
        stance: 'opportunity',
      },
      {
        id: 'ge-2',
        source: 'global',
        title: '亚马逊欧美站带电厨电与食品接触类目合规审核更新',
        summary: '涉及加热与液体的锂电池产品需同时提交 UL 2054 / IEC 62133 电芯安规、UN38.3 航空海运报告，欧洲站需补齐 EPR 包装法、WEEE 电子垃圾与电池法注册号。',
        url: 'https://www.zhihu.com/search?type=content&q=%E4%BA%9A%E9%A9%AC%E9%80%8A+%E9%A3%9F%E5%93%81%E6%8E%A5%E8%A7%A6+UL+%E8%AE%A4%E8%AF%81',
        authorityLevel: '4',
        stance: 'warning',
      },
      {
        id: 'ge-3',
        source: 'global',
        title: 'Kickstarter 咖啡硬件品类 2026 复盘：短视频实拍油脂萃取成为最高转化素材',
        summary: '头部项目普遍在 15 秒内展示户外雪地/车尾箱实拍 20Bar 浓密 Crema 油脂镜头，并搭配便携收纳箱与不锈钢粉锤做 Add-on 增购，将平均客单价拉升 34%。',
        url: 'https://www.zhihu.com/search?type=content&q=Kickstarter+%E7%A1%AC%E4%BB%B6%E5%87%BA%E6%B5%B7+%E5%92%96%E5%95%A1%E6%9C%BA',
        authorityLevel: '3',
        stance: 'fact',
      },
    ],
    zhihuEvidence: [
      {
        id: 'ze-1',
        source: 'zhihu',
        title: '深圳做便携咖啡机出海三年复盘：为什么公模贴牌必死，微创新才能活？',
        summary: '深圳坂田硬件团队真实复盘：第一年拿顺德公模贴牌上 Amazon，CPC 竞价冲到 $2.8 一次点击，加上密封圈渗水和胶囊卡壳退货率飙到 16%，险些亏掉百万；第二年自研可拆洗防漏粉碗+双 NTC 温控后，把退货率压到 4.2% 才稳定盈利。',
        url: 'https://www.zhihu.com/search?type=content&q=%E6%B7%B1%E5%9C%B3+%E4%BE%BF%E6%90%BA%E5%92%96%E5%95%A1%E6%9C%BA+%E5%87%BA%E6%B5%B7+%E5%A4%8D%E7%9B%98',
        authorName: '大湾区硬件出海实录（示范样本）',
        authorBadge: '跨境智能硬件研发',
        voteUpCount: 1284,
        commentCount: 163,
        featuredComments: [
          '血泪教训：老外根本不看厚说明书，盒盖内侧直接印三步大图比客服省一半工单。',
          '一定要把加热冷水能萃几杯写清楚，很多差评是以为满电能烧十杯冷水。',
        ],
        stance: 'warning',
      },
      {
        id: 'ze-2',
        source: 'zhihu',
        title: '小家电出海欧美：哪些认证工厂说“没问题”其实最容易翻车？',
        summary: '很多白牌厂给的是“老型号壳体”的 CE-LVD 报告，换了电芯或加热丝后完全不对应；且欧美亚马逊现在用 AI 扫检测机构资质，非 ISO 17025 实验室出具的报告会被直接打回。',
        url: 'https://www.zhihu.com/search?type=content&q=%E5%B0%8F%E5%AE%B6%E7%94%B5+%E5%87%BA%E6%B5%B7+CE+FCC+FDA+%E9%81%BF%E5%9D%91',
        authorName: '合规实验室老周（示范样本）',
        authorBadge: '电子安规认证工程师',
        voteUpCount: 842,
        commentCount: 94,
        featuredComments: ['带锂电的厨电走海运危险品柜订舱要提前三周，旺季特别紧。'],
        stance: 'warning',
      },
      {
        id: 'ze-3',
        source: 'zhihu',
        title: '珠三角小家电如何用众筹+独立站绕开亚马逊低价卷王？',
        summary: '实操路径：先找 30 个北美户外/露营垂类 KOC 寄样拍真实实测，积累 8,000+ 邮箱线索再开 Kickstarter，靠众筹背书反哺 Shopify 独立站与线下精品买手店，客单价稳在 $129 以上。',
        url: 'https://www.zhihu.com/search?type=content&q=%E7%8F%A0%E4%B8%89%E8%A7%92+%E5%B0%8F%E5%AE%B6%E7%94%B5+%E7%8B%AC%E7%AB%8B%E7%AB%99+%E4%BC%97%E7%AD%B9',
        authorName: '出海品牌增长笔记（示范样本）',
        authorBadge: 'DTC 品牌操盘手',
        voteUpCount: 615,
        commentCount: 57,
        stance: 'opportunity',
      },
    ],
    drafts: [
      {
        tone: 'western_pro',
        toneLabel: '欧美商务专业版（邮件 / 独立站合作）',
        subject: 'Self-Heating 20-Bar Portable Espresso Maker | Certified (FDA/CE/UN38.3) & Low-Return Design',
        body: `Hi [Partner Name],

We are a Shenzhen-based specialty coffee hardware team built for outdoor and mobile brewing scenarios.

Unlike generic white-label units that struggle with leaks and cold-weather shutdowns, our 20-bar portable espresso maker is engineered around the three issues EU/US buyers care about most:
1. True Cold-Water Self-Heating: Dual-NTC thermal protection with automotive-grade 21700 cells (3-4 hot extractions from cold water, 50+ with hot water).
2. Full Compliance Ready: Valid ISO 17025 test reports covering FDA/LFGB food-contact materials, CE/FCC, and UN38.3 battery transport.
3. Return-Rate Control: Dual-compatible Nespresso capsule + ground coffee basket, plus a quick-start lid diagram and spare silicone seal in every box.

We offer low-MOQ pilot runs (from 500 units) with full OEM/ODM customization and 7-day sample dispatch from Shenzhen. Would you like our spec sheet and landed-cost breakdown for your target region?

Best regards,
[Your Name] | Greater Bay Area Hardware Team`,
        strategyNotes: [
          '开篇直接回应欧美买家最担心的「漏水、低温停机、认证不全」三大隐性顾虑，拉开与低价白牌的距离',
          '明确写清冷水 3-4 杯 / 热水 50+ 杯的预期边界，避免后期退货与索赔争议',
        ],
      },
      {
        tone: 'gba_concise',
        toneLabel: '粤港澳买手/贸易商简明版',
        subject: '【深圳自研新品】20Bar 自加热便携意式咖啡机｜全套认证齐全・支持小单试销',
        body: `您好 [联系人]，

我们是深圳大湾区智能小家电研发团队，现重点推出面向欧美及港澳高端户外/通勤场景的 20Bar 自加热便携意式咖啡机。

核心卖点与风控亮点：
- 解决行业高退货痛点：采用防漏双密封结构与双路 NTC 温控，实测将同类 12%+ 退货率压降至 5% 以内；
- 合规文件齐备：具备 FDA/LFGB 食品接触、CE/FCC 及锂电 UN38.3 完整报告，可直接对接欧美线上及港澳精品渠道；
- 供货灵活：深圳直发样机 3 日内送达香港/珠三角，首批试单支持 300-500 台灵活起订及英标/美标/欧标配件定制。

如需实测样机、认证目录或 FOB 深圳/香港交货报价单，欢迎随时回复安排寄样。

顺祝商祺
[你的姓名]`,
        strategyNotes: [
          '港粤渠道重效率与现货交付能力，重点突出“3 日寄样、FOB 深圳/香港、认证齐全、低退货率”',
        ],
      },
      {
        tone: 'sea_direct',
        toneLabel: '东南亚渠道/达人分销直给版',
        subject: 'High-Margin Travel Espresso Maker for Café & Camping Creators | Ready Stock + Fast Shipping',
        body: `Hello [Name],

Looking for a high-conversion coffee gadget that stands out on video?

Our 20-Bar Portable Self-Heating Espresso Maker brews rich crema espresso in your car, office, or campsite in just 4 minutes—compatible with both coffee capsules and ground coffee.

Why sellers & creators love it:
- Visual Wow Factor: Thick golden crema on camera in 15 seconds, ideal for TikTok & Reels demos.
- Worry-Free Quality: Leak-proof basket, USB-C fast charging, and easy 10-second rinse.
- Flexible Support: Ready-to-ship trial packs, localized English/local quick-guide cards, and fast Shenzhen-to-SEA logistics.

Reply "CATALOG" and I will send over our demo video, wholesale tiers, and sample shipping option today!

Warm regards,
[Your Name]`,
        strategyNotes: [
          '东南亚分销商和短视频达人最看重“镜头视觉冲击力（15 秒出油脂）+ 快速履约 + 低门槛试单”',
        ],
      },
    ],
    checklist: [
      {
        id: 'ck-1',
        category: '合规准入',
        title: '核验 ISO 17025 实验室出具的 FDA / LFGB 食品接触报告',
        detail: '确保证书型号、材质（不锈钢内胆/硅胶圈/PPSU）与大货 BOM 完全一致，不套用工厂旧证书。',
        priority: 'must',
      },
      {
        id: 'ck-2',
        category: '锂电物流',
        title: '备齐 UN38.3、MSDS 与 IEC 62133 电芯安规报告',
        detail: '含内置锂电池的加热设备走海运/空运需提前向货代报备带电危险品属性，预留 2-3 周订舱期。',
        priority: 'must',
      },
      {
        id: 'ck-3',
        category: '欧洲税务',
        title: '注册欧代（EU Rep）、德国 WEEE 及包装法/电池法 EPR',
        detail: '欧洲站无欧代和 EPR 标识将无法入仓，外箱与机身丝印必须按规范印制 CE 与垃圾桶标识。',
        priority: 'must',
      },
      {
        id: 'ck-4',
        category: '退货防控',
        title: '在彩盒内盖印制「3 步防漏与冷水/热水杯数说明」大图标',
        detail: '随箱赠送 1 枚备用食品级密封圈与粉刷，可显著降低因操作误解导致的一星退货。',
        priority: 'recommended',
      },
      {
        id: 'ck-5',
        category: '财务测算',
        title: '用「12% 退货损耗 + 25% 广告费」反推最低安全售价',
        detail: '确保落地毛利可覆盖 FBA 配送费、带电头程和旺季广告波动，严防低价倾销亏损。',
        priority: 'must',
      },
      {
        id: 'ck-6',
        category: '冷启动',
        title: '首批控制在 500-1,500 台，先用 30 位垂类 KOC 实测验品控',
        detail: '在真实低温/车载环境收集前 100 名用户反馈，快速迭代固件与密封件后再大批量翻单。',
        priority: 'recommended',
      },
    ],
  },

  'pet-sea': {
    id: 'preset-pet-sea',
    presetKey: 'pet-sea',
    mode: 'market',
    region: 'sea',
    regionLabel: '东南亚市场（新/马/泰/越/印尼）',
    query: '智能宠物喂食器 东南亚 Shopee TikTok Shop 出海',
    createdAt: '2026-12-04T22:00:00+08:00',
    dataSource: 'preset_demo',
    engineMode: 'rule_synthesizer',
    degradedNotice: '当前展示为「海镜湾区精选案例库」基准样本。点击上方「实时拉取知乎双源」可实时调取知乎开放接口更新研判。',
    overallScore: 76,
    signal: 'green',
    headlineVerdict: '东南亚「人宠精致化」爆发窗口期，适合湾区物联供应链快速切入（注意防潮防蚁与低价分层）',
    veteranSummary:
      '曼谷、吉隆坡、新加坡和胡志明市年轻白领养猫渗透率高速攀升，TikTok Shop 短视频演示“远程语音喊猫吃饭+高清夜视”转化极高。但知乎一线东南亚卖家提醒：东南亚常年高温高湿+蚂蚁猖獗，普通喂食器不带强密封防蚁和干湿分离极易受潮发霉被差评；且定价必须按国家分层（新马打 $45-$69 品牌款，泰越印尼打 $22-$35 高性价比基础款）。',
    redFlags: [
      '东南亚高温高湿且蚂蚁极多，粮桶与出粮口若无密封硅胶圈+干燥剂槽，3 天即长虫受潮引发集中差评',
      '部分国家 COD（货到付款）退拒签率偏高，高客单智能款建议关闭高风险区域 COD 或做本地仓预审',
      'Wi-Fi 配网若只支持复杂中文 App 或 5GHz 不兼容，当地用户配网失败直接退货',
    ],
    opportunities: [
      '深圳/东莞涂鸦/ESP32 方案极其成熟，开发支持「英/泰/马来/越南多语 App + 一键蓝牙辅助配网」成本极低',
      'TikTok Shop 挂宠物博主真实喂猫短视频（特别是「出差 3 天不断电双供电」痛点），自然流转化率远高于图文',
      '马来西亚/泰国英标三脚与欧标双圆插头原厂直配，可做「防蚂蚁不锈钢碗+半年装干燥剂」捆绑复购',
    ],
    radar: [
      {
        key: 'compliance',
        label: '合规准入',
        score: 71,
        riskLevel: 'medium',
        rationale: '新加坡/马来对无线射频（IMDA/SIRIM）与电源适配器有认证要求，建议优先采用已过当地认证的外置 5V USB 供电方案绕开强电认证。',
      },
      {
        key: 'margin',
        label: '价格与毛利',
        score: 78,
        riskLevel: 'low',
        rationale: '带摄像头+语音款在新马泰售价可达 ¥260-¥420，珠三角成熟主板方案 BOM 控制在 ¥85-¥125，空间健康。',
      },
      {
        key: 'returns',
        label: '退货可控度',
        score: 72,
        riskLevel: 'medium',
        rationale: '卡粮、Wi-Fi 断连、防潮不佳是主要售后源；采用软硅胶叶轮+断电干电池双供电可大幅降退货。',
      },
      {
        key: 'localization',
        label: '本土化适配',
        score: 74,
        riskLevel: 'medium',
        rationale: '必须补齐泰语/马来语/越南语短视频字幕与客服话术，并针对东南亚防蚁防潮气候做卖点重构。',
      },
      {
        key: 'insider',
        label: '知乎内行评估',
        score: 84,
        riskLevel: 'low',
        rationale: '知乎出海东南亚卖家普遍认为宠物智能硬件仍是少有的“客单价高、达人好拍内容”的蓝海细分类目。',
      },
    ],
    confrontations: [
      {
        id: 'pet-cf-1',
        topic: '「全东南亚统一卖 $60」vs 消费力严重分层',
        globalClaim: '宏观报告常将东南亚视为 6 亿人口统一高增长宠物蓝海，强调智能硬件渗透率不足 5%。',
        zhihuReality: '知乎东南亚 Shopee/TikTok 操盘手实测：新加坡/马来接受 $45-$75 带摄像头高端款，但泰国/越南/印尼走量主力是 $19-$32 定时基础款，拿高价款硬推印尼几乎动销为零。',
        verdict: 'conflict',
        verdictLabel: '双源冲突 · 必须分国分层',
        advice: '采用“一壳双板”策略：同一套深圳防潮私模，配普通定时板打泰越印尼，配摄像头+Wi-Fi 板主攻新马。',
      },
      {
        id: 'pet-cf-2',
        topic: '卖「AI 识别猫咪」vs 东南亚刚需「防蚂蚁+防潮+停电不断粮」',
        globalClaim: '国内品牌宣传多聚焦于“AI 宠物进食数据图表”和复杂健康报告。',
        zhihuReality: '知乎在曼谷/吉隆坡养猫的答主吐槽：东南亚真正让人崩溃的是雨季停电、猫粮 48 小时受潮招蚂蚁，解决密封防蚁+干电池备份比花哨 AI 曲线管用十倍。',
        verdict: 'caution',
        verdictLabel: '本土错位 · 重构核心卖点',
        advice: '详情页前 3 屏主攻「三重密封防蚁 + 5V USB+电池双供电防停电 + 不锈钢防黑下巴食盆」。',
      },
    ],
    globalEvidence: [
      {
        id: 'pet-ge-1',
        source: 'global',
        title: '东南亚宠物经济 2026 趋势：泰国与马来西亚猫经济增速领跑区域市场',
        summary: '都市单身青年与公寓养猫群体扩张，推动智能喂食器、自动饮水机在 Shopee 与 TikTok Shop 的 GMV 保持高双位数增长。',
        url: 'https://www.zhihu.com/search?type=content&q=%E4%B8%9C%E5%8D%97%E4%BA%9A+%E5%AE%A0%E7%89%A9%E7%BB%8F%E6%B5%8E+%E6%99%BA%E8%83%BD%E5%96%82%E9%A3%9F%E5%99%A8',
        authorityLevel: '3',
        stance: 'opportunity',
      },
      {
        id: 'pet-ge-2',
        source: 'global',
        title: 'TikTok Shop 东南亚站宠物家电带货规则与本地仓履约要求',
        summary: '智能家居小件在本地海外仓发货转化率较跨境直邮高 40% 以上，同时平台加强对带无线射频模块产品的本地合规抽检。',
        url: 'https://www.zhihu.com/search?type=content&q=TikTok+Shop+%E4%B8%9C%E5%8D%97%E4%BA%9A+%E5%AE%A0%E7%89%A9+%E6%9C%AC%E5%9C%B0%E4%BB%93',
        authorityLevel: '3',
        stance: 'fact',
      },
    ],
    zhihuEvidence: [
      {
        id: 'pet-ze-1',
        source: 'zhihu',
        title: '做东南亚跨境宠物智能硬件一年：这些细节国内根本想不到',
        summary: '实测最致命的三件事：第一是热带气候蚂蚁会顺着电源线爬进粮桶，必须加防蚁挡板和密封条；第二是很多用户家路由器双频合一，App 不做蓝牙辅助配网售后能把人逼疯；第三是用 5V Type-C 外接电源比内置高压电源省掉一大半安规认证费。',
        url: 'https://www.zhihu.com/search?type=content&q=%E4%B8%9C%E5%8D%97%E4%BA%9A+%E5%AE%A0%E7%89%A9%E5%96%82%E9%A3%9F%E5%99%A8+%E5%87%BA%E6%B5%B7+%E9%81%BF%E5%9D%91',
        authorName: '东莞物联出海日记（示范样本）',
        authorBadge: '物联网宠物硬件产品经理',
        voteUpCount: 936,
        commentCount: 112,
        featuredComments: ['在泰国卖喂食器，送一包防咬编织线+三片干燥剂，好评率能涨一大截。'],
        stance: 'opportunity',
      },
    ],
    drafts: [
      {
        tone: 'sea_direct',
        toneLabel: '东南亚 Shopee / TikTok 达人建联版',
        subject: 'Free Sample: Anti-Ant & Moisture-Lock Smart Cat Feeder (20% Commission)',
        body: `Hi [Creator Name],

We love your adorable cat videos! We are launching our upgraded Tropical-Ready Smart Pet Feeder in SEA—specifically built for humid weather:
- Triple-Seal Anti-Ant & Moisture Lock (keeps kibble crunchy even in rainy season)
- Dual Power Backup (USB-C + AA batteries, never misses a meal during power cuts)
- 1-Tap Bluetooth Wi-Fi Setup + 1080P Night Vision & Voice Call

We'd love to send you a free sample from our local warehouse + offer 20% affiliate commission and ad-boost support for top-performing clips.

Reply with your shipping details if you'd like your fur baby to try it out!`,
        strategyNotes: ['直击东南亚养猫达人最懂的热带痛点「防蚁防潮+停电备份」，不讲晦涩技术词'],
      },
      {
        tone: 'western_pro',
        toneLabel: '欧美/新加坡商超代理专业版',
        subject: 'OEM/ODM Smart Pet Feeder — Tropical Anti-Moisture Architecture & Low-Voltage USB-C',
        body: `Dear [Buyer Name],

We specialize in IoT pet care devices manufactured in the Greater Bay Area (Shenzhen/Dongguan). Our modular smart feeder platform supports one shared anti-moisture housing across two PCB tiers—timed-only for entry-level volume and 1080P camera + dual-band Bluetooth-assisted pairing for premium retail.

Using a 5V USB-C low-voltage power input simplifies regional electrical compliance while pairing with battery backup for uninterrupted feeding. Sample kits and localized packaging options are available within 5 days.

Best regards,
[Your Name]`,
        strategyNotes: ['强调「一壳双板」降低渠道商备货与认证门槛'],
      },
      {
        tone: 'gba_concise',
        toneLabel: '港粤渠道/跨境贸易简明版',
        subject: '【防潮防蚁私模】东南亚热销智能宠物喂食器・支持贴牌与一壳双方案',
        body: `您好 [联系人]，

针对东南亚及港澳潮湿气候，我们基于深圳成熟物联方案推出防蚁密封智能宠物喂食器：
1. 三重硅胶密封+独立干燥剂盒，解决热带猫粮受潮招蚁核心痛点；
2. 5V USB-C 供电+干电池备份，规避复杂高压安规认证，快速铺货新马泰及港澳；
3. 支持同款模具选配基础定时版或高清摄像头版，便于按不同站点消费力分层定价。

欢迎联系获取 BOM 配置表、多语 App 演示与拿样方案。`,
        strategyNotes: ['简明聚焦「低认证门槛+多站点分层打法」'],
      },
    ],
    checklist: [
      {
        id: 'pck-1',
        category: '气候适配',
        title: '验证出粮口硅胶翻板密封与粮桶顶部防潮干燥盒',
        detail: '在高温高湿环境下进行 72 小时防潮实测，避免猫粮软化卡粮。',
        priority: 'must',
      },
      {
        id: 'pck-2',
        category: '安规降本',
        title: '优先采用 5V USB-C 低压供电接口+防咬编织线',
        detail: '避免内置高压电源模块，大幅缩短马来 SIRIM / 泰国 TISI 准入周期并降低成本。',
        priority: 'must',
      },
      {
        id: 'pck-3',
        category: '配网体验',
        title: '支持 BLE 蓝牙辅助配网并兼容 2.4G/5G 混合路由器',
        detail: '解决海外用户不会手动切换 2.4GHz Wi-Fi 导致的“无法连接”差评。',
        priority: 'must',
      },
      {
        id: 'pck-4',
        category: '运营风控',
        title: '按国家分层 SKU，高客单款管控 COD 货到付款风险',
        detail: '新马主打摄像头高毛利款，泰越印尼主打定时高性价比款并前置做好短视频达人寄样。',
        priority: 'recommended',
      },
    ],
  },

  'inquiry-oem': {
    id: 'preset-inquiry-oem',
    presetKey: 'inquiry-oem',
    mode: 'inquiry',
    region: 'us_eu',
    regionLabel: '欧美市场（美/欧/英）',
    query:
      'Dear Supplier, We are a leading retail distributor in Texas looking for 5,000 units of portable espresso makers with custom logo. Please send your lowest EXW price, 2 free working samples via DHL immediately, and confirm if you accept 100% OA 60 days payment term for our first trial order. Reply urgently with your full product catalog and bank details.',
    createdAt: '2026-12-04T22:00:00+08:00',
    dataSource: 'preset_demo',
    engineMode: 'rule_synthesizer',
    degradedNotice: '当前展示为「海镜询盘照妖镜」高危骗局/套价示范样本。粘贴你自己的真实海外英文询盘即可实时核验。',
    overallScore: 24,
    signal: 'red',
    headlineVerdict: '极高风险警报：典型「大单诱饵 + 骗免样 + 首单 100% OA 60 天账期」高危询盘，严禁直接寄免费样或放账',
    veteranSummary:
      '外贸老炮一眼就能看出至少 4 处致命破绽：首单就开口 5,000 台却未提供任何具体技术规格、电压插头、目标认证或公司官网；同时要求立刻 DHL 寄 2 台免费样机、索要银行账户信息，并在首次合作就要求 100% OA 60 天赊销。无论对方是专业骗样党、同行套底价，还是准备货到拒付的空壳贸易商，都不应直接报底价或答应赊销。',
    redFlags: [
      '「首单 100% OA 60 天账期」是外贸坏账头号杀手，无中信保授信及老客户背书严禁承接',
      '开口 5,000 台定制 Logo 却只字不提插头制式、UL/FCC 认证、包装彩盒与目标交付港，明显缺乏真实买手专业度',
      '催促“立即寄 2 台免费样机+发银行资料”，高度吻合广交会/B2B 平台高发骗样与商业钓鱼特征',
    ],
    opportunities: [
      '若对方真是新入行的真买家（仅是不懂外贸行规），可通过“专业反试探 4 问 + 收费打样（下单抵扣）”低成本筛出真伪',
      '用阶梯报价（500 / 2,000 / 5,000 台）与 30% T/T 定金条款立住专业工厂人设，反而能赢得真大买家的尊重',
    ],
    inquiryAudit: {
      authenticityScore: 22,
      buyerProfile: '高度疑似“大单画饼骗样 / 竞争对手套底价 / 高违约风险空壳中间商”（未披露公司域名、历史进口记录与具体产品规格）',
      suspiciousSignals: [
        '高额首单诱惑（5,000 units）+ 缺乏一切技术/认证/包装细节',
        '要求“2 free working samples via DHL immediately”（连运费都不愿承担）',
        '首次试单即要求 “100% OA 60 days”（零定金全额赊销，工厂承担 100% 资金与坏账风险）',
        '群发话术特征明显（“Dear Supplier”、“Reply urgently”、“send full catalog and bank details”）',
      ],
      verificationQuestions: [
        '请提供公司官方域名邮箱、美国德州注册公司全称及官网/零售渠道链接（便于查海关提单与资信）；',
        '确认目标市场所需的电压/插头制式、认证要求（FCC / UL / FDA）及彩盒 Logo 工艺文件；',
        '告知目标收货港（如 Houston / Los Angeles）与期望船期，以便给出准确 FOB/CIF 报价；',
        '确认样品费与 DHL 到付账号（说明样品费可在首批正式大货订单中全额抵扣）。',
      ],
      paymentGuardrail: '首单底线：30% T/T 预付定金 + 70% 验货合格见提单副本付清（或不可撤销即期信用证 L/C at sight）；绝不接受首单 OA 赊销，未签正式 PI 前不发收款银行详情。',
    },
    radar: [
      {
        key: 'compliance',
        label: '买家资信度',
        score: 18,
        riskLevel: 'high',
        rationale: '缺少公司名、官网与具体采购规格，且群发模板痕迹重，资信可信度极低。',
      },
      {
        key: 'margin',
        label: '回款安全度',
        score: 10,
        riskLevel: 'high',
        rationale: '首单要求 100% OA 60 天属极端危险条款，极易面临货到拒付或失联坏账。',
      },
      {
        key: 'returns',
        label: '防骗样安全',
        score: 20,
        riskLevel: 'high',
        rationale: '既要最低 EXW 底价又要立刻免费 DHL 寄两台工作样机，高度疑似白嫖样品或同行套价。',
      },
      {
        key: 'localization',
        label: '需求清晰度',
        score: 30,
        riskLevel: 'high',
        rationale: '5,000 台 OEM 定制居然不提认证、包装与交期要求，与成熟欧美零售采购流程严重不符。',
      },
      {
        key: 'insider',
        label: '知乎实务判定',
        score: 25,
        riskLevel: 'high',
        rationale: '知乎外贸高赞共识：凡是第一封邮件就提 OA 60 天+催寄免费样的，95% 以上不值得投入真实底价。',
      },
    ],
    confrontations: [
      {
        id: 'inq-cf-1',
        topic: '对方宣称「美国德州大型零售分销商 5,000 台急单」vs 专业买手真实流程',
        globalClaim: '邮件自称 Texas leading retail distributor，用 5,000 台 OEM 大单和“urgently”制造紧迫感。',
        zhihuReality: '知乎十年外贸经理总结：欧美正规大型分销商首次接洽必附公司官网、采购清单（RFQ）、目标认证标准与合规验厂要求，绝不会第一封信就要“完整银行账户+立刻免费寄样”。',
        verdict: 'conflict',
        verdictLabel: '严重失真 · 典型钓鱼/骗样话术',
        advice: '先礼貌回复区间价并反向核实公司官网与具体规格，真买家一定会认真回复，骗子则会自动消失。',
      },
      {
        id: 'inq-cf-2',
        topic: '「首单 100% OA 60 天」的真实坏账后果',
        globalClaim: '对方以“trial order 账期惯例”施压工厂接受 OA 60 天赊销。',
        zhihuReality: '知乎外贸实务与中信保理赔答主披露：大量珠三角中小工厂被“先放账试单、后续给翻倍大单”诱惑，发货后对方以质量瑕疵拒付或直接失联，跨国诉讼成本远高于货值。',
        verdict: 'verified',
        verdictLabel: '行业血泪红线 · 绝不退让',
        advice: '明确告知公司风控规定：新客户首单仅支持 30% T/T + 70% 见提单副本或即期 L/C，长期合作且通过中信保授信后才可讨论账期。',
      },
    ],
    globalEvidence: [
      {
        id: 'inq-ge-1',
        source: 'global',
        title: '美国商业促进局（BBB）与国际贸易防诈骗指南：识别虚假大单询盘的五大信号',
        summary: '常见危险信号包括：泛泛称呼 Dear Supplier、未提供具体 SKU 规格却直接报出大数量、强烈要求免费快递高价值样品、首单要求无担保 OA 账期以及提前索要企业银行账户。',
        url: 'https://www.zhihu.com/search?type=content&q=%E5%A4%96%E8%B4%B8+%E8%99%9A%E5%81%87%E8%AF%A2%E7%9B%98+%E9%AA%97%E6%A0%B7+OA+%E8%B4%A6%E6%9C%9F',
        authorityLevel: '4',
        stance: 'warning',
      },
    ],
    zhihuEvidence: [
      {
        id: 'inq-ze-1',
        source: 'zhihu',
        title: '做外贸十年，我是如何三句话过滤掉 90% 的骗样党和套价询盘的？',
        summary: '第一不报底价，只给 3 档 MOQ 区间参考价；第二样机一律收费+买家付运费，但写明下正式大单双倍抵扣；第三反问 3 个专业规格问题（认证、包装、目的港），真采购 100% 会配合，假买家基本已读不回。',
        url: 'https://www.zhihu.com/search?type=content&q=%E5%A4%96%E8%B4%B8+%E5%88%A4%E6%96%AD+%E8%AF%A2%E7%9B%98+%E7%9C%9F%E5%81%87+%E9%AA%97%E6%A0%B7',
        authorName: '深圳外贸实战派（示范样本）',
        authorBadge: '进出口贸易资深总监',
        voteUpCount: 2150,
        commentCount: 289,
        featuredComments: ['首单敢要 OA 60 天还不买中信保的，基本就是奔着白嫖一柜货去的。', '绝对不要在没签正式 PI 前乱发公司银行账户信息，容易被拿去做第三方伪造诈骗。'],
        stance: 'warning',
      },
    ],
    drafts: [
      {
        tone: 'western_pro',
        toneLabel: '欧美专业反试探版（不卑不亢·守住底线）',
        subject: 'Re: OEM Inquiry (5,000 Units Portable Espresso Maker) — Spec Confirmation & Policy',
        body: `Dear Buyer,

Thank you for reaching out regarding the 5,000-unit OEM portable espresso maker project. We are a Shenzhen-based manufacturer with full FDA/FCC/CE/UN38.3 compliance and would be glad to evaluate this cooperation.

To prepare an accurate FOB Shenzhen quotation instead of a rough estimate, could you please share a few quick details?
1. Company Information: Your registered company name in Texas, official website, and target retail channels.
2. Product Specs: Required plug/voltage standard, whether self-heating + dual capsule/ground compatibility is needed, and your custom packaging requirements.
3. Delivery Timeline: Target destination port (e.g., Houston/LA) and desired delivery window.

Regarding samples & payment terms (standard policy for all new accounts):
- Samples: Working units are available for dispatch within 3 days on a paid basis (sample fee is 100% refundable upon your first bulk order), shipped via your DHL/FedEx collect account.
- Payment Terms: For initial orders, we work on 30% T/T deposit with 70% balance against copy of B/L (or irrevocable L/C at sight). Credit terms (OA) are only considered after a proven order history and Sinosure credit approval.
- Banking Details: Issued strictly on the countersigned Proforma Invoice (PI) once specifications are finalized.

Once we receive your company website and spec confirmation, I will promptly send our tiered pricing sheet and compliance summary.

Best regards,
[Your Name] | Export Sales Manager`,
        strategyNotes: [
          '不直接翻脸，但用 3 个专业反问瞬间逼出对方真实身份与专业度',
          '明确拒绝免费寄样、拒绝首单 OA 60 天、拒绝提前发银行账户，同时用“大货抵扣样品费+中信保授信”保留真客户的成交余地',
        ],
      },
      {
        tone: 'gba_concise',
        toneLabel: '港粤贸易风控回复版（简明利落）',
        subject: 'Re: 5,000pcs OEM Inquiry — Qualification & Standard Commercial Terms',
        body: `Hello,

Thanks for your inquiry on 5,000 units OEM portable espresso makers.

Before releasing tiered quotations and formal PI, kindly confirm:
- Your company legal name, website, and US import profile;
- Target specs (plug type, self-heating/manual, compliance required, custom box specs);
- Destination port and target ETD.

Please note our standard policy for first-time buyers:
1. Samples are charged upfront + buyer courier account (credited back to the first bulk order).
2. Payment term is 30% T/T deposit + 70% against B/L copy (or L/C at sight); OA 60 days is not available for first orders.
3. Bank coordinates are only provided on an officially signed PI.

Look forward to your confirmation.

Regards,
[Your Name]`,
        strategyNotes: ['适合高效率批量筛查疑似垃圾询盘，三句话划清所有风控红线'],
      },
      {
        tone: 'sea_direct',
        toneLabel: '低门槛试单引导版（给真新买家的台阶）',
        subject: 'Re: Portable Espresso Maker OEM — Flexible 500-Unit Trial Option',
        body: `Hi there,

Appreciate your interest in our portable espresso maker! Since this would be our first order together, we recommend starting with a lower-risk 500-unit pilot order rather than jumping straight to 5,000 units under OA terms.

Here is how we usually kick off smoothly with new partners:
- Step 1: Share your company website & product spec checklist so we can confirm exact pricing.
- Step 2: Order 2 evaluation samples (paid sample + courier, fully deducted from your bulk order).
- Step 3: Start with 30% deposit + 70% before shipment/against B/L copy (or Trade Assurance) so both sides are fully protected.

Let me know your website and target specs and I'll send over the catalog right away!

Best,
[Your Name]`,
        strategyNotes: ['若怀疑对方只是刚入行的新买家，用 500 台小试单+平台担保既保护自己又不丢单'],
      },
    ],
    checklist: [
      {
        id: 'ick-1',
        category: '背景背调',
        title: '核查发件邮箱域名、公司官网、LinkedIn 与美国海关提单记录',
        detail: '若对方使用免费邮箱（Gmail/Yahoo）且查无实体官网与历史进口记录，直接列为高危。',
        priority: 'must',
      },
      {
        id: 'ick-2',
        category: '资金底线',
        title: '严守首单 30% 定金原则，未过中信保授信绝不放 OA 账期',
        detail: '切勿被“5,000 台大单”冲昏头脑，宁可不接单也不能裸奔放账。',
        priority: 'must',
      },
      {
        id: 'ick-3',
        category: '信息防泄',
        title: '未确认真实身份与签署 PI 前，绝不发送公司银行账户及敏感认证原件',
        detail: '防止骗子拿你的银行资料和 CE 证书去套牌行骗或压价。',
        priority: 'must',
      },
      {
        id: 'ick-4',
        category: '反试探验证',
        title: '要求买家支付样品费并提供 DHL/FedEx 到付账号',
        detail: '说明正式下单可全额抵扣样品费；真大买家通常非常认可这种规范流程。',
        priority: 'must',
      },
    ],
  },
};

export const FALLBACK_HOT_EXPORT_TOPICS: HotTopicItem[] = [
  {
    title: '深圳智能硬件出海欧美：2026 众筹与独立站还能跑出爆款吗？',
    url: 'https://www.zhihu.com/search?type=content&q=%E6%B7%B1%E5%9C%B3+%E6%99%BA%E8%83%BD%E7%A1%AC%E4%BB%B6+%E5%87%BA%E6%B5%B7',
    summary: '聚焦消费级机器人、便携家电与 AI 硬件在欧美众筹平台的真实转化率与售后退货复盘。',
    exportAngle: '深圳 AI 桌面硬件 出海 欧美 众筹',
    suggestedRegion: 'us_eu',
  },
  {
    title: '东南亚 TikTok Shop 与 Shopee 2026 跨境卖家真实利润率如何？',
    url: 'https://www.zhihu.com/search?type=content&q=%E4%B8%9C%E5%8D%97%E4%BA%9A+TikTok+Shop+%E5%88%A9%E6%B6%A6%E7%8E%87',
    summary: '对比本土仓与跨境直邮成本，拆解宠物用品、3C 配件和美妆个护在泰马越的真实动销。',
    exportAngle: '3C 快充配件 东南亚 Shopee TikTok 出海',
    suggestedRegion: 'sea',
  },
  {
    title: '欧美关税波动与欧洲 EPR 合规收紧，珠三角中小外贸厂怎么破局？',
    url: 'https://www.zhihu.com/search?type=content&q=%E6%AC%A7%E7%BE%8E+%E5%85%B3%E7%A8%8E+EPR+%E4%B8%AD%E5%B0%8F%E5%A4%96%E8%B4%B8%E5%8E%82',
    summary: '探讨转口香港、中东/拉美新兴渠道拓展以及高附加值品牌化的实操路径。',
    exportAngle: '家用储能电源 中东 拉美 出海 合规',
    suggestedRegion: 'mea_latam',
  },
  {
    title: '粤港澳双城消费与香港买手店渠道：内地新消费品牌落地香港有哪些坑？',
    url: 'https://www.zhihu.com/search?type=content&q=%E9%A6%99%E6%B8%AF+%E6%96%B0%E6%B6%88%E8%B4%B9+%E5%87%BA%E6%B5%B7+%E8%B8%A9%E5%9D%91',
    summary: '盘点香港机电安全声明、英标插头适配、高租金门店联营以及双语客服本地化经验。',
    exportAngle: '智能小家电 粤港澳 香港 HKTVmall 落地',
    suggestedRegion: 'gba_hk',
  },
];
