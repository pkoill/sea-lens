import { useEffect, useState } from 'react';
import { Calculator, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import type { AnalysisReport } from '../../shared/types';

interface ProfitSimulatorProps {
  report: AnalysisReport;
}

interface SimDefaults {
  bomCny: number;
  retailUsd: number;
  fulfillmentUsd: number;
  platformFeePct: number;
  acosPct: number;
  returnRatePct: number;
}

function getDefaultsForReport(report: AnalysisReport): SimDefaults {
  if (report.presetKey === 'pet-sea' || report.region === 'sea') {
    return {
      bomCny: 98,
      retailUsd: 49,
      fulfillmentUsd: 6.5,
      platformFeePct: 9,
      acosPct: 16,
      returnRatePct: 6,
    };
  }
  if (report.region === 'gba_hk') {
    return {
      bomCny: 135,
      retailUsd: 89,
      fulfillmentUsd: 8,
      platformFeePct: 14,
      acosPct: 14,
      returnRatePct: 5,
    };
  }
  return {
    bomCny: 155,
    retailUsd: 119,
    fulfillmentUsd: 21,
    platformFeePct: 15,
    acosPct: 24,
    returnRatePct: 12,
  };
}

const FX_RATE = 7.22;

export function ProfitSimulator({ report }: ProfitSimulatorProps) {
  const base = getDefaultsForReport(report);
  const [bomCny, setBomCny] = useState(base.bomCny);
  const [retailUsd, setRetailUsd] = useState(base.retailUsd);
  const [acosPct, setAcosPct] = useState(base.acosPct);
  const [returnRatePct, setReturnRatePct] = useState(base.returnRatePct);

  useEffect(() => {
    const next = getDefaultsForReport(report);
    setBomCny(next.bomCny);
    setRetailUsd(next.retailUsd);
    setAcosPct(next.acosPct);
    setReturnRatePct(next.returnRatePct);
  }, [report.id, report.presetKey, report.region]);

  const bomUsd = bomCny / FX_RATE;
  const paperGrossMarginPct = retailUsd > 0 ? ((retailUsd - bomUsd) / retailUsd) * 100 : 0;

  const platformFeeUsd = retailUsd * (base.platformFeePct / 100);
  const fulfillmentUsd = base.fulfillmentUsd;
  const adSpendUsd = retailUsd * (acosPct / 100);
  // 不可售退货损耗含货值报废 + 平台退货处理费
  const returnLossUsd = (retailUsd * 0.72 + bomUsd * 0.5) * (returnRatePct / 100);

  const netProfitUsd =
    retailUsd - bomUsd - platformFeeUsd - fulfillmentUsd - adSpendUsd - returnLossUsd;
  const netMarginPct = retailUsd > 0 ? (netProfitUsd / retailUsd) * 100 : 0;

  const totalBase = Math.max(retailUsd, 1);
  const pct = (v: number) => Math.max(0, Math.min(100, (v / totalBase) * 100));

  const statusTone =
    netMarginPct < 10 ? 'danger' : netMarginPct < 20 ? 'caution' : 'healthy';

  const resetDefaults = () => {
    setBomCny(base.bomCny);
    setRetailUsd(base.retailUsd);
    setAcosPct(base.acosPct);
    setReturnRatePct(base.returnRatePct);
  };

  return (
    <section className="panel sim-panel" aria-label="出海单台真实净利精算模拟器">
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">
            <Calculator size={18} color="var(--ocean)" />
            单台真实到手净利压力测试器（Unit Economics Simulator）
          </h2>
          <span className="section-sub" style={{ display: 'block', marginTop: 3 }}>
            亲手拖动滑块验证知乎大卖拆账公式：为什么「纸面毛利 80%」扣完履约、投流和退货后可能只剩个位数？
          </span>
        </div>

        <button type="button" className="link-action" onClick={resetDefaults}>
          <RotateCcw size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          重置基准模型
        </button>
      </div>

      <div className="sim-grid">
        <div className="sim-sliders">
          <div className="slider-item">
            <div className="slider-head tabular">
              <span>珠三角出厂 BOM 成本</span>
              <strong>
                ¥{bomCny} <span className="muted-inline">（约 ${bomUsd.toFixed(1)}）</span>
              </strong>
            </div>
            <input
              type="range"
              min={30}
              max={600}
              step={5}
              value={bomCny}
              onChange={(e) => setBomCny(Number(e.target.value))}
            />
          </div>

          <div className="slider-item">
            <div className="slider-head tabular">
              <span>海外终端零售定价</span>
              <strong>
                ${retailUsd}{' '}
                <span className="muted-inline">
                  （定倍率 {(retailUsd / Math.max(bomUsd, 1)).toFixed(1)}x）
                </span>
              </strong>
            </div>
            <input
              type="range"
              min={19}
              max={299}
              step={2}
              value={retailUsd}
              onChange={(e) => setRetailUsd(Number(e.target.value))}
            />
          </div>

          <div className="slider-item">
            <div className="slider-head tabular">
              <span>广告投流占比（ACOS / 达人佣金）</span>
              <strong>{acosPct}%</strong>
            </div>
            <input
              type="range"
              min={5}
              max={45}
              step={1}
              value={acosPct}
              onChange={(e) => setAcosPct(Number(e.target.value))}
            />
          </div>

          <div className="slider-item">
            <div className="slider-head tabular">
              <span>预估售后退货率（含不可售损耗）</span>
              <strong style={{ color: returnRatePct >= 12 ? 'var(--crimson)' : 'inherit' }}>
                {returnRatePct}%
              </strong>
            </div>
            <input
              type="range"
              min={2}
              max={25}
              step={1}
              value={returnRatePct}
              onChange={(e) => setReturnRatePct(Number(e.target.value))}
            />
          </div>
        </div>

        <div className={`sim-result-box ${statusTone}`}>
          <div className="sim-kpi-compare tabular">
            <div className="sim-kpi">
              <span className="sim-kpi-label">招商宣传「纸面毛利率」</span>
              <div className="sim-kpi-val muted">{paperGrossMarginPct.toFixed(1)}%</div>
              <span className="sim-kpi-sub">仅扣出厂货值，极具迷惑性</span>
            </div>

            <div className="sim-kpi-divider" />

            <div className="sim-kpi">
              <span className="sim-kpi-label">扣完暗礁「真实净利率」</span>
              <div className={`sim-kpi-val ${statusTone}`}>
                {netMarginPct.toFixed(1)}%
                <span className="sim-net-usd">
                  （{netProfitUsd >= 0 ? `+$${netProfitUsd.toFixed(2)}` : `-$${Math.abs(netProfitUsd).toFixed(2)}`}/台）
                </span>
              </div>
              <span className="sim-kpi-sub">
                {statusTone === 'danger' ? (
                  <>
                    <TrendingDown size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    跌破 10% 生死线：稍微波动即实亏，切忌硬铺公模！
                  </>
                ) : statusTone === 'caution' ? (
                  '处于 10%–20% 紧平衡区间：必须严控品控压低退货率'
                ) : (
                  <>
                    <TrendingUp size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    高于 20% 健康品牌溢价区：具备持续投流扩量空间
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="waterfall-label">每卖出一台 ${retailUsd} 产品的真实去向拆解：</div>
          <div className="waterfall-bar" role="img" aria-label="单台售价成本构成条形图">
            <div style={{ width: `${pct(bomUsd)}%`, background: '#334155' }} title={`BOM 货值 $${bomUsd.toFixed(1)}`} />
            <div
              style={{ width: `${pct(fulfillmentUsd + platformFeeUsd)}%`, background: '#0284c7' }}
              title={`头尾程物流+平台佣金 $${(fulfillmentUsd + platformFeeUsd).toFixed(1)}`}
            />
            <div style={{ width: `${pct(adSpendUsd)}%`, background: '#d97706' }} title={`广告获客 $${adSpendUsd.toFixed(1)}`} />
            <div style={{ width: `${pct(returnLossUsd)}%`, background: '#dc2626' }} title={`退货毁损 $${returnLossUsd.toFixed(1)}`} />
            {netProfitUsd > 0 && (
              <div style={{ width: `${pct(netProfitUsd)}%`, background: '#059669' }} title={`到手净利 $${netProfitUsd.toFixed(1)}`} />
            )}
          </div>

          <div className="waterfall-legend tabular">
            <span><i style={{ background: '#334155' }} />货值 ${bomUsd.toFixed(1)}</span>
            <span><i style={{ background: '#0284c7' }} />物流+佣金 ${(fulfillmentUsd + platformFeeUsd).toFixed(1)}</span>
            <span><i style={{ background: '#d97706' }} />广告 ${adSpendUsd.toFixed(1)}</span>
            <span><i style={{ background: '#dc2626' }} />退货损耗 ${returnLossUsd.toFixed(1)}</span>
            <span><i style={{ background: '#059669' }} />净利 ${Math.max(0, netProfitUsd).toFixed(1)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
