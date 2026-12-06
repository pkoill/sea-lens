import { useState } from 'react';
import {
  Anchor,
  Compass,
  LogOut,
  Radar,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { AuthUser, SystemStatus } from '../../shared/types';

export type ActiveTab = 'market' | 'inquiry' | 'radar';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  status: SystemStatus | null;
  user: AuthUser | null;
  oauthConfigured: boolean;
  onDemoLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  status,
  user,
  oauthConfigured,
  onDemoLogin,
  onLogout,
}: HeaderBarProps) {
  const [showQuota, setShowQuota] = useState(false);
  const [busyAuth, setBusyAuth] = useState(false);

  const searchQuota = status?.quotas.find((q) => q.APIID === 'zhihu_search');
  const globalQuota = status?.quotas.find((q) => q.APIID === 'global_search');

  const handleDemoClick = async () => {
    setBusyAuth(true);
    try {
      await onDemoLogin();
      onSelectTab('radar');
    } finally {
      setBusyAuth(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Compass size={19} strokeWidth={2.3} />
          </div>
          <div>
            <div className="brand-title">
              海镜 <span className="brand-en">SEALENS</span>
              <span className="enterprise-tag">GBA TRADE OS</span>
            </div>
            <div className="brand-sub">粤港澳大湾区企业级出海情报与风控决策台</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="核心工作区切换">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'market' ? 'active' : ''}`}
            onClick={() => onSelectTab('market')}
          >
            <Anchor size={14} />
            全球航线避坑沙盘
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'inquiry' ? 'active' : ''}`}
            onClick={() => onSelectTab('inquiry')}
          >
            <ShieldAlert size={14} />
            海外询盘 X 光验真
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'radar' ? 'active' : ''}`}
            onClick={() => onSelectTab('radar')}
          >
            <Radar size={14} />
            知乎认知补盲雷达
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className="status-pill tabular"
            onClick={() => setShowQuota((v) => !v)}
            title="点击查看知乎开放平台 9 项实时配额与缓存命中统计"
          >
            <span className={`status-dot ${status?.zhihuApiConfigured ? '' : 'warn'}`} />
            {status?.zhihuApiConfigured
              ? `双源在线 · 余量 ${searchQuota?.RemainingQuota ?? '-'} / ${globalQuota?.RemainingQuota ?? '-'}`
              : '离线演示态'}
          </button>

          {user ? (
            <div className="user-chip">
              <span className="user-avatar">
                {user.avatarPath ? (
                  <img src={user.avatarPath} alt={user.fullname} />
                ) : (
                  user.fullname.slice(0, 1)
                )}
              </span>
              <span>
                {user.fullname}
                {user.isDemo ? '（演示）' : ''}
              </span>
              {user.isDemo && oauthConfigured && (
                <a
                  href="/auth/zhihu/login"
                  style={{ fontSize: 11.5, fontWeight: 600, color: '#60a5fa', marginLeft: 2 }}
                >
                  切真登录
                </a>
              )}
              <button
                type="button"
                className="logout-icon-btn"
                onClick={onLogout}
                title="安全退出登录会话"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {oauthConfigured && (
                <a className="auth-btn" href="/auth/zhihu/login">
                  <UserCheck size={14} />
                  知乎账号登录
                </a>
              )}
              <button
                type="button"
                className="auth-btn ghost"
                disabled={busyAuth}
                onClick={handleDemoClick}
                title="免账号一键体验个人出海知识雷达"
              >
                <Sparkles size={13} />
                {busyAuth ? '载入中...' : '免密体验'}
              </button>
            </div>
          )}

          {showQuota && (
            <div className="quota-popover" role="dialog" aria-label="知乎开放平台额度与引擎监控">
              <h4>
                <span>知乎开放平台实时额度</span>
                <span className="mono" style={{ fontWeight: 500, fontSize: 11, color: 'var(--ink-muted)' }}>
                  CACHE: {status?.cacheEntries ?? 0}
                </span>
              </h4>
              {status?.quotaError ? (
                <div style={{ fontSize: 12, color: 'var(--crimson)' }}>{status.quotaError}</div>
              ) : status?.quotas && status.quotas.length > 0 ? (
                status.quotas.map((q) => (
                  <div className="quota-row tabular" key={q.APIID}>
                    <span>{q.APIName}</span>
                    <span
                      className="mono"
                      style={{
                        fontWeight: 600,
                        color: q.RemainingQuota === 0 ? 'var(--crimson)' : 'var(--ink)',
                      }}
                    >
                      {q.RemainingQuota} / {q.TotalQuota}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  当前运行于预置湾区精选样本库。
                </div>
              )}
              <div className="quota-foot mono">
                <span>OAUTH: {oauthConfigured ? 'ACTIVE (ID:1517)' : 'STANDBY'}</span>
                <span>ENGINE: {status?.llmConfigured ? 'LLM+DUAL' : 'DUAL-SOURCE'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
