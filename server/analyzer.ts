import crypto from 'node:crypto';
import type {
  AnalysisMode,
  AnalysisReport,
  ChecklistItem,
  ConfrontationPoint,
  DataSourceKind,
  DraftVariant,
  EngineModeKind,
  EvidenceItem,
  InquiryAuditDetail,
  RadarDimension,
  RiskLevel,
  SignalStatus,
  TargetRegion,
} from '../shared/types.js';
import { config, isLlmConfigured } from './config.js';
import { PersistentCache } from './cache.js';
import { PRESET_REPORTS, REGION_META } from './presets.js';
import {
  ZhihuApiError,
  callZhidaCompletion,
  fetchGlobalSearch,
  fetchZhihuSearch,
  type ZhihuSearchRawItem,
} from './zhihuClient.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function stripHtml(text: string): string {
  return (text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreToRisk(score: number): RiskLevel {
  if (score >= 72) return 'low';
  if (score >= 50) return 'medium';
  return 'high';
}

function scoreToSignal(score: number): SignalStatus {
  if (score >= 72) return 'green';
  if (score >= 48) return 'amber';
  return 'red';
}

function classifyStance(text: string): 'opportunity' | 'warning' | 'fact' {
  const warningHits = /(避坑|踩坑|退货|亏损|下架|侵权|诈骗|骗局|账期|拒付|差评|内卷|红海|封号|罚|滞仓|失败|坑)/.test(
    text
  );
  const oppHits = /(机会|蓝海|增长|盈利|爆款|高毛利|需求旺|渗透率|复购|溢价|热销|突破)/.test(text);
  if (warningHits) return 'warning';
  if (oppHits) return 'opportunity';
  return 'fact';
}

function mapRawToEvidence(
  items: ZhihuSearchRawItem[],
  source: 'global' | 'zhihu'
): EvidenceItem[] {
  return items.slice(0, 6).map((item, idx) => {
    const cleanSummary = stripHtml(item.ContentText).slice(0, 260);
    const cleanTitle = stripHtml(item.Title) || '未命名情报条目';
    return {
      id: `${source}-${item.ContentID || idx}`,
      source,
      title: cleanTitle,
      summary: cleanSummary || '点击查看原文详情',
      url: item.Url,
      authorName: item.AuthorName || undefined,
      authorAvatar: item.AuthorAvatar || undefined,
      authorBadge: item.AuthorBadgeText || undefined,
      voteUpCount: typeof item.VoteUpCount === 'number' ? item.VoteUpCount : undefined,
      commentCount: typeof item.CommentCount === 'number' ? item.CommentCount : undefined,
      authorityLevel: item.AuthorityLevel || undefined,
      editTime: item.EditTime || undefined,
      featuredComments: (item.CommentInfoList || [])
        .map((c) => stripHtml(c.Content))
        .filter(Boolean)
        .slice(0, 2),
      stance: classifyStance(`${cleanTitle} ${cleanSummary}`),
    };
  });
}

function auditInquiryHeuristics(rawInquiry: string, region: TargetRegion): InquiryAuditDetail {
  const lower = rawInquiry.toLowerCase();
  const signals: string[] = [];
  let penalty = 0;

  if (/\b(oa\s*\d+|open account|100%\s*(after|oa|credit)|pay after|net\s*60|net\s*90)\b/i.test(rawInquiry)) {
    signals.push('首单提出 OA / Net 60-90 等无担保赊销账期，属外贸坏账头号红线');
    penalty += 34;
  }
  if (/\bfree\s+sample|\bfree\s+working\s+sample|samples?\s+for\s+free/i.test(rawInquiry)) {
    signals.push('未验资信即索要免费高价值样机，存在明显骗样/白嫖风险');
    penalty += 22;
  }
  if (/\bbank\s+detail|bank\s+account|swift|iban/i.test(rawInquiry)) {
    signals.push('首次询盘即索要收款银行资料，需防钓鱼伪造与商业欺诈');
    penalty += 18;
  }
  if (/\b(urgent|urgently|immediately|asap)\b/i.test(rawInquiry) && /\bdear\s+(supplier|sir|madam|factory)\b/i.test(rawInquiry)) {
    signals.push('泛称 Dear Supplier + 刻意制造紧迫感（urgently/immediately），高度符合群发模版特征');
    penalty += 14;
  }
  if (!/(https?:\/\/|www\.|@[a-z0-9-]+\.(com|net|org|co|io|de|uk|hk))/i.test(rawInquiry)) {
    signals.push('邮件中未留下公司官网或企业域名信息，买方背景暂无法直接核验');
    penalty += 10;
  }
  if (/\b(5,?000|10,?000|20,?000|50,?000|container)\b/i.test(rawInquiry) && !/\b(ce|fcc|ul|rohs|fda|sirim|voltage|110v|220v|spec|packaging)\b/i.test(lower)) {
    signals.push('首单报出大采购量却未提及任何安规认证、电压插头或包装规格，不符合成熟买手习惯');
    penalty += 16;
  }

  if (signals.length === 0) {
    signals.push('未命中典型钓鱼或高危账期关键词，但仍建议核验公司官网、进口提单及样品费政策');
  }

  const authenticityScore = Math.max(12, Math.min(88, 86 - penalty));
  const regionMeta = REGION_META[region];

  return {
    authenticityScore,
    buyerProfile:
      authenticityScore < 40
        ? '高危疑似“大单画饼骗样 / 同行套底价 / 坏账风险空壳中间商”'
        : authenticityScore < 68
          ? '中等可信度：可能是初期比价中间商或经验较浅的新买手，需反试探核实资信'
          : '基本符合正常商贸询盘特征，可按标准阶梯报价与规范打样流程推进',
    suspiciousSignals: signals,
    verificationQuestions: [
      '请提供公司注册全称、官方域名网站及目标销售渠道（线上平台/线下商超）',
      `请确认目标市场（${regionMeta.shortLabel}）所需认证标准（如 ${regionMeta.certifications.slice(0, 2).join('、')}）与插头电压规格`,
      '请告知目标目的港与期望交期，以便提供准确 FOB/CIF 报价而非笼统 EXW 价',
      '请确认是否接受付费打样（正式大单可全额抵扣）及买家快递到付账号',
    ],
    paymentGuardrail: regionMeta.paymentTerms,
  };
}

function buildRuleBasedReport(params: {
  mode: AnalysisMode;
  region: TargetRegion;
  query: string;
  globalEvidence: EvidenceItem[];
  zhihuEvidence: EvidenceItem[];
  dataSource: DataSourceKind;
  degradedNotice?: string;
}): AnalysisReport {
  const { mode, region, query, globalEvidence, zhihuEvidence, dataSource, degradedNotice } = params;
  const regionMeta = REGION_META[region];
  const combinedText = [
    query,
    ...globalEvidence.map((e) => `${e.title} ${e.summary}`),
    ...zhihuEvidence.map((e) => `${e.title} ${e.summary} ${(e.featuredComments || []).join(' ')}`),
  ].join('\n');

  if (mode === 'inquiry') {
    const audit = auditInquiryHeuristics(query, region);
    const overallScore = audit.authenticityScore;
    const signal = scoreToSignal(overallScore);

    const radar: RadarDimension[] = [
      {
        key: 'compliance',
        label: '买家资信度',
        score: Math.max(15, overallScore - 4),
        riskLevel: scoreToRisk(Math.max(15, overallScore - 4)),
        rationale: audit.buyerProfile,
      },
      {
        key: 'margin',
        label: '回款安全度',
        score: /oa|credit|net\s*60|net\s*90/i.test(query) ? 14 : Math.min(82, overallScore + 6),
        riskLevel: /oa|credit|net\s*60|net\s*90/i.test(query) ? 'high' : scoreToRisk(overallScore + 6),
        rationale: audit.paymentGuardrail,
      },
      {
        key: 'returns',
        label: '防骗样安全',
        score: /free\s+.*sample/i.test(query) ? 20 : Math.min(84, overallScore + 2),
        riskLevel: /free\s+.*sample/i.test(query) ? 'high' : scoreToRisk(overallScore + 2),
        rationale: /free\s+.*sample/i.test(query)
          ? '对方要求免费寄样，必须转为“收费打样+下单抵扣+买家付运费”。'
          : '建议坚持样品收费且明确抵扣机制，自然过滤白嫖客。',
      },
      {
        key: 'localization',
        label: '规格清晰度',
        score: /(ce|fcc|ul|rohs|fda|voltage|spec|packaging|port|fob|cif)/i.test(query) ? 74 : 34,
        riskLevel: /(ce|fcc|ul|rohs|fda|voltage|spec|packaging|port|fob|cif)/i.test(query) ? 'low' : 'high',
        rationale: '通过是否包含认证、目的港、包装和明确技术参数判断对方是否为一线真买手。',
      },
      {
        key: 'insider',
        label: '知乎实务判定',
        score: overallScore,
        riskLevel: scoreToRisk(overallScore),
        rationale: `已结合 ${zhihuEvidence.length} 条知乎外贸实操内容与 ${globalEvidence.length} 条全网风控规则交叉比对。`,
      },
    ];

    const confrontations: ConfrontationPoint[] = [
      {
        id: 'live-inq-1',
        topic: '询盘表述与真实外贸采购特征对照',
        globalClaim: globalEvidence[0]
          ? `${globalEvidence[0].title}：${globalEvidence[0].summary.slice(0, 120)}`
          : '海外正规商贸采购在首轮 RFQ 中通常会明确公司背景、合规要求与目标交付端口。',
        zhihuReality: zhihuEvidence[0]
          ? `知乎答主「${zhihuEvidence[0].authorName || '外贸从业者'}」实务提醒：${zhihuEvidence[0].summary.slice(0, 140)}`
          : '知乎外贸老炮共识：凡是只谈大数量+压底价+要免费样或首单 OA 的询盘，务必先反向背调再投入资源。',
        verdict: overallScore < 45 ? 'conflict' : 'caution',
        verdictLabel: overallScore < 45 ? '高危红线 · 疑似骗局/套价' : '需反向核实资信',
        advice: '回复时切忌直接丢出底价表和银行账号，优先发区间价+3 个专业反问测试对方真实度。',
        globalRefUrl: globalEvidence[0]?.url,
        zhihuRefUrl: zhihuEvidence[0]?.url,
      },
      {
        id: 'live-inq-2',
        topic: '付款底线与样品风控策略',
        globalClaim: `目标区域（${regionMeta.label}）常见商业交付条款需重点防范无担保信用赊销与目的港弃货。`,
        zhihuReality: zhihuEvidence[1]
          ? `知乎实测避坑（${zhihuEvidence[1].authorName || '知乎用户'}）：${zhihuEvidence[1].summary.slice(0, 140)}`
          : '首单坚持 30% 定金 + 见提单副本付尾款（或即期信用证），样品费在大单中抵扣是最稳妥的过滤筛。',
        verdict: 'verified',
        verdictLabel: '风控共识 · 坚守底线',
        advice: audit.paymentGuardrail,
        globalRefUrl: globalEvidence[1]?.url,
        zhihuRefUrl: zhihuEvidence[1]?.url,
      },
    ];

    const drafts = buildInquiryDrafts(region, audit);
    const checklist = buildChecklist(mode, region);

    return {
      id: `rep-${crypto.randomBytes(5).toString('hex')}`,
      mode,
      region,
      regionLabel: regionMeta.label,
      query,
      createdAt: new Date().toISOString(),
      dataSource,
      engineMode: 'rule_synthesizer',
      degradedNotice,
      overallScore,
      signal,
      headlineVerdict:
        signal === 'red'
          ? '高危询盘预警：命中多项典型外贸骗样/赊销风险特征，严禁盲目放账或发底价'
          : signal === 'amber'
            ? '谨慎跟进：询盘信息不完整，建议先发「专业反试探邮件」验明买家真身'
            : '常规可跟进询盘：未见高危陷阱信号，可按标准阶梯报价与规范打样推进',
      veteranSummary: `基于海镜双源验真引擎对该封询盘的条款拆解，真实度评分为 ${overallScore}/100。核心警示：${audit.suspiciousSignals.slice(0, 2).join('；')}。下方已自动生成三套可直接发送的反试探英文/粤港澳回复草稿与合规核对清单。`,
      redFlags: audit.suspiciousSignals.slice(0, 3),
      opportunities: [
        '使用标准“3 问反试探 + 区间报价”可在 2 分钟内筛掉 90% 无效套价客，不浪费工厂打样成本',
        '若对方能完整回复公司域名、认证与目的港细节，可顺势切入小单试销（MOQ 300-500）稳步转化',
      ],
      radar,
      confrontations,
      globalEvidence,
      zhihuEvidence,
      drafts,
      checklist,
      inquiryAudit: audit,
    };
  }

  // Market mode heuristic scoring grounded in retrieved evidence
  const isElectronics = /(电|电池|锂|充电|咖啡机|喂食器|机器人|智能|硬件|灯|音箱|耳机|储能|传感器|摄像头|小家电|手表)/.test(
    combinedText
  );
  const isFoodOrBody = /(咖啡|食品|厨|美容|护肤|母婴|饮水|餐具|接触|保健)/.test(combinedText);
  const warningCount = [...globalEvidence, ...zhihuEvidence].filter((e) => e.stance === 'warning').length;
  const oppCount = [...globalEvidence, ...zhihuEvidence].filter((e) => e.stance === 'opportunity').length;

  const complianceScore = Math.max(
    36,
    Math.min(86, (region === 'us_eu' ? 58 : region === 'sea' ? 68 : 74) - (isElectronics ? 10 : 0) - (isFoodOrBody ? 8 : 0))
  );
  const marginScore = Math.max(44, Math.min(85, 68 + oppCount * 3 - warningCount * 4));
  const returnsScore = Math.max(42, Math.min(84, (isElectronics ? 58 : 70) - warningCount * 2));
  const localizationScore = region === 'gba_hk' ? 84 : region === 'us_eu' ? 74 : 66;
  const insiderScore = Math.max(
    48,
    Math.min(88, 66 + (zhihuEvidence.length > 0 ? 8 : -4) + oppCount * 2 - warningCount * 2)
  );

  const overallScore = Math.round(
    complianceScore * 0.24 +
      marginScore * 0.22 +
      returnsScore * 0.2 +
      localizationScore * 0.16 +
      insiderScore * 0.18
  );
  const signal = scoreToSignal(overallScore);

  const radar: RadarDimension[] = [
    {
      key: 'compliance',
      label: '合规准入',
      score: complianceScore,
      riskLevel: scoreToRisk(complianceScore),
      rationale: `进入${regionMeta.shortLabel}重点关注：${regionMeta.certifications.slice(0, 3).join('、')}。`,
    },
    {
      key: 'margin',
      label: '价格与毛利',
      score: marginScore,
      riskLevel: scoreToRisk(marginScore),
      rationale: `基于全网与知乎 ${globalEvidence.length + zhihuEvidence.length} 条情报的情绪分布，需防范公模低价带内卷，留足广告与物流冗余。`,
    },
    {
      key: 'returns',
      label: '退货可控度',
      score: returnsScore,
      riskLevel: scoreToRisk(returnsScore),
      rationale: isElectronics
        ? '智能/带电品类需重点管控品控一致性、多语配网/操作指引及包装防摔，避免退货吞噬净利。'
        : '需通过清晰的尺码/场景图示与本地售后指引将退货率压在安全线内。',
    },
    {
      key: 'localization',
      label: '本土化适配',
      score: localizationScore,
      riskLevel: scoreToRisk(localizationScore),
      rationale: `优先适配主流渠道（${regionMeta.platforms.join(' / ')}）的语言习惯、电压插头与达人内容形式。`,
    },
    {
      key: 'insider',
      label: '知乎内行评估',
      score: insiderScore,
      riskLevel: scoreToRisk(insiderScore),
      rationale:
        zhihuEvidence.length > 0
          ? `已抓取 ${zhihuEvidence.length} 条知乎站内实战回答与讨论，提炼一线从业者避坑意见。`
          : '当前知乎站内返回较少，建议缩小关键词再次实时检索。',
    },
  ];

  const confrontations: ConfrontationPoint[] = [];
  const pairCount = Math.max(2, Math.min(3, Math.max(globalEvidence.length, zhihuEvidence.length)));
  for (let i = 0; i < pairCount; i += 1) {
    const g = globalEvidence[i];
    const z = zhihuEvidence[i];
    const isConflict = g?.stance === 'opportunity' && z?.stance === 'warning';
    confrontations.push({
      id: `live-cf-${i + 1}`,
      topic:
        i === 0
          ? '海外公开机会 vs 知乎一线落地实测'
          : i === 1
            ? `${regionMeta.shortLabel}渠道合规与售后暗礁`
            : '供应链成本与差异化破局路径',
      globalClaim: g
        ? `【${g.title}】${g.summary.slice(0, 150)}`
        : `${regionMeta.label}在 ${regionMeta.platforms[0]} 等渠道对该细分方向持续保持关注度，但合规和广告门槛逐年抬升。`,
      zhihuReality: z
        ? `知乎「${z.authorName || '行业答主'}」（${z.voteUpCount ?? 0} 赞）：${z.summary.slice(0, 160)}`
        : '知乎一线出海从业者普遍提醒：切勿轻信宏观蓝海宣传盲目大批量备货，需先小单验证退货率与真实净利。',
      verdict: isConflict ? 'conflict' : z?.stance === 'warning' ? 'caution' : 'verified',
      verdictLabel: isConflict
        ? '双源冲突 · 警惕盲目乐观'
        : z?.stance === 'warning'
          ? '实测预警 · 需前置避坑'
          : '双源交叉印证',
      advice:
        i === 0
          ? `建议结合大湾区柔性供应链优势做小批量（500-1,000 件）微创新测款，避开纯低价白牌竞争。`
          : i === 1
            ? `发货前务必核实 ${regionMeta.certifications[0]} 与当地包装/售后要求，避免卡关或下架。`
            : `优先用达人实测短视频或众筹验证真实卖点，再放大海外仓备货规模。`,
      globalRefUrl: g?.url,
      zhihuRefUrl: z?.url,
    });
  }

  const redFlags: string[] = [
    `${regionMeta.shortLabel}准入必查：${regionMeta.certifications.slice(0, 2).join('、')}，切勿套用工厂过期报告`,
    ...zhihuEvidence
      .filter((z) => z.stance === 'warning')
      .slice(0, 2)
      .map((z) => `知乎实测预警：${z.title.slice(0, 46)}`),
  ].slice(0, 3);

  const opportunities: string[] = [
    `优先切入 ${regionMeta.platforms.slice(0, 2).join(' + ')} 组合渠道，依托大湾区快速打样周期抢占微创新窗口`,
    ...globalEvidence
      .filter((g) => g.stance === 'opportunity')
      .slice(0, 2)
      .map((g) => `全网机会线索：${g.title.slice(0, 46)}`),
  ].slice(0, 3);

  const drafts = buildMarketDrafts(query, region);
  const checklist = buildChecklist(mode, region);

  return {
    id: `rep-${crypto.randomBytes(5).toString('hex')}`,
    mode,
    region,
    regionLabel: regionMeta.label,
    query,
    createdAt: new Date().toISOString(),
    dataSource,
    engineMode: 'rule_synthesizer',
    degradedNotice,
    overallScore,
    signal,
    headlineVerdict:
      signal === 'green'
        ? `通航可行性较高（${overallScore} 分）：${regionMeta.shortLabel}存在清晰切入窗口，按清单控好合规即可小步快跑`
        : signal === 'amber'
          ? `谨慎通航（${overallScore} 分）：有增量但暗礁明显，务必避开公模价格战并前置补齐认证`
          : `高危航线（${overallScore} 分）：合规/竞争压力极大，建议重构产品差异化或更换细分市场`,
    veteranSummary: `海镜已并行检索全网公开情报（${globalEvidence.length} 条）与知乎站内实战经验（${zhihuEvidence.length} 条），针对「${query.slice(0, 32)}」在${regionMeta.label}的落地可行性完成双源交叉验真。综合通航分 ${overallScore}/100，核心打法是利用湾区供应链快反能力做小批测款，同时严守 ${regionMeta.certifications[0]} 与退货防线。`,
    redFlags,
    opportunities,
    radar,
    confrontations,
    globalEvidence,
    zhihuEvidence,
    drafts,
    checklist,
  };
}

function buildMarketDrafts(query: string, region: TargetRegion): DraftVariant[] {
  const shortTopic = query.replace(/\s+/g, ' ').trim().slice(0, 40);
  const meta = REGION_META[region];
  return [
    {
      tone: 'western_pro',
      toneLabel: '欧美商务合作版（英文）',
      subject: `Greater Bay Area Direct Supply: ${shortTopic} — Compliance-Ready & Low-MOQ Pilot`,
      body: `Hi [Partner Name],

We are a Greater Bay Area (Shenzhen) product & supply-chain team focusing on "${shortTopic}" tailored for ${meta.label}.

Key highlights designed to minimize buyer risk:
1. Compliance First: Prepared for ${meta.certifications.slice(0, 2).join(' & ')} with traceable lab reports.
2. Return-Rate Engineering: Upgraded packaging, clear English quick-start guides, and pre-shipment QC inspection.
3. Agile Supply: 7-day sample turnaround and flexible pilot MOQ (300-500 units) for fast market validation.

Would you like our full spec sheet, landed-cost estimate, and sample arrangement?

Best regards,
[Your Name]`,
      strategyNotes: ['直击欧美渠道商最在意的「合规溯源、低退货率、灵活小单试销」三大核心关切'],
    },
    {
      tone: 'gba_concise',
      toneLabel: '粤港澳渠道简明版',
      subject: `【湾区新品直供】${shortTopic}｜合规齐全・支持珠三角/香港快速寄样`,
      body: `您好 [联系人]，

我们依托大湾区成熟制造与研发资源，针对「${shortTopic}」面向${meta.shortLabel}市场完成本土化升级：
- 合规与品控：按 ${meta.certifications[0]} 标准备齐文档，支持第三方出货前验货；
- 履约高效：深圳/珠三角直发样机，最快 3 日送达香港或指定仓；
- 合作灵活：支持 300-500 件小批试销及包装/多语说明书定制。

如需报价阶梯与实测样机，欢迎直接回复联系。`,
      strategyNotes: ['突出大湾区快反打样与深港交付速度，符合港粤贸易商高效沟通风格'],
    },
    {
      tone: 'sea_direct',
      toneLabel: '东南亚/新兴渠道达人直给版',
      subject: `Trending Product Ready for ${meta.shortLabel}: ${shortTopic} | Fast Samples`,
      body: `Hello [Name],

We have a strong, video-friendly product line for "${shortTopic}" ready for ${meta.platforms.slice(0, 2).join(' & ')}:
- Built for high conversion on short-form video demos;
- Local-ready packaging and plug/language adaptation;
- Fast trial orders and reliable replenishment from Shenzhen.

Reply "INFO" and I'll share our demo clips, wholesale tiers, and sample shipping details right away!

Best,
[Your Name]`,
      strategyNotes: ['强调短视频镜头表现力与低门槛试单，便于东南亚分销商/达人秒回'],
    },
  ];
}

function buildInquiryDrafts(region: TargetRegion, audit: InquiryAuditDetail): DraftVariant[] {
  const meta = REGION_META[region];
  return [
    {
      tone: 'western_pro',
      toneLabel: '欧美专业反试探版（守住定金与样品底线）',
      subject: 'Re: Your OEM/Bulk Inquiry — Technical Clarification & Standard Trading Terms',
      body: `Dear Buyer,

Thank you for your inquiry. We are a Shenzhen-based manufacturer serving ${meta.label} buyers and would be happy to provide a tailored quotation.

Before issuing our tiered FOB pricing, could you kindly confirm:
1. Your registered company name, official website, and target sales channels.
2. Exact technical specifications, compliance standards required (${meta.certifications.slice(0, 2).join(' / ')}), and packaging details.
3. Your destination port and target delivery window.

For transparency, our standard policy for first-time cooperation is:
- Samples: Paid sample + buyer courier collect account (sample cost is 100% credited back to your first bulk order).
- Payment: ${meta.paymentTerms}.
- Bank Details: Shared exclusively on an officially countersigned Proforma Invoice (PI).

Once we have your specifications and company profile, we will respond promptly with full pricing and lead time.

Best regards,
[Your Name]`,
      strategyNotes: [
        '通过索要公司官网与技术规格瞬间筛选真伪买家，不卑不亢',
        '牢牢守住「付费打样、不提前给银行资料、拒绝首单裸奔放账」三条底线',
      ],
    },
    {
      tone: 'gba_concise',
      toneLabel: '港粤贸易风控快筛版',
      subject: 'Re: Bulk Inquiry — Qualification & Standard Commercial Policy',
      body: `Hello,

Thanks for reaching out. To prepare an accurate quotation, please share your company website, exact product specs/certifications (${meta.certifications[0]}), and target port.

Please note for all new accounts:
1. Evaluation samples are charged upfront (refundable on first bulk PO) with buyer freight account.
2. Payment terms follow ${meta.paymentTerms}.
3. Banking info is issued strictly on a signed PI.

Looking forward to your details.

Regards,
[Your Name]`,
      strategyNotes: ['简短干练，适合快速过滤高危群发询盘'],
    },
    {
      tone: 'sea_direct',
      toneLabel: '小单试销转化版（适合培养真实新买家）',
      subject: 'Re: Starting Smoothly with a Flexible Trial Order',
      body: `Hi there,

Thanks for your interest! For a smooth first cooperation that protects both sides, we recommend starting with a smaller pilot order (e.g., 300-500 units) instead of heavy credit terms on day one.

Here is our quick kickoff process:
1. Confirm your website & target spec checklist;
2. Dispatch paid test samples via your courier account (deducted from your bulk order);
3. Proceed with standard deposit-backed payment (${meta.paymentTerms}).

Share your specs and website whenever ready and I will send our catalog right over!`,
      strategyNotes: ['给不懂国际贸易行规的真实新客户一个安全落地台阶'],
    },
  ];
}

function buildChecklist(mode: AnalysisMode, region: TargetRegion): ChecklistItem[] {
  const meta = REGION_META[region];
  if (mode === 'inquiry') {
    return [
      {
        id: 'chk-inq-1',
        category: '买家背调',
        title: '核验发件邮箱企业域名、公司官网与海关历史提单',
        detail: '警惕免费个人邮箱冒充海外大型分销商，确认实体经营记录后再报底价。',
        priority: 'must',
      },
      {
        id: 'chk-inq-2',
        category: '付款红线',
        title: `守住底线条款：${meta.paymentTerms}`,
        detail: '未经中信保资信审核与过往履约记录，严禁对新客户开放 OA 赊销。',
        priority: 'must',
      },
      {
        id: 'chk-inq-3',
        category: '样品风控',
        title: '执行「收费打样 + 买家运费到付 + 下单抵扣」标准流程',
        detail: '既能过滤职业骗样党，又能向真实大买家展示专业工厂规范。',
        priority: 'must',
      },
      {
        id: 'chk-inq-4',
        category: '信息安全',
        title: '未签署正式 PI 前不发送完整银行账号与未脱敏证书原件',
        detail: '避免公司账户与证书被不法分子盗用开展二次诈骗。',
        priority: 'must',
      },
      {
        id: 'chk-inq-5',
        category: '合同条款',
        title: '在 PI 中写明验收标准、AQL 抽检规则与不可抗力条款',
        detail: '防止货到目的港后对方借口轻微瑕疵恶意压价或拒付尾款。',
        priority: 'recommended',
      },
    ];
  }

  return [
    {
      id: 'chk-mkt-1',
      category: '合规准入',
      title: `核实并备齐 ${meta.certifications[0]} 核心测试报告`,
      detail: '确认检测机构资质有效且报告型号与大货一致，避免目的港扣货或平台下架。',
      priority: 'must',
    },
    {
      id: 'chk-mkt-2',
      category: '本地适配',
      title: `完成 ${meta.certifications[1] || '本地标签与插头电压'} 与多语快速上手卡`,
      detail: '用极简图示把安装与常见误操作写在包装内侧，直接降低 30% 以上无理由退货。',
      priority: 'must',
    },
    {
      id: 'chk-mkt-3',
      category: '财务模型',
      title: '计入头程物流、平台佣金、20%-25% 广告费及 10% 退货准备金',
      detail: '以最终到手净利率 ≥ 18% 反推目标售价，严防表面高毛利实则亏损。',
      priority: 'must',
    },
    {
      id: 'chk-mkt-4',
      category: '渠道冷启动',
      title: `围绕 ${meta.platforms[0]} 准备 15 秒核心痛点实测短视频`,
      detail: '先寄样 20-30 位垂类 KOC 验证真实评价与转化率，再决定大货翻单规模。',
      priority: 'recommended',
    },
    {
      id: 'chk-mkt-5',
      category: '知的产权',
      title: '提前排查目标国外观专利与商标侵权风险',
      detail: '大湾区公模产品极易在欧美遭遇 TRO 临时禁令冻结资金，上架前必做专利检索。',
      priority: 'must',
    },
  ];
}

async function enhanceReportWithAi(
  baseReport: AnalysisReport,
  allowZhidaFallback: boolean
): Promise<AnalysisReport> {
  const prompt = `你是大湾区资深出海战略顾问与外贸风控专家。请基于以下真实检索到的双源情报，输出严格的 JSON（不要 Markdown 代码块外壳），用于升级研判报告。

任务模式：${baseReport.mode === 'inquiry' ? '海外询盘验真' : '品类出海避坑研判'}
目标市场：${baseReport.regionLabel}
用户输入：${baseReport.query}

【全网公开情报】：
${baseReport.globalEvidence.map((e, i) => `${i + 1}. ${e.title}｜${e.summary}`).join('\n') || '无'}

【知乎内行实测】：
${baseReport.zhihuEvidence.map((e, i) => `${i + 1}. ${e.title}（${e.authorName || '答主'}，${e.voteUpCount ?? 0}赞）｜${e.summary}`).join('\n') || '无'}

请返回 JSON 对象，字段必须严格包含：
{
  "headlineVerdict": "一句话犀利总判定（不超过42字）",
  "veteranSummary": "120-180字湾区老炮深度拆解，指出机会与真实暗礁",
  "redFlags": ["红线风险1", "红线风险2", "红线风险3"],
  "opportunities": ["破局机会1", "破局机会2"],
  "confrontations": [
    {
      "topic": "核心争议点",
      "globalClaim": "全网或海外表面说法",
      "zhihuReality": "知乎一线内行揭示的现实",
      "verdict": "conflict | verified | caution",
      "verdictLabel": "简短标签如双源冲突",
      "advice": "一句可执行建议"
    }
  ]
}`;

  const tryParseAndMerge = (rawText: string, engineMode: EngineModeKind): AnalysisReport | null => {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      const parsed = JSON.parse(jsonMatch[0]) as {
        headlineVerdict?: string;
        veteranSummary?: string;
        redFlags?: string[];
        opportunities?: string[];
        confrontations?: Array<{
          topic?: string;
          globalClaim?: string;
          zhihuReality?: string;
          verdict?: 'conflict' | 'verified' | 'caution';
          verdictLabel?: string;
          advice?: string;
        }>;
      };
      const mergedConfrontations: ConfrontationPoint[] =
        Array.isArray(parsed.confrontations) && parsed.confrontations.length > 0
          ? parsed.confrontations.slice(0, 4).map((c, i) => ({
              id: `ai-cf-${i + 1}`,
              topic: c.topic || `双源焦点 ${i + 1}`,
              globalClaim: c.globalClaim || '',
              zhihuReality: c.zhihuReality || '',
              verdict: c.verdict === 'conflict' || c.verdict === 'verified' ? c.verdict : 'caution',
              verdictLabel: c.verdictLabel || 'AI 双源验真',
              advice: c.advice || '',
              globalRefUrl: baseReport.globalEvidence[i]?.url,
              zhihuRefUrl: baseReport.zhihuEvidence[i]?.url,
            }))
          : baseReport.confrontations;

      return {
        ...baseReport,
        engineMode,
        headlineVerdict: parsed.headlineVerdict || baseReport.headlineVerdict,
        veteranSummary: parsed.veteranSummary || baseReport.veteranSummary,
        redFlags:
          Array.isArray(parsed.redFlags) && parsed.redFlags.length > 0
            ? parsed.redFlags.slice(0, 4)
            : baseReport.redFlags,
        opportunities:
          Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
            ? parsed.opportunities.slice(0, 4)
            : baseReport.opportunities,
        confrontations: mergedConfrontations,
      };
    } catch {
      return null;
    }
  };

  // 1. 优先使用外部配置的 OpenAI 兼容 LLM（如看山工作台 Token）
  if (isLlmConfigured()) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      try {
        const res = await fetch(`${config.llmBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.llmApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: config.llmModel,
            temperature: 0.3,
            messages: [
              { role: 'system', content: '你是专业且严谨的大湾区出海情报与外贸风控专家，只输出合法 JSON。' },
              { role: 'user', content: prompt },
            ],
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            const merged = tryParseAndMerge(content, 'llm_enhanced');
            if (merged) return merged;
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // 回退至知乎直答或规则合成器
    }
  }

  // 2. 可选使用知乎官方直答 API（由于普通账号日额度仅 2 次，仅在明确启用且有配置时尝试）
  if (allowZhidaFallback && config.zhihuAccessSecret) {
    try {
      const zhidaRes = await callZhidaCompletion([{ role: 'user', content: prompt }], 'zhida-fast-1p5');
      const merged = tryParseAndMerge(zhidaRes.content, 'zhida_ai');
      if (merged) return merged;
    } catch {
      // 额度不足或超时自动降级，保持主流程可用
    }
  }

  return baseReport;
}

export async function runExportAnalysis(
  cache: PersistentCache,
  input: {
    mode: AnalysisMode;
    region: TargetRegion;
    query: string;
    presetKey?: string;
    forceLive?: boolean;
    useZhida?: boolean;
  }
): Promise<AnalysisReport> {
  const cleanQuery = input.query.trim();

  // 若显式命中预置案例且未要求强制走实时接口，零额度秒返
  if (input.presetKey && !input.forceLive && PRESET_REPORTS[input.presetKey]) {
    return PRESET_REPORTS[input.presetKey];
  }

  const normalizedKey = `analysis:${input.mode}:${input.region}:${cleanQuery.toLowerCase().slice(0, 140)}`;

  if (!input.forceLive) {
    const cached = cache.get<AnalysisReport>(normalizedKey);
    if (cached) {
      return {
        ...cached,
        dataSource: 'cached_api',
        degradedNotice: '本次结果命中服务端 24 小时缓存（零消耗知乎当日 API 额度）。如需最新抓取可勾选强制实时刷新。',
      };
    }
  }

  // 构造精准的双源检索词
  const regionShort = REGION_META[input.region].shortLabel;
  const searchSubject =
    input.mode === 'inquiry'
      ? `外贸 询盘 诈骗 避坑 OA 账期 免费样品 ${regionShort}`
      : `${cleanQuery} ${regionShort}`;

  const globalQuery =
    input.mode === 'inquiry'
      ? `export buyer inquiry scam OA payment free sample ${regionShort}`
      : `${cleanQuery} ${regionShort} 市场 合规 政策`;

  const zhihuQuery =
    input.mode === 'inquiry'
      ? `外贸 询盘 真假 骗样 OA 账期 避坑`
      : `${cleanQuery} 出海 避坑 实测`;

  let globalEvidence: EvidenceItem[] = [];
  let zhihuEvidence: EvidenceItem[] = [];
  const notices: string[] = [];
  let liveSuccessCount = 0;

  if (!config.zhihuAccessSecret) {
    notices.push('服务端未配置 ZHIHU_ACCESS_SECRET，已降级为本地规则分析模式。');
  } else {
    const [globalRes, zhihuRes] = await Promise.allSettled([
      fetchGlobalSearch(globalQuery, 5),
      fetchZhihuSearch(zhihuQuery, 5),
    ]);

    if (globalRes.status === 'fulfilled') {
      globalEvidence = mapRawToEvidence(globalRes.value, 'global');
      liveSuccessCount += 1;
    } else {
      const err = globalRes.reason;
      notices.push(
        err instanceof ZhihuApiError && err.isQuotaOrRateLimit
          ? '全网搜索当日额度已达上限或触发限流（已平滑降级）'
          : `全网搜索暂不可用：${err instanceof Error ? err.message : '网络异常'}`
      );
    }

    if (zhihuRes.status === 'fulfilled') {
      zhihuEvidence = mapRawToEvidence(zhihuRes.value, 'zhihu');
      liveSuccessCount += 1;
    } else {
      const err = zhihuRes.reason;
      notices.push(
        err instanceof ZhihuApiError && err.isQuotaOrRateLimit
          ? '知乎搜索当日额度已达上限或触发限流（已平滑降级）'
          : `知乎搜索暂不可用：${err instanceof Error ? err.message : '网络异常'}`
      );
    }
  }

  // 若双源皆因配额耗尽失败且对应某个预设，优雅附带示范证据但绝不伪造实时成功
  if (liveSuccessCount === 0 && input.presetKey && PRESET_REPORTS[input.presetKey]) {
    const fallback = PRESET_REPORTS[input.presetKey];
    return {
      ...fallback,
      dataSource: 'preset_demo',
      degradedNotice: `实时接口暂不可用（${notices.join('；')}），已自动降级回「海镜精选案例库」保障体验连续。`,
    };
  }

  let report = buildRuleBasedReport({
    mode: input.mode,
    region: input.region,
    query: cleanQuery || searchSubject,
    globalEvidence,
    zhihuEvidence,
    dataSource: liveSuccessCount > 0 ? 'live_api' : 'preset_demo',
    degradedNotice:
      notices.length > 0
        ? notices.join('；')
        : !isLlmConfigured() && !input.useZhida
          ? '已实时抓取知乎双源原始情报，并由海镜双源规则引擎完成结构化对撞分析（配置看山工作台/LLM Token 或勾选知乎直答可开启深度大模型归纳）。'
          : undefined,
  });

  report = await enhanceReportWithAi(report, Boolean(input.useZhida));

  if (liveSuccessCount > 0) {
    cache.set(normalizedKey, report, CACHE_TTL_MS);
  }

  return report;
}
