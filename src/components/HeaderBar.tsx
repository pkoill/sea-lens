import { useState } from 'react';
import {
  Anchor,
  Compass,
  LogOut,
  Radar,
  ShieldAlert,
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
            <Compass size={18} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">海镜 SeaLens</div>
            <div className="brand-sub">湾区出海情报照妖镜 · 知乎双源交叉验真</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="功能导航">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'market' ? 'active' : ''}`}
            onClick={() => onSelectTab('market')}
          >
            <Anchor size={14} />
            市场避坑沙盘
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'inquiry' ? 'active' : ''}`}
            onClick={() => onSelectTab('inquiry')}
          >
            <ShieldAlert size={14} />
            海外询盘照妖镜
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'radar' ? 'active' : ''}`}
            onClick={() => onSelectTab('radar')}
          >
            <Radar size={14} />
            我的出海雷达
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className="status-pill tabular"
            onClick={() => setShowQuota((v) => !v)}
            title="查看知乎开放平台接口实时额度与服务端缓存"
          >
            <span className={`status-dot ${status?.zhihuApiConfigured ? '' : 'warn'}`} />
            {status?.zhihuApiConfigured
              ? `知乎双源就绪 · 剩 ${searchQuota?.RemainingQuota ?? '-'} / ${globalQuota?.RemainingQuota ?? '-'}`
              : '未配置知乎 Secret'}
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
              <button
                type="button"
                className="link-action"
                onClick={onLogout}
                title="退出当前登录会话"
                style={{ border: 'none', padding: '2px 4px' }}
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <>
              {oauthConfigured ? (
                <a className="auth-btn" href="/auth/zhihu/login">
                  <UserCheck size={14} />
                  知乎授权登录
                </a>
              ) : (
                <button
                  type="button"
                  className="auth-btn secondary"
                  disabled={busyAuth}
                  onClick={handleDemoClick}
                >
                  <UserCheck size={14} />
                  {busyAuth ? '进入中...' : '评审演示登录'}
                </button>
              )}
            </>
          )}

          {showQuota && (
            <div className="quota-popover" role="dialog" aria-label="知乎开放平台额度与状态">
              <h4>
                <span>开放平台当日额度</span>
                <span style={{ fontWeight: 400, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  缓存条目：{status?.cacheEntries ?? 0}
                </span>
              </h4>
              {status?.quotaError ? (
                <div style={{ fontSize: 12, color: 'var(--crimson)' }}>{status.quotaError}</div>
              ) : status?.quotas && status.quotas.length > 0 ? (
                status.quotas.map((q) => (
                  <div className="quota-row tabular" key={q.APIID}>
                    <span>{q.APIName}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        color: q.RemainingQuota === 0 ? 'var(--crimson)' : 'var(--ink)',
                      }}
                    >
                      剩 {q.RemainingQuota} / {q.TotalQuota}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  服务端未配置 ZHIHU_ACCESS_SECRET 时使用精选案例与本地规则引擎。
                </div>
              )}
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 8,
                  borderTop: '1px solid var(--grid)',
                  fontSize: 11.5,
                  color: 'var(--ink-muted)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>OAuth：{oauthConfigured ? '已配赛事凭证' : '待填入 App ID/Key'}</span>
                <span>外部 LLM：{status?.llmConfigured ? '已启用' : '双源规则/直答'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
