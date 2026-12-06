import { Flame, RefreshCw } from 'lucide-react';
import type { HotTopicItem, TargetRegion } from '../../shared/types';

interface HotExportTickerProps {
  items: HotTopicItem[];
  source: string;
  notice?: string;
  loading: boolean;
  onRefreshLive: () => void;
  onPickTopic: (query: string, region: TargetRegion) => void;
}

export function HotExportTicker({
  items,
  source,
  notice,
  loading,
  onRefreshLive,
  onPickTopic,
}: HotExportTickerProps) {
  return (
    <section className="panel ticker-panel" aria-label="湾区出海风向与知乎热榜">
      <div className="section-head" style={{ marginBottom: 10 }}>
        <div>
          <h2 className="section-title">
            <Flame size={16} color="var(--amber)" />
            湾区出海风向与知乎热榜直连
          </h2>
          <span className="section-sub" style={{ marginLeft: 10 }}>
            {source === 'live_api'
              ? '来源：知乎热榜实时筛选'
              : source === 'cached_api'
                ? '来源：知乎热榜 6 小时缓存'
                : '来源：大湾区出海精选风向'}
          </span>
        </div>

        <button type="button" className="link-action" disabled={loading} onClick={onRefreshLive}>
          <RefreshCw size={12} className={loading ? 'spin' : ''} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          同步知乎实时热榜
        </button>
      </div>

      {notice && (
        <div style={{ fontSize: 12, color: 'var(--amber)', marginBottom: 10 }}>{notice}</div>
      )}

      <div className="ticker-grid">
        {items.slice(0, 4).map((item, idx) => (
          <div className="ticker-item" key={`${item.title}-${idx}`}>
            <div>
              <div className="ticker-item-title">{item.title}</div>
              <div className="ticker-item-summary">{item.summary}</div>
            </div>
            <div className="ticker-actions">
              <a href={item.url} target="_blank" rel="noreferrer">
                知乎原议题
              </a>
              <button
                type="button"
                className="link-action"
                onClick={() => onPickTopic(item.exportAngle, item.suggestedRegion)}
              >
                带入沙盘研判
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
