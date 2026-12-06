import { Loader2, Search, ShieldCheck } from 'lucide-react';
import type { AnalysisMode, PresetSummary, TargetRegion } from '../../shared/types';

interface ControlDeckProps {
  mode: AnalysisMode;
  region: TargetRegion;
  query: string;
  activePresetKey?: string;
  presets: PresetSummary[];
  forceLive: boolean;
  useZhida: boolean;
  loading: boolean;
  onRegionChange: (region: TargetRegion) => void;
  onQueryChange: (query: string) => void;
  onToggleForceLive: (value: boolean) => void;
  onToggleUseZhida: (value: boolean) => void;
  onSelectPreset: (preset: PresetSummary) => void;
  onSubmit: () => void;
}

const REGIONS: Array<{ value: TargetRegion; label: string }> = [
  { value: 'us_eu', label: '欧美市场（美 / 欧 / 英）' },
  { value: 'sea', label: '东南亚（新 / 马 / 泰 / 越）' },
  { value: 'gba_hk', label: '粤港澳双城与转口' },
  { value: 'mea_latam', label: '中东与拉美新兴市场' },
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
  onRegionChange,
  onQueryChange,
  onToggleForceLive,
  onToggleUseZhida,
  onSelectPreset,
  onSubmit,
}: ControlDeckProps) {
  const isInquiry = mode === 'inquiry';

  return (
    <section className="panel deck">
      <div className="deck-head">
        <div>
          <h1 className="deck-title">
            {isInquiry
              ? '粘贴海外英文询盘，3 秒照出骗样、套价与账期陷阱'
              : '输入出海品类与目标航线，让全网公开情报与知乎内行实测当面对质'}
          </h1>
          <p className="deck-desc">
            {isInquiry
              ? '结合外贸风控规则与知乎十年实务避坑经验，拆解买家破绽并自动生成不卑不亢的反试探英文回复。'
              : '打破“只看宏观蓝海却不知退货与认证暗礁”的信息不对称，输出五维通航雷达、双源冲突对撞与出海行动包。'}
          </p>
        </div>
      </div>

      <form
        className={`deck-form ${isInquiry ? 'inquiry-mode' : ''}`}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <select
          className="field-select"
          value={region}
          onChange={(e) => onRegionChange(e.target.value as TargetRegion)}
          aria-label="选择目标市场"
        >
          {REGIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        {isInquiry ? (
          <textarea
            className="field-textarea"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="直接粘贴海外买家发来的英文/中文询盘邮件正文，例如要求免样、OA 60 天账期、急单报底价等..."
          />
        ) : (
          <input
            type="text"
            className="field-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="输入产品品类或出海计划，例如：深圳户外移动电源、便携咖啡机、AI 宠物硬件..."
          />
        )}

        <button
          type="submit"
          className="primary-submit"
          disabled={loading || query.trim().length < 2}
          style={isInquiry ? { gridColumn: '1 / -1', justifySelf: 'end' } : undefined}
        >
          {loading ? (
            <>
              <Loader2 size={15} className="spin" />
              正在交叉验真...
            </>
          ) : isInquiry ? (
            <>
              <ShieldCheck size={15} />
              启动询盘照妖镜
            </>
          ) : (
            <>
              <Search size={15} />
              拉取双源开始研判
            </>
          )}
        </button>
      </form>

      <div className="deck-footer">
        <div className="preset-strip">
          <span className="preset-label">湾区实测示范：</span>
          {presets.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`preset-chip ${activePresetKey === p.key ? 'active' : ''}`}
              onClick={() => onSelectPreset(p)}
            >
              <span>{p.label}</span>
              <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{p.tag}</span>
            </button>
          ))}
        </div>

        <div className="deck-options">
          <label className="checkbox-label" title="跳过 24 小时服务端缓存，直接调用知乎全网搜索与站内搜索接口">
            <input
              type="checkbox"
              checked={forceLive}
              onChange={(e) => onToggleForceLive(e.target.checked)}
            />
            强制走知乎实时 API
          </label>
          <label className="checkbox-label" title="额外消耗 1 次知乎直答额度增强总结（当前普通账号每日限 2 次）">
            <input
              type="checkbox"
              checked={useZhida}
              onChange={(e) => onToggleUseZhida(e.target.checked)}
            />
            叠加知乎直答归纳
          </label>
        </div>
      </div>
    </section>
  );
}
