import { ArrowUpRight, Loader2, Search, ShieldCheck } from 'lucide-react';
import type { AnalysisMode, PresetSummary, TargetRegion } from '../../shared/types';
import { WorldRouteMap } from './WorldRouteMap';

interface ControlDeckProps {
  mode: AnalysisMode;
  region: TargetRegion;
  query: string;
  activePresetKey?: string;
  presets: PresetSummary[];
  forceLive: boolean;
  useZhida: boolean;
  loading: boolean;
  onModeSwitch: (mode: AnalysisMode) => void;
  onRegionChange: (region: TargetRegion) => void;
  onQueryChange: (query: string) => void;
  onToggleForceLive: (value: boolean) => void;
  onToggleUseZhida: (value: boolean) => void;
  onSelectPreset: (preset: PresetSummary) => void;
  onSubmit: () => void;
}

const REGIONS: Array<{ value: TargetRegion; label: string }> = [
  { value: 'us_eu', label: '欧美航线（美 / 欧 / 英）' },
  { value: 'sea', label: '东南亚航线（新 / 马 / 泰 / 越）' },
  { value: 'gba_hk', label: '粤港澳双城与离岸转口' },
  { value: 'mea_latam', label: '中东与拉美新兴航线' },
];

export function ControlDeck({
  mode,
  region,
  query,
  activePresetKey,
  presets,
  forceLive,
  useZhida,
  loading,
  onModeSwitch,
  onRegionChange,
  onQueryChange,
  onToggleForceLive,
  onToggleUseZhida,
  onSelectPreset,
  onSubmit,
}: ControlDeckProps) {
  const isInquiry = mode === 'inquiry';

  return (
    <section className="command-hero" data-enter="true" aria-label="海镜舰桥指挥舱">
      <div className="command-hero-bg" aria-hidden="true" />
      <div className="command-hero-inner">
        <div className="hero-grid">
          <div className="hero-left">
            <div className="hero-kicker mono">
              <span className="pulse-beacon" />
              GREATER BAY AREA · DUAL-SOURCE TRADE INTELLIGENCE
            </div>

            <h1 className="hero-serif-title">
              {isInquiry
                ? '三秒透视海外询盘，拦截骗样与赊销坏账'
                : '让全网公开口径与知乎一线实测当面对质'}
            </h1>

            <p className="hero-lead">
              {isInquiry
                ? '专为粤港澳大湾区外贸工厂与品牌出海团队打造：逐词批注买家英文邮件里的隐蔽陷阱，自动生成守住 30% 定金底线的专业反试探回函。'
                : '拒绝轻信“纸面毛利 65%”的招商话术。并行拉取海外政策数据与知乎深圳工程师、跨境大卖的血泪复盘，在开模备货前看清认证与退货暗礁。'}
            </p>

            <div className="mode-pill-switch" role="tablist" aria-label="研判引擎模式">
              <button
                type="button"
                role="tab"
                aria-selected={!isInquiry}
                className={`mode-pill-btn ${!isInquiry ? 'active' : ''}`}
                onClick={() => onModeSwitch('market')}
              >
                品类出海可行性研判
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isInquiry}
                className={`mode-pill-btn ${isInquiry ? 'active' : ''}`}
                onClick={() => onModeSwitch('inquiry')}
              >
                海外买家询盘 X 光验真
              </button>
            </div>

            <form
              className={`hero-command-box ${isInquiry ? 'is-inquiry' : ''}`}
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
              }}
            >
              <div className="cmd-top-row">
                <select
                  className="cmd-select"
                  value={region}
                  onChange={(e) => onRegionChange(e.target.value as TargetRegion)}
                  aria-label="选择目标出海航线"
                >
                  {REGIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                {!isInquiry && (
                  <input
                    type="text"
                    className="cmd-input"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="输入出海产品或细分赛道，如：深圳便携意式咖啡机、户外移动电源..."
                  />
                )}

                {!isInquiry && (
                  <button
                    type="submit"
                    className="cmd-submit-btn"
                    disabled={loading || query.trim().length < 2}
                  >
                    {loading ? (
                      <>
                        <Loader2 size={15} className="spin" />
                        双源推演中
                      </>
                    ) : (
                      <>
                        <Search size={15} />
                        启动交叉验真
                      </>
                    )}
                  </button>
                )}
              </div>

              {isInquiry && (
                <div className="cmd-inquiry-wrap">
                  <textarea
                    className="cmd-textarea"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="直接粘贴海外买家发来的英文/中文询盘原文（例如索要免费 DHL 样机、首单 100% OA 60 天账期、急单压底价等）..."
                  />
                  <div className="cmd-inquiry-actions">
                    <span className="mono-hint">支持英文 / 繁体 / 简体商务函电逐句扫描</span>
                    <button
                      type="submit"
                      className="cmd-submit-btn"
                      disabled={loading || query.trim().length < 2}
                    >
                      {loading ? (
                        <>
                          <Loader2 size={15} className="spin" />
                          X 光扫描中
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={15} />
                          启动询盘照妖镜
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="cmd-bottom-bar">
                <div className="preset-row">
                  <span className="preset-caption">精选标杆案：</span>
                  {presets.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className={`cmd-preset-chip ${activePresetKey === p.key ? 'active' : ''}`}
                      onClick={() => onSelectPreset(p)}
                    >
                      <span>{p.label}</span>
                      <ArrowUpRight size={12} />
                    </button>
                  ))}
                </div>

                <div className="cmd-toggles">
                  <label className="cmd-check">
                    <input
                      type="checkbox"
                      checked={forceLive}
                      onChange={(e) => onToggleForceLive(e.target.checked)}
                    />
                    强制实时检索知乎
                  </label>
                  <label className="cmd-check">
                    <input
                      type="checkbox"
                      checked={useZhida}
                      onChange={(e) => onToggleUseZhida(e.target.checked)}
                    />
                    叠加知乎直答 AI
                  </label>
                </div>
              </div>
            </form>
          </div>

          <div className="hero-right">
            <WorldRouteMap activeRegion={region} onSelectRegion={onRegionChange} />
          </div>
        </div>
      </div>
    </section>
  );
}
