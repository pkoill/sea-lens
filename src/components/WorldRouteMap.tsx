import { useState } from 'react';
import { Anchor, Pause, Play, ShieldCheck, Ship } from 'lucide-react';
import type { TargetRegion } from '../../shared/types';

interface WorldRouteMapProps {
  activeRegion: TargetRegion;
  onSelectRegion: (region: TargetRegion) => void;
}

interface RouteNode {
  region: TargetRegion;
  code: string;
  portName: string;
  transitDays: string;
  x: number;
  y: number;
  labelOffset: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' };
  curvePath: string;
  dutyGate: string;
  channels: string;
  hiddenTrap: string;
}

const HUB = { x: 642, y: 162, name: '深圳盐田 / 香港葵涌枢纽' };

const ROUTES: RouteNode[] = [
  {
    region: 'us_eu',
    code: 'EU-US',
    portName: '鹿特丹 / 洛杉矶',
    transitDays: '海运快船 16–26 天',
    x: 215,
    y: 108,
    labelOffset: { dx: 0, dy: -18, anchor: 'middle' },
    curvePath: 'M 642 162 Q 430 34 215 108',
    dutyGate: '极严｜UL / FCC / CE / FDA / 欧盟 EPR',
    channels: 'Amazon FBA · Shopify DTC · Kickstarter',
    hiddenTrap: '旺季 ACOS 25%+ 叠加 12% 退货损耗极易吞光纸面毛利',
  },
  {
    region: 'sea',
    code: 'ASEAN',
    portName: '新加坡 / 曼谷',
    transitDays: '近洋直航 4–7 天',
    x: 616,
    y: 222,
    labelOffset: { dx: 16, dy: 16, anchor: 'start' },
    curvePath: 'M 642 162 Q 608 192 616 222',
    dutyGate: '中等｜SIRIM / TISI / SDPPI 无线认证',
    channels: 'TikTok Shop · Shopee · Lazada 本地仓',
    hiddenTrap: '热带防潮防蚁刚需与各国消费力分层显著，警惕 COD 拒签',
  },
  {
    region: 'gba_hk',
    code: 'GBA-HK',
    portName: '香港转口枢纽',
    transitDays: '深港陆运 当日达',
    x: 656,
    y: 174,
    labelOffset: { dx: 12, dy: -4, anchor: 'start' },
    curvePath: 'M 642 162 Q 652 166 656 174',
    dutyGate: '便捷｜香港机电署 EMSD + 英标 BS1363',
    channels: 'HKTVmall · 港澳买手百货 · 离岸转口',
    hiddenTrap: '包装须备繁体与英文双语说明，门店联营扣点与仓租偏高',
  },
  {
    region: 'mea_latam',
    code: 'MEA-LAT',
    portName: '迪拜杰贝阿里 / 桑托斯',
    transitDays: '远洋干线 22–36 天',
    x: 472,
    y: 178,
    labelOffset: { dx: -14, dy: 18, anchor: 'end' },
    curvePath: 'M 642 162 Q 556 210 472 178',
    dutyGate: '偏严｜沙特 SABER / 巴西 ANATEL 强检',
    channels: 'Noon · Amazon.ae · Mercado Libre',
    hiddenTrap: '清关周期波动大，首单务必坚持高比例预付防目的港弃货',
  },
];

