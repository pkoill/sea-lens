import { useMemo, useState } from 'react';
import { ScanSearch } from 'lucide-react';

interface InquiryXRayScannerProps {
  inquiryText: string;
}

interface AnnotationRule {
  id: string;
  regex: RegExp;
  tag: string;
  subtext: string;
  counterMove: string;
}

const RULES: AnnotationRule[] = [
  {
    id: 'salutation',
    regex: /\bDear\s+(Supplier|Sir|Madam|Factory|Manufacturer|Vendor)\b/gi,
    tag: '群发海投话术',
    subtext: '连你公司名和产品线都没改，大概率是 B2B 爬虫群发套底价或钓鱼脚本。',
    counterMove: '无需投入重度精力定制方案，先用标准资格核验模板低成本过筛。',
  },
  {
    id: 'huge-qty',
    regex: /\b(\d{1,3},\d{3}|\d{4,6})\s*(units|pcs|pieces|sets)\b/gi,
    tag: '大单数字诱饵',
    subtext: '首封信抛大单却不给认证、电压、包装规格，常见于压榨工厂报出最低底价。',
    counterMove: '只报 500 / 2,000 / 5,000 三档阶梯参考区间价，要求对方先确认技术规格表。',
  },
  {
    id: 'free-sample',
    regex: /\b(\d+\s+)?free\s+(working\s+)?samples?(\s+via\s+(DHL|FedEx|UPS))?/gi,
    tag: '高危骗样信号',
    subtext: '连样品费甚至国际快递费都不愿出，属于广交会与外贸站头号白嫖党特征。',
    counterMove: '坚持“样品收费 + 买家提供快递到付账号”，承诺首笔正式大货 100% 退还样品费。',
  },
  {
    id: 'oa-term',
    regex: /\b(100%\s*)?(OA|O\/A|open\s+account|net)\s*\d*\s*(days)?\b/gi,
    tag: '致命赊销红线',
    subtext: '首单零定金放账 60-90 天，货到目的港后极易遭遇恶意拒付、弃货或买方人间蒸发。',
    counterMove: '死守 30% T/T 预付 + 70% 见提单副本（或即期信用证），无中信保授信绝不松口。',
  },
  {
    id: 'urgency',
    regex: /\b(urgently|immediately|asap|right\s+away)\b/gi,
    tag: '人为制造紧迫',
    subtext: '利用“急单”心理催促业务员跳过风控背调、匆忙发底价或寄样。',
    counterMove: '越催越要查清企业域名官网、美国/当地海关历史提单与真实办公地址。',
  },
  {
    id: 'bank-info',
    regex: /\b(bank\s+details|bank\s+account|banking\s+info)\b/gi,
    tag: '敏感账户索取',
    subtext: '未确认订单前索要公户详情，存在被黑客用于伪造水单或三角诈骗的隐患。',
    counterMove: '明确声明银行收款账户仅在双方会签正式形式发票（PI）时随附提供。',
  },
];

interface Segment {
  text: string;
  hit?: {
    num: number;
    rule: AnnotationRule;
  };
}

export function InquiryXRayScanner({ inquiryText }: InquiryXRayScannerProps) {
  const [activeRuleId, setActiveRuleId] = useState<string | null>(null);

  const { segments, matchedRules } = useMemo(() => {
    const matches: Array<{ start: number; end: number; rule: AnnotationRule }> = [];

    for (const rule of RULES) {
      const clone = new RegExp(rule.regex.source, rule.regex.flags);
      let m: RegExpExecArray | null;
      while ((m = clone.exec(inquiryText)) !== null) {
        matches.push({ start: m.index, end: m.index + m[0].length, rule });
      }
    }

    matches.sort((a, b) => a.start - b.start || b.end - a.end);
    const nonOverlapping: typeof matches = [];
    let cursor = 0;
    for (const item of matches) {
      if (item.start >= cursor) {
        nonOverlapping.push(item);
        cursor = item.end;
      }
    }

    const ruleOrder = new Map<string, number>();
    const uniqueRules: Array<{ num: number; rule: AnnotationRule }> = [];
    for (const m of nonOverlapping) {
      if (!ruleOrder.has(m.rule.id)) {
        const n = uniqueRules.length + 1;
        ruleOrder.set(m.rule.id, n);
        uniqueRules.push({ num: n, rule: m.rule });
      }
    }

    const segs: Segment[] = [];
    let pos = 0;
    for (const m of nonOverlapping) {
      if (m.start > pos) {
        segs.push({ text: inquiryText.slice(pos, m.start) });
      }
      segs.push({
        text: inquiryText.slice(m.start, m.end),
        hit: { num: ruleOrder.get(m.rule.id)!, rule: m.rule },
      });
      pos = m.end;
    }
    if (pos < inquiryText.length) {
      segs.push({ text: inquiryText.slice(pos) });
    }

    return { segments: segs, matchedRules: uniqueRules };
  }, [inquiryText]);

  if (matchedRules.length === 0) return null;

  return (
    <section className="panel xray-panel" aria-label="海外询盘原文 X 光红笔批注">
      <div className="section-head" style={{ marginBottom: 12 }}>
        <h2 className="section-title">
          <ScanSearch size={18} color="var(--crimson)" />
          英文询盘原文 X 光红笔逐句拆解（命中 {matchedRules.length} 处高危话术）
        </h2>
        <span className="section-sub">点击任一红笔高亮词或右侧批注卡，查看外贸总监潜台词破译</span>
      </div>

      <div className="xray-grid">
        <div className="xray-telex">
          <div className="xray-telex-bar mono">INCOMING BUYER RFQ · X-RAY ANNOTATION</div>
          <div className="xray-telex-body">
            {segments.map((seg, i) =>
              seg.hit ? (
                <mark
                  key={i}
                  className={`xray-mark ${activeRuleId === seg.hit.rule.id ? 'focused' : ''}`}
                  onClick={() => setActiveRuleId(seg.hit!.rule.id)}
                >
                  {seg.text}
                  <sup>#{seg.hit.num}</sup>
                </mark>
              ) : (
                <span key={i}>{seg.text}</span>
              )
            )}
          </div>
        </div>

        <div className="xray-notes">
          {matchedRules.map(({ num, rule }) => (
            <div
              key={rule.id}
              className={`xray-note-card ${activeRuleId === rule.id ? 'focused' : ''}`}
              onClick={() => setActiveRuleId(rule.id)}
            >
              <div className="xray-note-head">
                <span className="xray-num mono">#{num}</span>
                <strong>{rule.tag}</strong>
              </div>
              <p className="xray-subtext">潜台词：{rule.subtext}</p>
              <p className="xray-counter">反制招：{rule.counterMove}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
