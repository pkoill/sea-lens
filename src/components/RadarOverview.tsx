import { AlertTriangle, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';
import type { AnalysisReport, RadarDimension } from '../../shared/types';

interface RadarOverviewProps {
  report: AnalysisReport;
}

function buildPolygonPoints(dimensions: RadarDimension[], radius: number, cx: number, cy: number): string {
  const count = dimensions.length;
  return dimensions
    .map((dim, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      const r = (Math.max(8, Math.min(100, dim.score)) / 100) * radius;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildRingPoints(count: number, radius: number, cx: number, cy: number): string {
  return Array.from({ length: count })
    .map((_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');
}

export function RadarOverview({ report }: RadarOverviewProps) {
  const cx = 160;
  const cy = 124;
  const maxR = 76;
  const count = report.radar.length;

  const signalLabel =
    report.signal === 'green'
      ? '绿灯 · 可稳步通航'
      : report.signal === 'amber'
        ? '琥珀灯 · 谨慎避礁'
        : '红灯 · 高危暂缓';

  const strokeColor =
    report.signal === 'green'
      ? '#0e7c5b'
      : report.signal === 'amber'
        ? '#b86b0a'
        : '#c23035';

  const fillColor =
    report.signal === 'green'
      ? 'rgba(14, 124, 91, 0.16)'
      : report.signal === 'amber'
        ? 'rgba(184, 107, 10, 0.16)'
        : 'rgba(194, 48, 53, 0.16)';

  return (
    <section className="panel overview-grid" aria-label="出海通航雷达总览">
      <div className="radar-pane">
        <div className="score-header">
          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {report.mode === 'inquiry' ? '询盘真实度指数' : '综合通航指数'}
            </div>
            <div className="tabular">
              <span className="score-number" style={{ color: strokeColor }}>
                {report.overallScore}
              </span>
              <span className="score-unit">/ 100</span>
            </div>
          </div>
          <span className={`signal-pill ${report.signal}`}>{signalLabel}</span>
        </div>

        <div className="radar-svg-wrap">
          <svg width="310" height="244" viewBox="0 0 320 248" role="img" aria-label="五维风险与机会雷达图">
            {[0.25, 0.5, 0.75, 1].map((ratio) => (
              <polygon
                key={ratio}
                points={buildRingPoints(count, maxR * ratio, cx, cy)}
                fill="none"
                stroke="#d8e0ea"
                strokeWidth="1"
              />
            ))}
            {report.radar.map((dim, i) => {
              const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
              const x2 = cx + maxR * Math.cos(angle);
              const y2 = cy + maxR * Math.sin(angle);
              const lx = cx + (maxR + 24) * Math.cos(angle);
              const ly = cy + (maxR + 18) * Math.sin(angle);
              const anchor = Math.cos(angle) > 0.25 ? 'start' : Math.cos(angle) < -0.25 ? 'end' : 'middle';
              const adjustedX =
                anchor === 'start' ? cx + (maxR + 10) * Math.cos(angle) : anchor === 'end' ? cx + (maxR + 10) * Math.cos(angle) : lx;
              return (
                <g key={dim.key}>
                  <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#d8e0ea" strokeWidth="1" />
                  <text
                    x={adjustedX}
                    y={ly}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#344658"
                  >
                    {dim.label}
                  </text>
                </g>
              );
            })}
            <polygon
              points={buildPolygonPoints(report.radar, maxR, cx, cy)}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            {report.radar.map((dim, i) => {
              const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
              const r = (Math.max(8, Math.min(100, dim.score)) / 100) * maxR;
              return (
                <circle
                  key={`pt-${dim.key}`}
                  cx={cx + r * Math.cos(angle)}
                  cy={cy + r * Math.sin(angle)}
                  r="3.8"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2"
                />
              );
            })}
          </svg>
        </div>

        <div className="radar-legend-list">
          {report.radar.map((dim) => (
            <div className="radar-dim-row" key={dim.key} title={dim.rationale}>
              <span style={{ color: 'var(--ink-secondary)', fontWeight: 500 }}>{dim.label}</span>
              <div className="dim-bar-track">
                <div className={`dim-bar-fill ${dim.riskLevel}`} style={{ width: `${dim.score}%` }} />
              </div>
              <span className="tabular" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--ink)' }}>
                {dim.score}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="verdict-pane">
        <div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
            目标航线：{report.regionLabel}
          </div>
          <h2 className="verdict-headline">{report.headlineVerdict}</h2>
        </div>

        <div className="veteran-box">{report.veteranSummary}</div>

        {report.inquiryAudit && (
          <div className="inquiry-audit-panel">
            <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--crimson)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldAlert size={15} />
              买家画像判定：{report.inquiryAudit.buyerProfile}
            </div>
            <div className="inquiry-audit-grid">
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>
                  必须反向核实的 4 个问题
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                  {report.inquiryAudit.verificationQuestions.map((q, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>{q}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>
                  财务收款底线
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                  {report.inquiryAudit.paymentGuardrail}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="signals-split">
          <div className="signal-box red">
            <h4>
              <AlertTriangle size={14} />
              致命暗礁与红线预警
            </h4>
            <ul>
              {report.redFlags.map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </div>

          <div className="signal-box green">
            <h4>
              <TrendingUp size={14} />
              可落地的湾区破局机会
            </h4>
            <ul>
              {report.opportunities.map((opp, i) => (
                <li key={i}>{opp}</li>
              ))}
            </ul>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '8px 16px',
            paddingTop: 4,
            borderTop: '1px dashed var(--grid)',
            fontSize: 12,
            color: 'var(--ink-secondary)',
          }}
        >
          {[...report.radar]
            .sort((a, b) => a.score - b.score)
            .slice(0, 2)
            .map((d) => (
              <span key={`tip-${d.key}`} style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 5 }}>
                <CheckCircle2 size={13} color="var(--ocean)" style={{ flexShrink: 0, marginTop: 3 }} />
                <span>
                  <strong style={{ color: 'var(--ink)' }}>核心短板｜{d.label}（{d.score}分）：</strong>
                  {d.rationale}
                </span>
              </span>
            ))}
        </div>
      </div>
    </section>
  );
}