export function WorldRouteMap({ activeRegion, onSelectRegion }: WorldRouteMapProps) {
  const [paused, setPaused] = useState(false);
  const current = ROUTES.find((r) => r.region === activeRegion) || ROUTES[0];

  return (
    <div className="route-map-card">
      <div className="route-map-topbar">
        <div className="route-origin-tag">
          <Anchor size={13} />
          <span>母港坐标：22.54°N, 114.05°E · 粤港澳大湾区供应链中枢</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="mono-hint">点击海图港口直接切换目标航线</span>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? '恢复航线脉冲动画' : '暂停航线脉冲动画'}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            {paused ? '恢复巡航' : '暂停动效'}
          </button>
        </div>
      </div>

      <div className="route-map-stage">
        <svg
          viewBox="0 0 820 300"
          className="nautical-svg"
          role="img"
          aria-label="粤港澳大湾区全球出海四主干航线交互电子海图"
        >
          <defs>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="activeArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {/* 经纬海图网格 */}
          {[60, 120, 180, 240].map((y) => (
            <line
              key={`lat-${y}`}
              x1="20"
              y1={y}
              x2="800"
              y2={y}
              stroke="rgba(148, 163, 184, 0.12)"
              strokeDasharray="3 5"
            />
          ))}
          {[130, 260, 390, 520, 650, 760].map((x) => (
            <line
              key={`lon-${x}`}
              x1={x}
              y1="20"
              x2={x}
              y2="280"
              stroke="rgba(148, 163, 184, 0.12)"
              strokeDasharray="3 5"
            />
          ))}

          {/* 极简世界大陆几何版图轮廓（北美、南美、欧非、亚欧、澳新） */}
          <g fill="rgba(30, 58, 92, 0.52)" stroke="rgba(100, 150, 200, 0.26)" strokeWidth="1">
            {/* 北美 */}
            <path d="M 78 68 L 176 58 L 228 96 L 198 148 L 146 166 L 108 134 Z" />
            {/* 南美 */}
            <path d="M 192 178 L 244 190 L 262 242 L 224 282 L 198 248 Z" />
            {/* 欧洲 */}
            <path d="M 366 64 L 456 56 L 478 98 L 434 126 L 372 118 Z" />
            {/* 非洲与中东 */}
            <path d="M 382 134 L 466 132 L 508 164 L 476 254 L 422 264 L 392 198 Z" />
            {/* 亚洲大陆与东亚湾区 */}
            <path d="M 476 62 L 694 58 L 732 126 L 672 186 L 604 206 L 542 174 L 494 124 Z" />
            {/* 东南亚群岛与澳洲 */}
            <path d="M 596 214 L 668 218 L 686 238 L 612 242 Z" />
            <path d="M 668 248 L 748 244 L 762 282 L 684 286 Z" />
          </g>

          {/* 航线弧线 */}
          {ROUTES.map((route) => {
            const isSelected = route.region === activeRegion;
            return (
              <g key={route.region}>
                <path
                  id={`arc-${route.region}`}
                  d={route.curvePath}
                  fill="none"
                  stroke={isSelected ? 'url(#activeArc)' : 'rgba(125, 211, 252, 0.28)'}
                  strokeWidth={isSelected ? 2.8 : 1.4}
                  strokeDasharray={isSelected ? undefined : '5 5'}
                />
                {!paused && (
                  <circle r={isSelected ? 4 : 2.6} fill={isSelected ? '#fbbf24' : '#38bdf8'}>
                    <animateMotion
                      dur={isSelected ? '3.4s' : '5.6s'}
                      repeatCount="indefinite"
                      path={route.curvePath}
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {/* 深圳/香港大湾区母港脉冲核 */}
          <circle cx={HUB.x} cy={HUB.y} r="22" fill="url(#hubGlow)" />
          <circle cx={HUB.x} cy={HUB.y} r="5.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
          <text
            x={HUB.x - 10}
            y={HUB.y - 12}
            textAnchor="end"
            fill="#e2e8f0"
            fontSize="11.5"
            fontWeight="700"
          >
            深圳 · 大湾区母港
          </text>

          {/* 目的港可点击航标 */}
          {ROUTES.map((route) => {
            const isSelected = route.region === activeRegion;
            return (
              <g
                key={`node-${route.region}`}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectRegion(route.region)}
              >
                {isSelected && (
                  <circle
                    cx={route.x}
                    cy={route.y}
                    r="14"
                    fill="rgba(245, 158, 11, 0.24)"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={route.x}
                  cy={route.y}
                  r={isSelected ? 6 : 4.5}
                  fill={isSelected ? '#f59e0b' : '#93c5fd'}
                  stroke="#091626"
                  strokeWidth="1.8"
                />
                <text
                  x={route.x + route.labelOffset.dx}
                  y={route.y + route.labelOffset.dy}
                  textAnchor={route.labelOffset.anchor}
                  fill={isSelected ? '#fde68a' : '#cbd5e1'}
                  fontSize={isSelected ? '12.5' : '11'}
                  fontWeight={isSelected ? '700' : '500'}
                >
                  [{route.code}] {route.portName}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="route-intel-strip">
          <div className="route-intel-cell">
            <span className="intel-k">
              <Ship size={12} /> 当前锁定航线
            </span>
            <strong className="intel-v">
              {current.portName} · <span className="mono">{current.transitDays}</span>
            </strong>
          </div>
          <div className="route-intel-cell">
            <span className="intel-k">
              <ShieldCheck size={12} /> 准入安规门禁
            </span>
            <strong className="intel-v">{current.dutyGate}</strong>
          </div>
          <div className="route-intel-cell">
            <span className="intel-k">主力变现渠道</span>
            <strong className="intel-v">{current.channels}</strong>
          </div>
          <div className="route-intel-cell warn">
            <span className="intel-k">航线头号暗礁</span>
            <strong className="intel-v">{current.hiddenTrap}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
